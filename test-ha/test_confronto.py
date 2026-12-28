"""Stessa giornata, quattro modi di seguire il sole, tutti eseguiti da Chronos vero.

Le giornate sono inventate (cielo sereno, variabile, coperto) ma uguali per
tutti i modi. Il risultato va in confronto.json. Lento: si avvia a parte con
    pytest test_confronto.py -m lento"""
from __future__ import annotations

import json
import math
import random
from datetime import timedelta
from pathlib import Path

import pytest

from test_chronos import CASA, W, alle, avvia, carico, casa, chiedi, crea, minuto  # noqa: F401

FV, BASE = 4500, 280                                    # impianto da 4,5 kWp, consumo di fondo in watt
APP = {"boiler": (1200, 3.3), "auto": (2300, 6.0)}      # potenza, energia che serve oggi


def cielo(tipo):
    r, k, out = random.Random(tipo), 1.0, []
    for m in range(24 * 60):
        if m % 9 == 0:
            k = {"sereno": 1.0, "variabile": r.choice([1, 1, .9, .55, .25]), "coperto": r.uniform(.1, .3)}[tipo]
        h = (m / 60 - 13.3) / 7.6
        out.append(max(0, math.cos(h * math.pi / 2)) ** 1.3 * k if abs(h) < 1 else 0)
    return out


def regola(p, var, su, giu):
    r = p["schedule"]["weather_rules"][0]
    r.update(hold_var=var, hold_on=su, hold_off=giu)
    return p


def ricetta(nome, ent):
    """La ricetta "Carico differito su surplus solare" dell'aiuto di Chronos."""
    return {"schedule": {"name": nome, "device_type": "plug", "days": [1] * 7, "enabled": False, "blocks": [
        {"start": 0, "end": 11, "action": {"id": "turn_off"}}, {"start": 11, "end": 14, "action": {"id": "turn_on"}},
        {"start": 14, "end": 24, "action": {"id": "turn_off"}}],
        "weather_rules": [{"if": "sensor.irraggiamento < 500", "then": "Skip", "active": True, "effect": "skip", "block_index": 1}]},
        "devices": [{"entity_id": ent}]}


ESITI = {}


MODI = ["ricetta", "immissione", "immissione_negativa", "guida"]
CASI = [(q, t, m, 0) for q in (("boiler",), ("boiler", "auto")) for t in ("sereno", "variabile", "coperto") for m in MODI]
CASI += [(("boiler", "auto"), t, m, 5.0) for t in ("sereno", "variabile", "coperto") for m in ("immissione_negativa", "guida")]


@pytest.mark.lento
@pytest.mark.parametrize(("quali", "tempo", "modo", "accumulo"), CASI)
async def test_giornata(hass, casa, hass_ws_client, programma, freezer, quali, tempo, modo, accumulo):
    """accumulo: kWh utili della batteria, che si carica e scarica con al massimo 2,5 kW e il 95% per verso."""
    sole, fatto, presi = cielo(tempo), dict.fromkeys(quali, 0.0), {"sole": 0.0, "rete": 0.0}
    casa_rete, dentro, utili = 0.0, 0.0, 0

    def leggi(m):
        """Lo stato fisico della casa nel minuto m."""
        w = {q: APP[q][0] if hass.states.get(f"switch.{q}").state == "on" and fatto[q] < APP[q][1] else 0 for q in quali}
        netto = BASE + sum(w.values()) - FV * .86 * sole[m]
        bat = min(netto, 2500, dentro * .95 * 6e4) if netto > 0 else max(netto, -2500, -(accumulo - dentro) / .95 * 6e4)
        rete = netto - bat
        hass.states.async_set("sensor.batteria", str(round(bat)), W)
        for q in quali:
            hass.states.async_set(f"sensor.{q}_w", str(w[q]), W)
        hass.states.async_set("sensor.irraggiamento", str(round(1000 * sole[m])), {"unit_of_measurement": "W/m²"})
        hass.states.async_set("sensor.rete", str(round(rete)), W)
        hass.states.async_set("sensor.immissione", str(round(-rete)), W)
        return w, rete, bat

    for q in quali:
        hass.states.async_set(f"switch.{q}", "off")
    leggi(0)
    await avvia(hass, [carico(q, f"switch.{q}", APP[q][0], i + 1, sensore=f"sensor.{q}_w") for i, q in enumerate(quali)],
                {**CASA, "batteria": "sensor.batteria"} if accumulo else CASA)
    client = await hass_ws_client(hass)
    freezer.move_to(alle(0) - timedelta(minutes=1))
    voci = {c["entita"]: c["sensore"] for c in (await chiedi(client, "guida_solare/stato"))["carichi"]}
    for q in quali:
        w, kwh = APP[q]
        p = programma(nome=q, entita=f"switch.{q}", sensore=voci[f"switch.{q}"], kwh=kwh, w=w)
        if modo == "ricetta":
            p = ricetta(q, f"switch.{q}")
        elif modo == "immissione":
            p = regola(p, "sensor.immissione", w * .9, w * .4)
        elif modo == "immissione_negativa":
            p = regola(p, "sensor.immissione", w * .9, w * .4 - w)
        await chiedi(client, "chronos/schedules/toggle", schedule_id=await crea(client, p), enabled=True)
    casa.clear()
    for m in range(24 * 60):
        leggi(m)
        n = len(casa)
        await minuto(hass, freezer, alle(0) + timedelta(minutes=m))
        utili += sum(x == "on" and fatto[e.split(".")[1]] < APP[e.split(".")[1]][1] for e, x in casa[n:])
        w, rete, bat = leggi(m)
        dentro += (-bat * .95 if bat < 0 else -bat / .95) / 6e4
        casa_rete += max(0, rete) / 6e4
        tot = sum(w.values())
        dal_sole = max(0, min(tot, tot - rete - max(0, bat)))
        presi["sole"] += dal_sole / 6e4
        presi["rete"] += (tot - dal_sole) / 6e4
        for q in quali:
            fatto[q] += w[q] / 6e4
    ESITI[f"{'+'.join(quali)}|{tempo}|{modo}|{accumulo:g}"] = {
        "accensioni_utili": utili, "prelievo_casa": round(casa_rete, 2),
        "accensioni": sum(s == "on" for _, s in casa), "sole": round(presi["sole"], 2), "rete": round(presi["rete"], 2),
        "fatto": {q: round(v, 2) for q, v in fatto.items()}}
    Path(__file__).with_name("confronto.json").write_text(json.dumps(ESITI, indent=1) + "\n")

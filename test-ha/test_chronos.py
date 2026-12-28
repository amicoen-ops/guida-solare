"""Guida solare e Chronos insieme, su un Home Assistant vero. Chronos non e' modificato."""
from __future__ import annotations

from datetime import timedelta

import pytest
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

W = {"unit_of_measurement": "W", "device_class": "power"}
CASA = {"rete": "sensor.rete", "inverti": False, "soc_min": 0, "prezzo": 0.382, "ritiro": 0.0475}


def carico(nome, entita, potenza, priorita=5, **altro):
    return ConfigSubentryData(data={"entita": entita, "potenza": potenza, "priorita": priorita, **altro},
                              subentry_type="carico", title=nome, unique_id=entita)


@pytest.fixture
async def casa(hass):
    """Interruttori finti che cambiano davvero stato, e il conto di quante volte scattano."""
    for c in ("http", "frontend"):
        assert await async_setup_component(hass, c, {})
    await hass.config.async_update(time_zone="Europe/Rome", currency="EUR", latitude=45.07, longitude=7.69)
    scatti = []

    def servizio(stato):
        async def fai(call):
            ids = call.data["entity_id"]
            for e in [ids] if isinstance(ids, str) else ids:
                vecchio = hass.states.get(e)
                if vecchio is None or vecchio.state != stato:
                    scatti.append((e, stato))
                hass.states.async_set(e, stato, context=call.context)
        return fai
    async def niente(call):
        pass
    hass.services.async_register("logbook", "log", niente)
    # Chronos ha i suoi switch.*: registra i servizi veri, quindi i finti vanno messi dopo.
    hass.data["finti"] = lambda: [hass.services.async_register("switch", f"turn_{x}", servizio(x)) for x in ("on", "off")]
    return scatti


async def avvia(hass, carichi, dati=CASA):
    chronos = MockConfigEntry(domain="chronos", data={}, title="Chronos")
    chronos.add_to_hass(hass)
    assert await hass.config_entries.async_setup(chronos.entry_id)
    guida = MockConfigEntry(domain="guida_solare", data=dati, title="Guida solare", subentries_data=carichi)
    guida.add_to_hass(hass)
    assert await hass.config_entries.async_setup(guida.entry_id)
    await hass.async_block_till_done()
    hass.data["finti"]()
    return guida


async def chiedi(client, tipo, **dati):
    await client.send_json_auto_id({"type": tipo, **dati})
    r = await client.receive_json()
    assert r["success"], r
    return r["result"]


async def crea(client, p):
    """Gli stessi comandi di creaInChronos() in guida-solare/src/chronos.js."""
    s = dict(p["schedule"])
    regole = s.pop("weather_rules")
    d = await chiedi(client, "chronos/devices/add", entity_id=p["devices"][0]["entity_id"], alias=s["name"])
    s = await chiedi(client, "chronos/schedules/save", schedule={**s, "device_ids": [d["id"]]})
    for r in regole:
        i = r.pop("block_index")
        await chiedi(client, "chronos/rules/save", rule={**r, "targets": [{"schedule_id": s["id"], "block_index": i}]})
    return s["id"]


def alle(h, m=0):
    return dt_util.as_utc(dt_util.parse_datetime(f"2040-06-15 {h:02d}:{m:02d}:00").replace(tzinfo=dt_util.get_default_time_zone()))


async def minuto(hass, freezer, quando):
    freezer.move_to(quando)
    async_fire_time_changed(hass, quando)
    await hass.async_block_till_done()


async def test_i_sensori_ordinano_gli_apparecchi(hass, casa, hass_ws_client):
    hass.states.async_set("sensor.rete", "-2.5", {**W, "unit_of_measurement": "kW"})
    for e in ("switch.a", "switch.b"):
        hass.states.async_set(e, "off")
    await avvia(hass, [carico("Secondo", "switch.b", 1500, 7), carico("Primo", "switch.a", 2000, 1)])
    stato = await chiedi(await hass_ws_client(hass), "guida_solare/stato")
    assert [c["nome"] for c in stato["carichi"]] == ["Primo", "Secondo"]
    primo, secondo = (c["sensore"] for c in stato["carichi"])
    assert float(hass.states.get(primo).state) == float(hass.states.get(secondo).state) == 2500
    hass.states.async_set("switch.a", "on")                       # il primo parte: l'immissione cala di 2 kW
    hass.states.async_set("sensor.rete", "-500", W)
    await hass.async_block_till_done()
    assert float(hass.states.get(primo).state) == 2500, "il primo vede ancora tutto il sole"
    assert float(hass.states.get(secondo).state) == 500, "il secondo solo quello che resta"
    hass.states.async_set("sensor.rete", "unavailable")
    await hass.async_block_till_done()
    assert hass.states.get(primo).state == "unavailable"


async def test_la_batteria(hass, casa):
    hass.states.async_set("switch.a", "off")
    hass.states.async_set("sensor.rete", "0", W)
    hass.states.async_set("sensor.batteria", "-1800", W)          # si sta caricando con 1,8 kW
    hass.states.async_set("sensor.soc", "50", {"unit_of_measurement": "%"})
    await avvia(hass, [carico("A", "switch.a", 1000)], {**CASA, "batteria": "sensor.batteria", "soc": "sensor.soc", "soc_min": 80})
    s = next(e for e in hass.states.async_entity_ids("sensor") if e.startswith("sensor.a_"))
    assert float(hass.states.get(s).state) == 0, "sotto l'80% il sole va prima alla batteria"
    hass.states.async_set("sensor.soc", "85", {"unit_of_measurement": "%"})
    await hass.async_block_till_done()
    assert float(hass.states.get(s).state) == 1800
    hass.states.async_set("sensor.batteria", "700", W)            # la batteria alimenta la casa: non e' sole
    await hass.async_block_till_done()
    assert float(hass.states.get(s).state) == -700


async def test_il_programma_della_guida_gira_in_chronos(hass, casa, hass_ws_client, programma, freezer):
    hass.states.async_set("switch.boiler", "off")
    hass.states.async_set("sensor.rete", "300", W)
    await avvia(hass, [carico("Scaldacqua", "switch.boiler", 1200)])
    client = await hass_ws_client(hass)
    freezer.move_to(alle(7))                                      # nel futuro: i timer scattano solo in avanti
    sens = (await chiedi(client, "guida_solare/stato"))["carichi"][0]["sensore"]
    sid = await crea(client, programma(nome="Scaldacqua con il sole", entita="switch.boiler", sensore=sens, kwh=3.3, w=1200))
    sched = hass.data["chronos"]["store"].get_schedule(sid)
    assert sched["enabled"] is False, "nasce spento: lo accende la persona"
    await chiedi(client, "chronos/schedules/toggle", schedule_id=sid, enabled=True)

    acceso = lambda: hass.states.get("switch.boiler").state
    rete = lambda w: hass.states.async_set("sensor.rete", str(w), W)
    await minuto(hass, freezer, alle(8, 0))
    assert acceso() == "off"
    rete(-1300)
    for m in range(1, 6):
        await minuto(hass, freezer, alle(10, m))
    assert acceso() == "on", "con 1.300 W di sole parte"
    rete(-100)                                                    # l'immissione crolla perche' il boiler assorbe
    for m in range(6, 40):
        await minuto(hass, freezer, alle(10, m))
    assert acceso() == "on", "non si spegne per colpa di se stesso"
    rete(1000)                                                    # nuvola lunga: restano 200 W di sole
    for m in range(40, 45):
        await minuto(hass, freezer, alle(10, m))
    assert acceso() == "off"
    rete(300)
    await minuto(hass, freezer, alle(18, 0))
    assert acceso() == "on", "la sera recupera, il termostato fa il resto"
    await minuto(hass, freezer, alle(21, 0))
    assert acceso() == "off"
    assert casa == [("switch.boiler", s) for s in ("on", "off", "on", "off")]


async def test_se_il_sensore_sparisce_a_fine_finestra_si_spegne(hass, casa, hass_ws_client, programma, freezer):
    hass.states.async_set("switch.auto", "off")
    hass.states.async_set("sensor.rete", "-3000", W)
    await avvia(hass, [carico("Auto", "switch.auto", 2300)])
    client = await hass_ws_client(hass)
    freezer.move_to(alle(7))                                      # nel futuro: i timer scattano solo in avanti
    sens = (await chiedi(client, "guida_solare/stato"))["carichi"][0]["sensore"]
    sid = await crea(client, programma(nome="Auto", entita="switch.auto", sensore=sens, kwh=6, w=2300, rec=0))
    await chiedi(client, "chronos/schedules/toggle", schedule_id=sid, enabled=True)
    for m in range(5):
        await minuto(hass, freezer, alle(8, m))
    assert hass.states.get("switch.auto").state == "on"
    hass.states.async_set("sensor.rete", "unavailable")
    await minuto(hass, freezer, alle(12, 0))
    assert hass.states.get("switch.auto").state == "on", "Chronos lascia lo stato com'e' se il valore non si legge"
    await minuto(hass, freezer, alle(18, 0))
    assert hass.states.get("switch.auto").state == "off"


async def test_risparmio(hass, casa, freezer):
    freezer.move_to(alle(12))
    hass.states.async_set("switch.a", "on")
    hass.states.async_set("sensor.rete", "200", W)                # 1 kW acceso, 200 W dalla rete: 800 W di sole
    await avvia(hass, [carico("A", "switch.a", 1000)])
    for m in range(1, 61):
        await minuto(hass, freezer, alle(12) + timedelta(minutes=m))
    v = {s.attributes.get("device_class"): s for s in hass.states.async_all("sensor") if s.entity_id.startswith("sensor.guida_solare")}
    assert float(v["energy"].state) == pytest.approx(0.8, abs=0.01)
    assert float(v["monetary"].state) == pytest.approx(0.8 * (0.382 - 0.0475), abs=0.005)
    assert v["monetary"].attributes["unit_of_measurement"] == "EUR"


async def test_l_orologio_che_torna_indietro_non_toglie_energia(hass, casa, freezer):
    freezer.move_to(alle(12))
    hass.states.async_set("switch.a", "on")
    hass.states.async_set("sensor.rete", "0", W)
    await avvia(hass, [carico("A", "switch.a", 1000)])
    await minuto(hass, freezer, alle(12, 1))
    e = next(s.entity_id for s in hass.states.async_all("sensor") if s.attributes.get("device_class") == "energy")
    prima = float(hass.states.get(e).state)
    freezer.move_to(alle(11, 58))
    hass.states.async_set("sensor.rete", "10", W)
    await hass.async_block_till_done()
    assert float(hass.states.get(e).state) == prima > 0


async def test_configurazione_dall_interfaccia(hass, casa):
    hass.states.async_set("sensor.rete", "0", W)
    f = await hass.config_entries.flow.async_init("guida_solare", context={"source": "user"})
    f = await hass.config_entries.flow.async_configure(f["flow_id"], CASA)
    entry = f["result"]
    await hass.async_block_till_done()
    assert "guida-solare" in hass.data["frontend_panels"]
    dati = {"name": "Boiler", "entita": "switch.b", "potenza": 1200, "priorita": 1}
    for atteso in ("create_entry", "abort"):
        g = await hass.config_entries.subentries.async_init((entry.entry_id, "carico"), context={"source": "user"})
        g = await hass.config_entries.subentries.async_configure(g["flow_id"], dict(dati))
        assert g["type"] == atteso
        await hass.async_block_till_done()
    assert any(e.startswith("sensor.boiler_") for e in hass.states.async_entity_ids("sensor"))
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert "guida-solare" not in hass.data["frontend_panels"]

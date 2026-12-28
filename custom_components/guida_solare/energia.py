"""Il conto del sole disponibile. Nessun Home Assistant qui: solo numeri, in watt.

Perche' non basta il sensore dell'immissione: quando l'apparecchio parte,
l'immissione crolla proprio della sua potenza. Una regola a soglia lo legge
come "non c'e' piu' sole" e lo spegne, poi lo riaccende, e cosi' via. Qui la
potenza degli apparecchi gia' accesi viene rimessa nel conto."""
from __future__ import annotations

from dataclasses import dataclass


@dataclass
class Carico:
    """Un apparecchio, nell'ordine di priorita' in cui riceve il sole."""
    chiave: str
    acceso: bool
    watt: float                   # quanto assorbe adesso (0 se spento)


def sole_totale(rete: float, carichi: list[Carico], batteria: float | None = None,
                soc: float | None = None, soc_min: float = 0) -> float:
    """Watt di sole che gli apparecchi gestiti possono usare, tutti insieme.

    rete: + prelievo, - immissione. batteria: + scarica, - carica. Cio' che
    entra in batteria conta come disponibile solo da soc_min in su: sotto, il
    sole va prima alla batteria. Cio' che ne esce non e' sole, quindi si toglie.
    """
    sole = -rete + sum(c.watt for c in carichi if c.acceso)
    if batteria is not None:
        if batteria > 0:
            sole -= batteria
        elif soc_min <= 0 or (soc is not None and soc >= soc_min):
            sole -= batteria
    return sole


def sole_per_carico(totale: float, carichi: list[Carico]) -> dict[str, float]:
    """Sole disponibile per ciascuno: il totale meno chi viene prima ed e' acceso.

    Cosi' due apparecchi non si contendono lo stesso sole: quando quello con
    priorita' piu' alta parte, il secondo vede calare il suo e si ferma.
    """
    esito: dict[str, float] = {}
    for c in carichi:
        esito[c.chiave] = totale
        if c.acceso:
            totale -= c.watt
    return esito


def sole_usato(totale: float, carichi: list[Carico]) -> float:
    """Watt di sole che gli apparecchi accesi stanno usando davvero."""
    return max(0.0, min(totale, sum(c.watt for c in carichi if c.acceso)))

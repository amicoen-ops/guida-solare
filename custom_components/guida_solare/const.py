"""Nomi usati in tutta l'integrazione."""
DOMAIN = "guida_solare"
VERSIONE = "0.1.0"
CARICO = "carico"                 # tipo di sotto-voce: un apparecchio che puo' seguire il sole

RETE = "rete"                     # potenza di rete: + prelievo, - immissione
INVERTI = "inverti"               # il sensore ha i segni al contrario
IMMISSIONE = "immissione"         # sensore separato dell'immissione, se c'e'
BATTERIA = "batteria"             # + scarica, - carica
SOC = "soc"
SOC_MIN = "soc_min"               # sotto questa carica il sole va prima alla batteria
PREZZO = "prezzo"
RITIRO = "ritiro"

ENTITA = "entita"
POTENZA = "potenza"
SENSORE = "sensore"               # potenza misurata dell'apparecchio
PRIORITA = "priorita"

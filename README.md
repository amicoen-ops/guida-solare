# Guida solare

Una pagina web in italiano che risponde a una domanda: **se investo X, in quanto tempo rientro?** Vale per impianti fotovoltaici nuovi ed esistenti, batterie e riscaldamento.

**Per usarla:** scarica `guida-solare/guida-solare.html` e aprila con un doppio clic. Funziona senza rete e i dati restano sul dispositivo.

## Che cosa calcola

- Resa per comune, tarata su PVGIS, con una o due falde
- Computo dei costi: moduli, staffe, morsetti, cavi, protezioni, ore uomo
- Batterie a confronto: LFP, NMC, al sale, ioni di sodio, Bluetti
- Ottimizzatori Tigo e SolarEdge secondo le ombre
- Manutenzione, usura dell'inverter, grandine e danni
- Dispersioni della casa e riscaldamento: gas, pompa di calore, pellet, legna, solare termico
- Diagnosi di un impianto esistente

## Cartelle

| Percorso | Contenuto |
|---|---|
| `guida-solare/src/` | Motori di calcolo e interfaccia |
| `guida-solare/dati/` | Dati climatici e consumi, con gli script che li ricreano |
| `guida-solare/test/` | Test automatici |
| `guida-solare/PROGETTO.md` | Scelte, verifiche e punti deboli |
| `*.md` | Norme, metodi di calcolo, Home Assistant, progetti simili |

## Sviluppo

```bash
cd guida-solare && python3 costruisci.py
```

```bash
cd guida-solare && node --test test/*.test.js
```

## Limiti

Non sostituisce il progetto di un tecnico abilitato. Prezzi, incentivi e norme sono aggiornati al 28 dicembre 2026.

## Fonti dei dati

- Sole e resa: PVGIS, © Unione europea, 2001-2026; griglia dei comuni raccolta da [Kaleb Kassa](https://github.com/Kaleb-kass/LCA-Study) (MIT)
- Clima dei comuni: [clima-portale](https://github.com/addisfederico-web/clima-portale), dati Copernicus ERA5 modificati
- Coordinate: [ISTAT e Garda Informatica](https://github.com/RP92/comuni-italiani), CC BY 4.0
- Consumi orari: [ARERA](https://www.arera.it/dati-e-statistiche/dettaglio/analisi-dei-consumi-dei-clienti-domestici)

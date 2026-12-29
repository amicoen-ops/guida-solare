# Guida solare

Una pagina web in italiano che risponde a una domanda: **se investo X, in quanto tempo rientro?** Vale per impianti fotovoltaici nuovi ed esistenti, batterie e riscaldamento.

**[Apri la guida nel browser](https://amicoen-ops.github.io/guida-solare/guida-solare/guida-solare.html)**

Per usarla senza rete, scarica `guida-solare/guida-solare.html` e aprila con un doppio clic. I dati restano sul dispositivo.

## Che cosa calcola

- Resa per comune, tarata su PVGIS, con una o due falde
- Spazio sul tetto: quanti moduli entrano dalle misure della falda, disegno, e quanti conviene metterne
- Misure del tetto dalla mappa catastale ufficiale: cerchi via e numero, segni gli angoli di casa (serve la rete; a Trento e Bolzano, che hanno un catasto separato, sagome dalle foto aeree)
- Tetto disegnato come in un programma di progettazione: falde, camini, alberi, posa automatica dei moduli, vista 3D, ombre ora per ora
- Pannelli dalle schede tecniche dei produttori: misure, potenza, tensioni e correnti
- Computo dei costi: moduli, staffe, morsetti, cavi, protezioni, ore uomo
- Batterie a confronto: LFP, NMC, al sale, ioni di sodio, Bluetti
- Prezzo dell'elettricità dal 1995 e proiezione a 25 anni, con il rientro per ogni ipotesi
- Spesa per l'energia con e senza impianto, tutti i costi compresi, anche con una tassa futura ipotetica
- Superficie di pannelli e batteria per una casa autosufficiente
- Prestito con rata e TAEG, ostacoli all'orizzonte, orientamento migliore
- Quota già recuperata di un impianto esistente
- Ottimizzatori Tigo e SolarEdge secondo le ombre
- Manutenzione, usura dell'inverter, grandine e danni
- Dispersioni della casa e riscaldamento: gas, pompa di calore, pellet, legna, solare termico
- Diagnosi di un impianto esistente
- Durata dei pannelli, calo di resa, smontaggio e sostituzione, compresi nel rientro
- Comunità energetica: quanto aggiunge, con i dati ARERA e GSE
- Scaldacqua o auto che seguono il sole, con un programma pronto per Chronos

## In Home Assistant

La cartella `custom_components/guida_solare` porta la guida nella barra laterale e calcola il sole disponibile per ogni apparecchio. [Chronos Scheduler](https://github.com/Pricesswg/Chronos-Scheduler) di Alessandro Simonitto (MIT) accende e spegne. Istruzioni, prove e limiti: [chronos.md](chronos.md).

## Cartelle

| Percorso | Contenuto |
|---|---|
| `guida-solare/src/` | Motori di calcolo e interfaccia |
| `guida-solare/dati/` | Dati climatici e consumi, con gli script che li ricreano |
| `guida-solare/test/` | Test automatici |
| `guida-solare/PROGETTO.md` | Scelte, verifiche e punti deboli |
| `custom_components/guida_solare/` | Integrazione per Home Assistant |
| `test-ha/` | Prove con Home Assistant e Chronos veri |
| `*.md` | Norme, metodi di calcolo, Home Assistant, progetti simili |

## Sviluppo

```bash
cd guida-solare && python3 costruisci.py
```

```bash
cd guida-solare && node --test test/*.test.js
```

## Contribuire

Correzioni, prezzi aggiornati e nuove funzioni sono benvenuti: vedi [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenza e uso

**Solo uso non commerciale.** `guida-solare/src/terzi.js`, e quindi anche `guida-solare.html` che lo contiene, usa codice adattato da due progetti con licenza [PolyForm Noncommercial 1.0.0](licenze/PolyForm-Noncommercial-1.0.0.md) (<https://polyformproject.org/licenses/noncommercial/1.0.0>):

Required Notice: Copyright Archeido S.r.l. (https://archeido.com)

Required Notice: Copyright 2026 Antonio Guida

Progetti di origine: [SolarIQ](https://github.com/archeido-srl/solariq) e [PV Lab](https://github.com/AntoG00/PVLab). Chi riceve una copia deve ricevere anche questi avvisi. Anche il resto del progetto è distribuito con la stessa licenza, nel file [LICENSE](LICENSE); i dati di terzi mantengono le loro, elencate in fondo. Per preventivi o valutazioni a pagamento serve il permesso scritto dei due autori.

## Limiti

Non sostituisce il progetto di un tecnico abilitato. Prezzi, incentivi e norme sono aggiornati al 29 dicembre 2026.

## Fonti dei dati

- Sole e resa: PVGIS, © Unione europea, 2001-2026; griglia dei comuni raccolta da [Kaleb Kassa](https://github.com/Kaleb-kass/LCA-Study) (MIT)
- Clima dei comuni: [clima-portale](https://github.com/addisfederico-web/clima-portale), dati Copernicus ERA5 modificati
- Coordinate: [ISTAT e Garda Informatica](https://github.com/RP92/comuni-italiani), CC BY 4.0
- Consumi orari: [ARERA](https://www.arera.it/dati-e-statistiche/dettaglio/analisi-dei-consumi-dei-clienti-domestici)

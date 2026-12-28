# Progetti simili: che cosa prendere (28 dicembre 2026)

Contributi, due falde, curva di carico e sensibilità sono idee riscritte da zero. Da SolarIQ e PV Lab, dopo aver letto le due licenze, è stato adattato anche del codice: sta tutto in `guida-solare/src/terzi.js`.

| Progetto | Che cosa fa | Licenza | Idea utile | Stato |
|---|---|---|---|---|
| [SolarIQ](https://github.com/archeido-srl/solariq) | Simulatore italiano, orario, su PVGIS | PolyForm Noncommercial 1.0.0 | Contributi regionali; quota già recuperata con i prezzi storici; profilo dell'orizzonte; orientamento migliore | **fatti**, codice adattato |
| [PV Lab](https://github.com/AntoG00/PVLab) | Fotovoltaico, batteria e pompa di calore in Italia | PolyForm Noncommercial 1.0.0 | Quale dato sposta di più il risultato; più falde; prestito con TAEG | **fatti**, prestito con codice adattato |
| [PVVerdict](https://github.com/duckycoding-dev/pvverdict) | PVGIS nel browser, due scenari | AGPL-3.0 | Curva di carico del distributore; più falde | **fatti** |
| [Simulatore di ToX82](https://github.com/ToX82/simulatore-business-plan-fotovoltaico-pompa-di-calore) | Piano a 25 anni in un file HTML | nessuna indicata | Rata del finanziamento | **fatta**, partendo da PV Lab |
| [battery-payback](https://github.com/larsvanbraam/battery-payback) | Batterie olandesi sui consumi orari veri | MIT | Classifica di modelli reali, ognuno nelle sue taglie | da fare |
| [cersim](https://github.com/raccasamuele/comunita-energetica-cer) | Comunità energetiche e condomini | MIT | Energia condivisa e contributi GSE | da fare |
| [electrITHA](https://github.com/giorgioparri/electr-it-ha) | Costo vero del kWh italiano in Home Assistant | GPL-3.0 | Leggere il prezzo reale dalla casa | per la fase Home Assistant |
| [Chronos Scheduler](https://github.com/Pricesswg/Chronos-Scheduler) | Programmi settimanali e regole in Home Assistant, di Alessandro Simonitto | MIT | Accendere gli apparecchi quando c'è sole | **collegato**, senza copiare codice: [chronos.md](chronos.md) |
| [EMHASS](https://github.com/davidusb-geek/emhass) | Ottimizza carichi e batteria in Home Assistant | MIT | Pilotare la batteria: affiancarlo, non rifarlo | per la fase Home Assistant |
| [Energy Pilot](https://github.com/Clahen86/Energy-pilot) | Gestione automatica della casa | MIT | Modalità "ombra": mostra che cosa farebbe senza comandare; risparmio misurato | per la fase Home Assistant |
| [Open-Meteo Solar Forecast](https://github.com/rany2/ha-open-meteo-solar-forecast) | Previsione di produzione | Apache-2.0 | Previsione gratuita con più falde | per la fase Home Assistant |

**Che cosa abbiamo in più.** Nei README letti non ho trovato insieme computo dei materiali con sezioni e ore, manutenzione, confronto dei moduli per località, dispersioni della casa e biomassa.

**Non presi da SolarIQ e PV Lab, e perché.** Trasposizione della luce e scarico dei dati PVGIS: il nostro motore è già tarato su PVGIS e funziona senza rete. Pompa di calore di PV Lab: vuole un server Python e i consumi orari del gas. Prezzi orari di borsa: i dati GME non si possono ridistribuire.

**Che cosa permette la licenza.** Uso personale, studio e ricerca, anche con modifiche e pubblicazione gratuita, se si allegano licenza e avvisi di copyright. Preventivi o valutazioni a pagamento per clienti richiedono un permesso scritto dei due autori: PV Lab lo dice in modo esplicito.

**Reddit.** Il sito non è raggiungibile da questa sessione e le ricerche non hanno restituito discussioni utili.

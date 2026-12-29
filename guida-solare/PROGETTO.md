# Guida solare: nota di progetto (29 dicembre 2026)

**Scopo.** Studio, progettazione e ottimizzazione energetica di impianti solari nuovi ed esistenti. Risposta sempre in vista: con un investimento X, in quanto tempo si rientra al costo dell'energia di oggi.

**Strada scelta.** Una pagina web unica, che funziona senza rete e in futuro può diventare un pannello di Home Assistant. Scartate: foglio di calcolo (scomodo a passo orario) e integrazione diretta (richiede subito un'installazione).

**Struttura**
- `guida-solare.html`: la pagina pronta, da aprire con un doppio clic
- `src/motore.js`: calcoli, senza pagina, rete o Home Assistant
- `src/computo.js`: materiali, protezioni, cavi, ore uomo, manutenzione e usura
- `src/tetto.js`: moduli che entrano su falda, trapezio, triangolo e tetto piano
- `src/mappa.js`: immagini della mappa catastale (WMS dell’Agenzia delle Entrate) e casa segnata a mano; vie, numeri civici e sagome di riserva dai riquadri aperti Overture Maps, lettore PMTiles e MVT
- `src/moduli.js`: pannelli con i valori delle schede tecniche, unica fonte di misure e dati elettrici
- `src/disegno.js`: falde a poligono, posa dei moduli, ombre in tre dimensioni
- `src/vista3d.js`: vista WebGL 2 con le ombre del sole, senza librerie
- `src/interfaccia-disegno.js`: editor del tetto
- `src/luogo.js`: comune dall'indirizzo, sole tarato su PVGIS, temperatura di progetto, neve, confronto moduli
- `src/alternative.js`: ottimizzatori, falde diverse sulla stessa stringa, sistemi Bluetti
- `src/terzi.js`: prestito, orizzonte, orientamento e quota già recuperata, adattati da PV Lab e SolarIQ (PolyForm Noncommercial, solo uso non commerciale)
- `src/prezzi.js`: prezzo dell'elettricità 1995-2026, proiezione a 25 anni, ipotesi di tassa futura
- `src/riscaldamento.js`, `src/interfaccia-termica.js`: dispersioni, generatori, solare termico, isolamento, Conto Termico
- `src/interfaccia.js`: elemento `<guida-solare>`; il punto di aggancio è `collega({consumiOre, misuratiMesi})`
- `dati/dati.json`: anno solare PVGIS (45 N, 8 E) e profili orari ARERA 2025
- `dati/comuni.json`: 7.896 comuni; si ricrea con `dati/estrai_comuni.py` e poi `dati/tara_pvgis.js`
- `dati/fonti/pvgis_it_yield.csv`: 527 punti PVGIS 5.3 (Kaleb Kassa, licenza MIT; dati © Unione europea)
- `costruisci.py`: rigenera la pagina. Test: `node --test test/*.test.js` (102)

**Consegne**
1. Ottimizzazione: autoconsumo, batterie a confronto, diagnosi, rientro. **Fatta.**
2. Progettazione: computo, stringhe e cavi, manutenzione, luogo, moduli, spazio sul tetto, ottimizzatori, Bluetti, riscaldamento e dispersioni **fatti**. Mancano auto elettrica e sostituzione dei componenti.
3. Manuale del corso corretto e aggiornato, checklist stampabili, normativa.

**Verifiche**
- Producibilità: uguale a PVGIS sul piano orizzontale; entro 0,6% da pvlib su 8 orientamenti.
- Batteria: stesso prelievo dell'ottimo di programmazione lineare su 8760 ore, per 4 tecnologie.
- Autoconsumo: alcuni punti sopra uno studio tedesco (HTW 2014). Differenza attesa per sole e consumi italiani, ma non confermata su case italiane.

- Resa per comune: errore mediano 2,4% togliendo un punto PVGIS alla volta (90% dei punti entro 10,5%). Pisa, quattro orientamenti: da -4,3% a -8,5% rispetto a PVGIS. Otto città: scarto medio 2,3%, Napoli circa -7%.
- Dispersioni: conto a mano, trasmittanze UNI/TR 11552, tre prove del metodo f-chart. Nessun confronto con una casa vera.

- Prezzi futuri: prova all'indietro dal 2008, 2010, 2012, 2015 e 2018. La tendenza è rimasta sotto i prezzi veri dell'11-18%, il prezzo fermo del 23-33%. I cinque anni di partenza si sovrappongono: non sono prove indipendenti.

**Scelte.** Prezzo dell'energia: il conto parte dalla crescita 1995-2026, perché il 4° trimestre 2026 è un picco (+37% sul 3°); prezzo fermo, solo inflazione, futuri bassi e alti restano sempre in tabella. Energia ceduta ferma al prezzo di oggi. Tassa futura spenta, ma il suo effetto è sempre scritto. L'indirizzo non viene salvato né inviato. Manutenzione: nel rientro dell'impianto nuovo; su quello esistente è mostrata a parte, perché si paga anche senza l'intervento (casella per caricarla). Biomassa: niente Conto Termico se si toglie metano o GPL.

**Da aggiornare a gennaio 2027.** PVGIS, fuori servizio fino al 3 gennaio secondo l'utente: rifare il controllo sui comuni. Legge di bilancio: controllare il testo in Gazzetta (la guida usa già 50% e 36%, approvati il 29 dicembre 2026), prezzo minimo garantito e tariffe 2027, prezzo ARERA del 1° trimestre 2027 in `src/prezzi.js`.

**Dati deboli.** Batteria al sale (costo da fonti vecchie, consumo da uno studio simulato), ioni di sodio (ipotesi), costi unitari del fotovoltaico, prezzi dei moduli Jinko e REC, caldaie a pellet e a legna, finestre, piccoli guasti, prezzo del GPL. Per Bluetti: resa, consumo a vuoto e profondità di scarica letti nella scheda EP600; prezzi solo dai risultati di ricerca; certificato CEI 0-21 di EP760 ed EP2000 non trovato. Per gli ottimizzatori: un solo valore medio di recupero, le ombre vere cambiano da tetto a tetto. La lettura della curva di carico del distributore è provata solo su file costruiti da me.

**Spazio sul tetto.** Bordo sulla falda da 0,3 a 0,5 m, scelta dell'autore: il conto usa 0,5 e mostra anche il risultato a 0,3. Cercata il 28 dicembre 2026 una norma nazionale che fissi questa misura per le case: non trovata. 0,6 m sul tetto piano (manuali K2) e 1 m per gli edifici soggetti ai Vigili del Fuoco: letti solo dai risultati di ricerca. Moduli tutti nello stesso verso; camini e ombre si tolgono a mano. Il computo suppone moduli in verticale su due profili: con i moduli in orizzontale il costo della struttura cambia un po'.

**Tetto disegnato.** Per ogni modulo guardo 6 punti, due per diodo, in 2160 direzioni del cielo (5 gradi per 3): se uno dei due punti è coperto, quel terzo di modulo non prende luce diretta. La diffusa si riduce della quota di cielo coperta. Confronto: un muro lungo a sud dà la stessa perdita, entro 3 punti, del calcolo con l'ostacolo all'orizzonte. Senza ottimizzatori la perdita di ogni falda sale a `perdita ÷ (1 − 36%)`; con gli ottimizzatori resta quella dei singoli moduli.
Limiti: riflessi dal suolo e dalle case vicine non contati; alberi sempre con le foglie; ogni falda sul suo ingresso dell'inverter; quota del terreno uguale dappertutto.

**Schede dei pannelli.** Lette il 28 dicembre 2026 dai siti dei produttori: Trina, Jinko, LONGi, AIKO, REC. Quella SolarEdge viene dal distributore VP Solar, perché il sito del produttore rifiuta le letture automatiche. Prova automatica: `Vmp × Imp` torna con la potenza entro lo 0,5% per tutte le taglie. I prezzi non stanno nelle schede e restano stime.

**Mappa catastale.** È la fonte principale. Servizio WMS pubblico dell’Agenzia delle Entrate, licenza CC BY 4.0, senza chiavi: particelle, fabbricati, strade, acque e numeri di particella, EPSG:6706, immagini fino a 2048 punti, fabbricati visibili solo sotto la scala 1:5000. Il servizio non manda le intestazioni CORS (verificato il 28 dicembre 2026): la pagina può mostrare le immagini ma non leggerne i punti, e non può usare il WFS con i contorni delle particelle. Per questo gli angoli della casa li segna la persona. Il catasto disegna i muri: la sporgenza del tetto si chiede a parte. Trento e Bolzano hanno un catasto proprio e non sono coperti. La stessa immagine resta sotto il disegno del tetto e non viene salvata. Il server vede la zona chiesta e l’indirizzo di rete, mai la via o il numero.

**Numeri civici e sagome di riserva.** Dati Overture Maps letti dal browser, dall'archivio pubblico su Amazon S3, senza chiavi: l'ultima versione disponibile, un riquadro da circa 1,7 km alla volta. Si scarica solo dopo il tocco sul pulsante. Il server vede il riquadro e l'indirizzo di rete, mai la via o il numero: la ricerca avviene nella pagina. Nel file non c'è nessun dato di mappa. Licenze: edifici ODbL, numeri civici CC BY 4.0, citate sotto la mappa.
Limiti delle sagome di riserva: quasi tutte riconosciute in automatico dalle foto aeree; niente colmo né inclinazione; case unite o a L misurate con il rettangolo che le contiene (avviso sotto l'85% di riempimento); numeri civici segnati sulla strada; nelle città la ricerca si ferma dopo circa 40 MB di indirizzi non compressi e chiede di spostare la mappa. Prova del lettore: 276 edifici di un comune piemontese, scarto tipico 13-17 cm e massimo 0,55 m rispetto ai dati di partenza. Nessun confronto con misure dal vero. Non funziona dove la pagina è chiusa verso la rete, per esempio negli artifact.

**Prezzi storici.** Medie approssimate di SolarIQ. Il 2022 (0,371) è vicino alla media ARERA (0,364), il 2023 (0,301) è più basso (0,388): per questo la guida mostra anche un intervallo del 20%. Non è provato con le bollette vere di un impianto.

**Fonti provate il 28 dicembre 2026 senza riuscirci:** PVGIS (fuori servizio fino al 3 gennaio), prezzario Piemonte 2026 (connessione interrotta), negozio Bluetti e Ministero del Lavoro (rifiutano le letture automatiche), rapporto danese sugli ottimizzatori (pagina spostata).

**Rientro definitivo.** Dal 28 dicembre 2026 "rientro" è il momento dal quale il saldo resta positivo fino a 25 anni, con inverter, batteria e smontaggio dei pannelli compresi. Il primo pareggio resta indicato a parte. Con l'esempio di partenza e la detrazione al 50%: primo pareggio 9,4 anni, rientro 17,7. Al 36%: 11,1 e 19,3.

**Fine vita dei pannelli.** Smontaggio: 8 ore più metà delle ore di posa, sicurezza e 100 € di trasporto. Pannelli nuovi: prezzo dei moduli più metà delle ore di posa, sulle staffe esistenti. Sono stime. Per un impianto già acceso non entrano nel rientro dell'intervento: si pagano comunque.

**Comunità energetica.** `src/cer.js` usa tariffe e contributi ufficiali 2026; le quote di energia condivisa e di ricavo al socio sono ipotesi modificabili.

**Chronos.** `src/chronos.js` prepara il programma; `costruisci.py` crea anche il file del pannello di Home Assistant. Prove e limiti in `../chronos.md`.

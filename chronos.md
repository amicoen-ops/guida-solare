# Guida solare e Chronos in Home Assistant

La guida dice quanto conviene spostare un consumo nelle ore di sole. [Chronos Scheduler](https://github.com/Pricesswg/Chronos-Scheduler), di Alessandro Simonitto (licenza MIT), lo sposta davvero. Questo repository aggiunge l'integrazione `guida_solare`, che fa parlare i due. Chronos non è modificato e il suo codice non è copiato qui.

## Che cosa fa ciascuno

| Parte | Compito |
|---|---|
| Guida solare, pagina | Legge i consumi orari, calcola il risparmio e il rientro, prepara il programma |
| Guida solare, integrazione | Calcola ogni momento quanto sole resta per ogni apparecchio e lo espone come sensore |
| Chronos | Accende e spegne, con orari, regole e controllo manuale |

L'integrazione non comanda nessun apparecchio.

## Installare

Serve Home Assistant 2025.3 o successivo. Provato con Home Assistant 2026.10.4 e Chronos 1.53.1.

1. Installa Chronos seguendo il suo README.
2. Copia la cartella `custom_components/guida_solare` dentro `config/custom_components/` e riavvia.
3. In **Impostazioni → Dispositivi e servizi → Aggiungi integrazione** scegli **Guida solare**.
4. Indica il sensore di potenza della rete: positivo quando prelevi, negativo quando immetti. Se il tuo è al contrario, spunta la casella. La batteria è facoltativa.
5. Con **Aggiungi un apparecchio** indica interruttore, potenza e priorità.

Nella barra laterale compare **Guida solare**.

## Creare il programma

1. Apri **Guida solare** e, in **Un apparecchio che segue il sole**, scegli l'apparecchio.
2. **Leggi i consumi da Home Assistant** usa le statistiche orarie della dashboard Energia.
3. **Crea in Chronos** crea il programma **spento**. Serve un utente amministratore.
4. Aprilo in Chronos, controllalo e accendilo.

Se la guida è aperta fuori da Home Assistant, **Scarica il programma per Chronos** dà un file da importare in Chronos.

## Il sensore del sole disponibile

`sole = immissione + potenza degli apparecchi gestiti già accesi + ciò che entra in batteria − ciò che ne esce`

Ogni apparecchio vede il totale meno quello che usano gli apparecchi con priorità più alta. Se manca una lettura, il sensore diventa non disponibile invece di dare un numero sbagliato.

Perché non basta l'immissione: quando l'apparecchio parte, l'immissione cala della sua potenza. Una regola che spegne sotto una soglia **positiva** di immissione lo ferma subito, poi lo riaccende, e così via.

## Prove

Eseguite il 28 dicembre 2026 su Home Assistant 2026.10.4 e Chronos 1.53.1 veri, con sensori finti. **Non ancora provato in una casa reale.**

- 7 prove automatiche: creazione, accensione, spegnimento, priorità, batteria, dati mancanti.
- Prova completa nel browser: 8.759 valori orari letti, programma creato, acceso, scaldacqua partito.
- 30 giornate simulate minuto per minuto: 4,5 kWp, scaldacqua da 1,2 kW (3,3 kWh) e auto da 2,3 kW (6 kWh).

Giornata variabile, senza batteria:

| Regola | Accensioni | kWh dal sole | kWh dalla rete |
|---|---|---|---|
| Fascia fissa 11-14 con salto se il sole è debole | 2 | 5,64 | 3,68 |
| Immissione, spegne sotto una soglia positiva | 54 | 8,46 | 0,86 |
| Immissione, spegne sotto una soglia negativa | 7 | 8,34 | 0,98 |
| Sole disponibile di Guida solare | 13 | 8,18 | 1,13 |

Stessa giornata con batteria da 5 kWh: soglia negativa 2 accensioni, 7,15 kWh dal sole e 1,84 kWh prelevati da tutta la casa; Guida solare 13 accensioni, 8,18 kWh e 1,74 kWh.

**Come leggerle.** Senza batteria, Chronos da solo con una soglia negativa ben scelta va altrettanto bene, con meno accensioni. Il sensore serve quando ci sono più apparecchi o una batteria, e toglie il calcolo della soglia. Il guadagno di energia è piccolo. L'errore da evitare è la soglia positiva. Tutti i risultati sono in [`test-ha/confronto.json`](test-ha/confronto.json).

## Rifare le prove

Serve una copia di Chronos e un ambiente Python con `pytest-homeassistant-custom-component`.

```bash
cd test-ha && CHRONOS=/percorso/Chronos-Scheduler python -m pytest
```

```bash
cd test-ha && CHRONOS=/percorso/Chronos-Scheduler python -m pytest -m lento
```

## Limiti

- Lo scaldacqua deve comunque arrivare a 60 °C con regolarità, contro la legionella: il suo termostato resta attivo.
- **Crea in Chronos** usa i comandi interni `chronos/*`, che possono cambiare tra una versione e l'altra. Il file da importare usa il formato `chronos_export: 1`.
- Potenze oltre la portata della presa o del relè vanno comandate con un contattore, installato da un elettricista.

## Licenze

Chronos è MIT. Guida solare è [PolyForm Noncommercial 1.0.0](LICENSE). I due si possono usare insieme, ma il codice di questo repository non può entrare in Chronos senza un permesso.

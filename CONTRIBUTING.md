# Come contribuire

1. Fai un fork e crea un ramo.
2. Modifica i file in `guida-solare/src/`, non `guida-solare.html`: quello lo genera lo script.
3. Rigenera la pagina e lancia i test:

```bash
cd guida-solare && python3 costruisci.py && node --test test/*.test.js
```

4. Apri una pull request che dice che cosa cambia e da dove vengono i numeri.

## Regole

- Ogni formula, prezzo o norma deve avere una fonte visibile. Se è una stima, scrivilo.
- I pannelli si aggiungono in `src/moduli.js` solo con i valori STC copiati dalla scheda tecnica del produttore, con indirizzo e versione. Niente valori stimati: se la scheda manca, il pannello non entra.
- La pagina funziona senza rete e non invia dati. Unica eccezione: la mappa catastale con i numeri civici, che si scarica solo se la persona tocca il pulsante e chiede solo riquadri di mappa, mai l'indirizzo. Altri servizi esterni no.
- Mai dati personali: indirizzi, POD, bollette o preventivi veri.
- Codice di altri progetti solo se la licenza lo permette, con i suoi avvisi di copyright. Il codice AGPL o GPL non è compatibile con la licenza di questo progetto.

## Dove serve aiuto

- Provare la lettura della curva di carico con file veri del distributore.
- Confrontare il rientro calcolato con bollette e impianti reali.
- Prezzi di materiali, manutenzione e batterie da preventivi recenti.
- Pannello per Home Assistant (vedi `home-assistant.md`).

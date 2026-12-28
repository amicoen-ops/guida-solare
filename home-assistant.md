# Home Assistant: come predisporre lo strumento solare

Ricerca del 28 dicembre 2026. Versione stabile di riferimento: Home Assistant Core **2026.12.3** (ultimo tag pubblicato). Ho letto anche il ramo `dev` (2027.1.0.dev0) per vedere cosa sta per cambiare.

Tutto è ricavato da codice e documentazione. **Niente è stato provato su un'istanza reale di Home Assistant.** Dove una conclusione è mia e non è scritta nella fonte, è segnata come *(deduzione)*.

**Attenzione alle guide vecchie.** Nel 2026 sono cambiate molte cose:

- La documentazione per sviluppatori si è spostata il 16 ottobre 2026: `developers.home-assistant` è fermo, il nuovo archivio è `contributors.home-assistant.io`. Fonte: [developers.home-assistant/README](https://raw.githubusercontent.com/home-assistant/developers.home-assistant/master/README.md)
- Gli "add-on" ora si chiamano **app**.
- HACS è stato sostituito dal **Marketplace** integrato, dalla versione 2026.11. Fonte: [_integrations/marketplace.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_integrations/marketplace.markdown)
- Il Core non accetta più nuove integrazioni: si pubblicano nel Marketplace. Fonte: [blog/2026-12-01-new-integrations-go-to-the-marketplace.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/blog/2026-12-01-new-integrations-go-to-the-marketplace.md)
- La porta predefinita è 80 sulle nuove installazioni Home Assistant OS, 8123 sulle altre. Le impostazioni HTTP (CORS compreso) si gestiscono dall'interfaccia, non più in `configuration.yaml`. Fonti: [_integrations/http.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_integrations/http.markdown) e [configuration/remote.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/configuration/remote.markdown)

---

## 1. Architettura consigliata

Tre strati separati:

1. **Motore di calcolo**: funzioni pure in JavaScript o TypeScript. Nessun accesso a pagina, rete o Home Assistant. Entrano numeri nelle unità del contratto dati (sezione 7), escono numeri.
2. **Interfaccia**: un solo *custom element* standard, per esempio `<guida-solare>`, con stili nel proprio shadow root.
3. **Sorgente dati intercambiabile**, scelta da chi ospita l'elemento:
   - `Manuale`: moduli, CSV, file JSON. È l'unica che serve oggi.
   - `HomeAssistant`: riceve `hass` e usa solo `hass.callWS(...)`.

| Dove gira | Cosa carica l'elemento | Sorgente dati |
| --- | --- | --- |
| Oggi: browser e telefono | `index.html` con `<guida-solare>` | Manuale |
| Domani: Home Assistant | pannello personalizzato, stesso file JS | HomeAssistant |

**Perché questa scelta.** Un pannello personalizzato *è* un custom element: Home Assistant lo crea e gli assegna `hass`, `narrow`, `route` e `panel`. Lo stesso file funziona quindi in una pagina qualunque, dove `hass` semplicemente non arriva. Dentro Home Assistant l'autenticazione è già risolta: niente token, CORS o indirizzi da configurare. Fonte: [custom-ui/panel.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/panel.md)

**Come distribuirlo.** Il Marketplace non installa pannelli da soli. Le strade sono due: copiare a mano il file in `www` con il blocco `panel_custom`, oppure una piccola **integrazione personalizzata** che serve il file e registra il pannello. Per provare basta la prima; per l'uso stabile conviene la seconda. Fonte: [custom-ui/panel.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/panel.md)

### Regole da rispettare fin da ora

- Classi JavaScript standard (ES2015 o successive). Gli elementi convertiti in funzioni ES5 non sono supportati. Fonte: [custom-ui/panel.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/panel.md)
- Librerie incluse nel file, niente CDN *(deduzione: serve anche per l'uso senza rete)*.
- Non usare componenti `ha-*`: non sono un'API garantita e possono cambiare a ogni versione. Fonte: [custom-ui/index.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/index.md)
- Colori tramite variabili CSS del tema con valore di riserva, per esempio `var(--primary-text-color, #212121)`. Fonte: [custom-ui/index.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/index.md)
- Cercare gli elementi nel proprio shadow root, non con `document.getElementById`. Gli stili globali della pagina non arrivano dentro il pannello *(deduzione)*.
- Il pannello deve disegnare da sé l'intestazione e il pulsante del menu su schermo stretto. Fonte: [custom-ui/panel.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/panel.md)
- `hass` viene riassegnato a ogni cambio di stato della casa: non ricalcolare tutto ogni volta. Fonte: [reference/hass-object.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/reference/hass-object.md)
- Percorsi relativi per risorse e navigazione, così resta aperta anche la strada dell'app con ingress (sezione 2).
- Prefisso proprio per le chiavi in `localStorage`: nel pannello si condivide l'origine con Home Assistant *(deduzione)*.
- Esporta/importa progetto in JSON con campo `schema_version`. È il ponte tra uso autonomo e uso in Home Assistant *(proposta)*.

---

## 2. Modi per ospitare l'interfaccia

| Modo | Cosa richiede | Vantaggi | Limiti | Stesso codice da solo? |
| --- | --- | --- | --- | --- |
| **Pannello personalizzato** | File JS e `panel_custom` in YAML, o integrazione | Pagina intera, `hass` completo, voce nel menu | Non distribuibile da solo nel Marketplace | **Sì** |
| **Scheda personalizzata** (card) | File JS come risorsa della dashboard, `setConfig()` | Installabile dal Marketplace, sta accanto ad altre schede | Spazio ridotto: poco adatta a guida e calcolatori lunghi | Sì, con un piccolo involucro |
| **Dashboard "Pagina web"** (iframe) | Un indirizzo URL | Nessun codice, si fa subito | Non riceve `hass`: per leggere dati serve un accesso separato | Sì, è la pagina stessa |
| **App con ingress** (ex add-on) | Contenitore Docker e server web sulla porta 8099 | Può avere un backend e calcoli lunghi | Solo dove c'è il Supervisor; più manutenzione | Sì, se tutti gli URL sono relativi |
| **Integrazione personalizzata** | Python in `custom_components/` | Registra il pannello, può creare sensori e comandi propri | Codice Python da mantenere; riavvio a ogni aggiornamento | L'interfaccia sì, il Python no |

### Dettagli utili

**Pannello.** Per provarlo a mano:

```yaml
panel_custom:
  - name: guida-solare
    url_path: guida-solare
    sidebar_title: Guida solare
    sidebar_icon: mdi:solar-power
    module_url: /local/guida-solare.js
```

- `embed_iframe: true` isola il pannello dal resto; utile solo se una libreria entra in conflitto. Fonte: [custom-ui/panel.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/panel.md)
- Da Python si usa `async_register_panel()`, con nomi diversi per alcuni campi (`webcomponent_name`, `frontend_url_path`, `trust_external`). Fonte: [panel_custom/__init__.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/panel_custom/__init__.py)
- I file in `www` (indirizzo `/local/`) sono leggibili **senza accesso**: mai metterci dati o segreti. Fonte: [custom-ui/resources.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/resources.md)

**Scheda.** Buona come aggiunta futura, per esempio "autoconsumo di oggi", riusando lo stesso motore. Fonte: [custom-ui/card.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/card.md)

**Pagina web.** Se Home Assistant è in HTTPS, non si possono incorporare pagine HTTP. Il riquadro è isolato (sandbox), con script e stessa origine consentiti. Fonti: [_dashboards/iframe.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_dashboards/iframe.markdown) e [util/iframe.ts](https://raw.githubusercontent.com/home-assistant/frontend/dev/src/util/iframe.ts)

**App con ingress.** L'accesso è gestito da Home Assistant.

- L'interfaccia sta sotto un percorso variabile, quindi servono URL relativi.
- Il server deve accettare connessioni solo da `172.30.32.2`.
- `X-Ingress-Path` è deprecato e sarà tolto nella 2027.12: usare `X-Forwarded-Prefix`.
- Con `homeassistant_api: true` l'app agisce come **amministratore**, quindi è un permesso sproporzionato per una sola lettura.

Fonti: [guides/ingress.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/apps/guides/ingress.md) e [guides/communication.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/apps/guides/communication.md)

---

## 3. Leggere i dati

### WebSocket o REST

Usare il **WebSocket**. È l'API principale e ha i comandi per statistiche ed energia. La REST va bene per letture singole da script. Fonti: [internals/websocket-api.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/internals/websocket-api.md) e [internals/rest-api.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/internals/rest-api.md)

La REST non ha un indirizzo dedicato alle statistiche. Si può chiamare l'azione `recorder.get_statistics` con `POST /api/services/recorder/get_statistics?return_response`, ma l'azione è riservata agli amministratori. Fonti: [recorder/services.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/recorder/services.py) e [internals/rest-api.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/internals/rest-api.md)

Dentro il pannello basta:

```js
const prefs = await hass.callWS({ type: "energy/get_prefs" });
```

### Autenticazione, solo per un eventuale collegamento dall'esterno

1. La pagina manda l'utente a `/auth/authorize` con `client_id` e `redirect_uri` (stesso host e porta).
2. Scambia il codice con `POST /auth/token`: token di accesso da 1800 secondi e token di rinnovo, che scade dopo 90 giorni di inutilizzo.
3. Sul WebSocket: arriva `auth_required`, si risponde `{"type":"auth","access_token":"..."}`, arriva `auth_ok`.

Da usare con PKCE (metodo `S256`). La libreria `home-assistant-js-websocket` fa tutto questo da sola. Fonti: [internals/auth-api.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/internals/auth-api.md) e [home-assistant-js-websocket/README](https://raw.githubusercontent.com/home-assistant/home-assistant-js-websocket/master/README.md)

### Statistiche a lungo termine

- Statistiche brevi: ogni 5 minuti, conservate come lo storico (10 giorni di norma).
- Statistiche lunghe: ogni ora, **mai cancellate automaticamente**. Sono la base per confrontare resa misurata e attesa.
- Esistono solo per sensori con `state_class` e valore numerico.

Fonte: [configuration/long-term-statistics.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/configuration/long-term-statistics.markdown)

**Richiesta:**

```json
{
  "id": 21,
  "type": "recorder/statistics_during_period",
  "start_time": "2026-06-01T00:00:00+02:00",
  "end_time": "2026-07-01T00:00:00+02:00",
  "statistic_ids": ["sensor.fv_energia", "sensor.fv_potenza"],
  "period": "hour",
  "units": { "energy": "kWh", "power": "kW" },
  "types": ["change", "mean"]
}
```

- `period`: `5minute`, `hour`, `day`, `week`, `month`, `year`.
- `types`: `change`, `last_reset`, `max`, `mean`, `min`, `state`, `sum`. Se manca, arrivano tutti.
- `units`: converte nella risposta, per classe di unità. **Non c'è una classe per l'irraggiamento**: l'unità va letta dai metadati e convertita da noi.

**Risposta:** un oggetto con una lista per ogni `statistic_id`. `start` e `end` sono **millisecondi** dall'epoca Unix (valori d'esempio):

```json
{
  "id": 21,
  "type": "result",
  "success": true,
  "result": {
    "sensor.fv_energia": [
      { "start": 1780308000000, "end": 1780311600000, "change": 2.41 }
    ],
    "sensor.fv_potenza": [
      { "start": 1780308000000, "end": 1780311600000, "mean": 2.4 }
    ]
  }
}
```

Fonti: [recorder/websocket_api.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/recorder/websocket_api.py), [recorder/statistics.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/recorder/statistics.py) e [data/recorder.ts](https://raw.githubusercontent.com/home-assistant/frontend/dev/src/data/recorder.ts)

**Quale valore usare:** `change` per l'energia (kWh nel periodo), `mean` per potenza, temperatura, irraggiamento e portata. È ciò che fa la dashboard Energia. Fonte: [data/energy.ts](https://raw.githubusercontent.com/home-assistant/frontend/dev/src/data/energy.ts)

**Altri comandi utili:**

| Comando | A cosa serve |
| --- | --- |
| `recorder/list_statistic_ids` (`statistic_type`: `sum` o `mean`) | Elenco delle statistiche disponibili |
| `recorder/get_statistics_metadata` | Unità e tipo: `statistics_unit_of_measurement`, `unit_class`, `has_sum`, `mean_type` |
| `recorder/statistic_during_period` | Un solo valore riassuntivo su un periodo |
| `get_config` | Posizione, fuso orario, valuta, versione |
| `energy/get_prefs` | Preferenze Energia (sotto) |
| `energy/info`, `energy/validate` | Sensori di costo, problemi di configurazione |
| `energy/solar_forecast` | Previsione solare (sezione 5) |

`has_mean` nei metadati era deprecato, con rimozione annunciata per la 2026.11: usare `mean_type` (0 nessuna, 1 aritmetica, 2 circolare). Fonte: [blog/2025-10-16-recorder-statistics-api-changes.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/blog/2025-10-16-recorder-statistics-api-changes.md)

`recorder/import_statistics` permette di importare dati storici, ma richiede un amministratore. Fonte: [recorder/websocket_api.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/recorder/websocket_api.py)

---

## 4. Preferenze della dashboard Energia

Si leggono con `energy/get_prefs`. Se non sono mai state configurate arriva l'errore `not_found`. La scrittura (`energy/save_prefs`) è riservata agli amministratori: **lo strumento non dovrebbe mai usarla**. Fonte: [energy/websocket_api.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/energy/websocket_api.py)

Le preferenze contengono **identificativi di statistiche**, non valori. Il percorso è: preferenze → identificativi → `statistics_during_period`.

### Formato nella versione stabile 2026.12.3

```json
{
  "energy_sources": [
    {
      "type": "solar",
      "stat_energy_from": "sensor.fv_energia",
      "stat_rate": "sensor.fv_potenza",
      "config_entry_solar_forecast": ["<id integrazione previsione>"]
    },
    {
      "type": "grid",
      "stat_energy_from": "sensor.rete_prelievo",
      "stat_energy_to": "sensor.rete_immissione",
      "stat_cost": null,
      "entity_energy_price": null,
      "number_energy_price": 0.25,
      "stat_compensation": null,
      "entity_energy_price_export": null,
      "number_energy_price_export": 0.1
    },
    {
      "type": "battery",
      "stat_energy_from": "sensor.batteria_scarica",
      "stat_energy_to": "sensor.batteria_carica",
      "stat_soc": "sensor.batteria_soc",
      "capacity": 10.0
    }
  ],
  "device_consumption": [
    {
      "stat_consumption": "sensor.pompa_calore_energia",
      "name": "Pompa di calore",
      "included_in_stat": "sensor.quadro_energia"
    }
  ],
  "device_consumption_water": [],
  "device_consumption_gas": []
}
```

I prezzi sono solo d'esempio. Esistono anche i tipi `home` (contatore dell'intera casa), `gas` e `water`. Fonte: [energy/data.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/energy/data.py)

Punti da non sbagliare:

- `from` e `to` sono visti dalla sorgente: nella batteria `stat_energy_from` è la **scarica** e `stat_energy_to` la **carica**.
- La rete ha ora un formato unico, con prelievo e immissione nella stessa voce. Il vecchio formato con `flow_from` e `flow_to` viene convertito da Home Assistant.
- Con più tariffe ci sono **più voci `grid`**: vanno sommate. Fonte: [energy/electricity-grid.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/energy/electricity-grid.markdown)
- La batteria può essere misurata anche per direzione: `stat_energy_from_grid`, `stat_energy_from_solar`, `stat_energy_to_home`, `stat_energy_to_grid`. In quel caso mancano i due totali.
- `included_in_stat` indica che un dispositivo è già compreso in un altro: ignorarlo porta a contare due volte.

### Formato in arrivo (ramo `dev`, 2027.1.0.dev0)

L'archivio passa alla versione 2:

- `sources` al posto di `energy_sources`, con la coppia `resource` e `type`:

| 2026.12 | `dev` |
| --- | --- |
| `solar` | `electricity` + `production` |
| `grid` | `electricity` + `meter` |
| `battery` | `electricity` + `storage` |
| `home` | `electricity` + `home` |

- `devices` (con `resource`) al posto di `device_consumption` e simili.
- `power_config` diventa `rate_config`.
- Nuove voci: `fixed_costs` e la risorsa `heat` (calore).

In `dev`, `get_prefs` restituisce ancora anche le chiavi vecchie. Il salvataggio con le chiavi vecchie sarà rimosso nella 2028.1. **Conseguenza:** l'adattatore deve leggere entrambi i formati e tradurli nel nostro contratto; il motore non deve mai vedere le preferenze grezze. Fonti: [energy/data.py](https://raw.githubusercontent.com/home-assistant/core/dev/homeassistant/components/energy/data.py), [energy/const.py](https://raw.githubusercontent.com/home-assistant/core/dev/homeassistant/components/energy/const.py) e [energy/websocket_api.py](https://raw.githubusercontent.com/home-assistant/core/dev/homeassistant/components/energy/websocket_api.py)

---

## 5. Convenzioni dei sensori

Valori ammessi secondo [sensor/const.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/sensor/const.py)

| Grandezza | `device_class` | `state_class` | Unità principali |
| --- | --- | --- | --- |
| Energia elettrica o termica | `energy` | `total` o `total_increasing` | Wh, kWh, MWh, MJ |
| Energia nella batteria | `energy_storage` | `measurement` | kWh |
| Potenza | `power` | `measurement` | W, kW |
| Irraggiamento | `irradiance` | `measurement` | W/m² |
| Temperatura | `temperature` | `measurement` | °C |
| Differenza di temperatura | `temperature_delta` | `measurement` | °C, K |
| Portata del fluido | `volume_flow_rate` | `measurement` | L/min, L/h, m³/h |
| Acqua consumata | `water` | `total` o `total_increasing` | L, m³ |
| Stato di carica | `battery` | `measurement` | % |
| Importi | `monetary` | `total` | codice valuta, EUR |

Note:

- `total_increasing` tratta un calo oltre il 10% come azzeramento del contatore. Per un contatore che non si azzera mai la documentazione indica `total` senza `last_reset`. Fonti: [entities/sensor.mdx](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/entities/sensor.mdx) e [configuration/long-term-statistics.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/configuration/long-term-statistics.markdown)
- Le previsioni **non** vanno marcate `measurement`. Fonte: [entities/sensor.mdx](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/entities/sensor.mdx)
- **Segni della potenza:** rete positiva in prelievo e negativa in immissione; batteria positiva in scarica e negativa in carica. Per l'energia si usano invece contatori separati, mai negativi. Fonte: [energy/faq.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/energy/faq.markdown)
- Se un apparecchio dà solo la potenza, si ricava l'energia con l'integrazione *Integral* (somma di Riemann), prefisso `k` e tempo in ore. Conta solo da quando viene creata. Fonti: [_integrations/integration.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_integrations/integration.markdown) e [energy/electricity-grid.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/energy/electricity-grid.markdown)

### Solare termico

La sorgente `solar` di Energia è **elettrica**. Inserirvi l'energia termica falserebbe il bilancio e l'autoconsumo *(deduzione dal codice)*. Nella 2026.12 non c'è una risorsa "calore"; `heat` compare solo in `dev`, come contatore. Per il termico servono quindi sensori scelti dall'utente:

- energia termica in kWh, da un contatore di calore, se c'è;
- altrimenti portata e temperature di mandata e ritorno.

Con acqua: `P_termica [kW] ≈ 0,0698 × portata [L/min] × ΔT [K]`. Con glicole il coefficiente cambia. Il prodotto delle medie orarie non è uguale alla media del prodotto: meglio calcolare la potenza termica istante per istante in Home Assistant e poi integrarla *(calcolo mio, non da fonte Home Assistant)*.

---

## 6. Componenti solari già disponibili

| Componente | Dove | Dati richiesti | Azimut |
| --- | --- | --- | --- |
| **Forecast.Solar** | Core | posizione, inclinazione 0–90°, azimut, potenza di picco **in Wp**; facoltativi smorzamento mattina/sera e taglia inverter | 0–360°, 0 = Nord, 180 = Sud |
| **Victron Remote Monitoring** | Core | account Victron | non richiesto dal comando di previsione |
| **Open-Meteo Solar Forecast** | Comunità | come sopra, più campi multipli, inseguitori e profilo dell'orizzonte | 0–360°, 0 = Nord, 180 = Sud |
| **Solcast** | Comunità | siti definiti nell'account Solcast | gradi **da Nord**, Est negativo, Ovest positivo |

Fonti: [_integrations/forecast_solar.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_integrations/forecast_solar.markdown), [victron_remote_monitoring/energy.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/victron_remote_monitoring/energy.py), [ha-open-meteo-solar-forecast/README](https://raw.githubusercontent.com/rany2/ha-open-meteo-solar-forecast/master/README.md) e [ha-solcast-solar/README](https://raw.githubusercontent.com/BJReplay/ha-solcast-solar/main/README.md)

- Forecast.Solar gratuito: una sola falda. Per più falde (fino a quattro) serve un account a pagamento, da Personal Plus in su. Usa dati PVGIS. Fonte: [_integrations/forecast_solar.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_integrations/forecast_solar.markdown)
- L'integrazione `open_meteo` del Core è solo meteo, da non confondere con quella della comunità.

### La trappola dell'azimut

| Orientamento | Interfaccia Home Assistant | API Forecast.Solar | Solcast |
| --- | --- | --- | --- |
| Nord | 0 | −180 | 0 |
| Est | 90 | −90 | −90 |
| Sud | 180 | 0 | 180 |
| Ovest | 270 | 90 | 90 |

Home Assistant converte così: `azimut_api = azimut % 360 − 180`. L'inverso è `(azimut_api + 180) % 360`. Fonti: [forecast_solar/coordinator.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/forecast_solar/coordinator.py) e [forecast_solar/models.py](https://raw.githubusercontent.com/home-assistant-libs/forecast_solar/master/src/forecast_solar/models.py)

Anche PVGIS usa 0 = Sud, Est negativo, Ovest positivo *(da conoscenza generale, non riverificato qui)*.

### Previsione tramite Home Assistant

`energy/solar_forecast` restituisce una voce per ogni previsione collegata alla dashboard Energia:

```json
{ "<id integrazione>": { "wh_hours": { "2026-06-01T12:00:00+02:00": 2350 } } }
```

I valori sono in **Wh** e la chiave è l'**inizio** del periodo. L'API originale di Forecast.Solar indica invece la fine; Home Assistant la converte. I periodi possono non essere ore intere: sommarli per ora. Fonti: [energy/websocket_api.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/energy/websocket_api.py) e [forecast_solar/coordinator.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/forecast_solar/coordinator.py)

### Un calcolo da riusare

Il frontend divide già i flussi in modo coerente, periodo per periodo:

```text
consumo = prelievo + solare + scarica − immissione − carica
```

Poi assegna i flussi con un ordine fisso (solare verso batteria, solare verso rete, batteria verso rete, rete verso batteria, poi i consumi). Conviene seguire lo stesso ordine, così i numeri coincidono con quelli che l'utente vede in Energia. Senza sensori per direzione è una **stima**, e cambia con la durata del periodo: con dati giornalieri la ricarica notturna da rete può sembrare solare. Lavorare quindi su dati orari o più fini. Fonti: [data/energy.ts](https://raw.githubusercontent.com/home-assistant/frontend/dev/src/data/energy.ts) e [energy/faq.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/energy/faq.markdown)

---

## 7. Contratto dati

Da usare dal primo giorno, anche con l'inserimento manuale. Nomi e scelte sono una *proposta*, allineata alle fonti sopra. Le conversioni si fanno solo negli adattatori.

### Impianto

| Campo | Unità | Note |
| --- | --- | --- |
| `latitude`, `longitude` | gradi decimali | |
| `time_zone` | nome IANA | `Europe/Rome` |
| `currency` | ISO 4217 | `EUR` |
| `pv_planes[].tilt_deg` | 0–90 | 0 = orizzontale |
| `pv_planes[].azimuth_deg` | 0–360 | **0 = Nord, 90 = Est, 180 = Sud, 270 = Ovest** |
| `pv_planes[].peak_power_kwp` | kWp | Home Assistant usa Wp: dividere per 1000 |
| `inverter_ac_kw` | kW | |
| `battery_usable_kwh` | kWh | capacità utile, non nominale |
| `battery_max_charge_kw`, `battery_max_discharge_kw` | kW | |
| `battery_roundtrip_efficiency` | 0–1 | |
| `thermal_collectors[].area_m2`, `tilt_deg`, `azimuth_deg` | m², gradi | stessa convenzione di azimut |
| `tank_volume_l` | L | |

Nell'interfaccia si può mostrare "Sud = 0", come nel corso, purché si salvi sempre l'angolo da Nord.

### Serie temporali

```json
{
  "metric": "pv_energy",
  "unit": "kWh",
  "aggregation": "change",
  "period": "hour",
  "source": "manual",
  "points": [{ "start": 1780308000000, "end": 1780311600000, "value": 2.41 }]
}
```

- `start` e `end`: millisecondi UTC, come nel WebSocket. `start` incluso, `end` escluso.
- `value: null` significa **dato mancante**, mai zero.
- Un giorno può avere 23 o 25 ore: raggruppare con `time_zone`, non a blocchi di 24.
- `source`: `manual`, `csv`, `home_assistant`, `forecast` o `model`. Serve a non confondere misura e stima.

| `metric` | Unità | `aggregation` | Significato |
| --- | --- | --- | --- |
| `pv_energy` | kWh | `change` | produzione, ≥ 0 |
| `grid_import_energy` | kWh | `change` | prelievo, ≥ 0 |
| `grid_export_energy` | kWh | `change` | immissione, ≥ 0 |
| `battery_charge_energy` | kWh | `change` | ≥ 0 |
| `battery_discharge_energy` | kWh | `change` | ≥ 0 |
| `home_energy` | kWh | `change` | misurato, oppure calcolato con il bilancio |
| `device_energy` | kWh | `change` | con `device_id` e `included_in` |
| `pv_power`, `load_power` | kW | `mean` | ≥ 0 |
| `grid_power` | kW | `mean` | + prelievo, − immissione |
| `battery_power` | kW | `mean` | + scarica, − carica |
| `battery_soc` | % | `mean` | 0–100 |
| `irradiance_poa`, `irradiance_ghi` | W/m² | `mean` | sul piano dei moduli / orizzontale: **mai mescolarle** |
| `ambient_temp`, `cell_temp` | °C | `mean` | |
| `collector_flow_temp`, `collector_return_temp`, `tank_temp` | °C | `mean` | |
| `collector_flow_rate` | L/min | `mean` | Home Assistant può dare L/h o m³/h |
| `thermal_energy` | kWh | `change` | separata dall'elettrico |
| `hot_water_volume` | L | `change` | |
| `price_import`, `price_export` | EUR/kWh | `mean` | |

L'insolazione (kWh/m²) non ha una classe in Home Assistant: si ricava da irraggiamento medio × ore ÷ 1000.

### Interfaccia minima della sorgente dati

```ts
interface DataSource {
  getPlant(): Promise<Plant>;
  listAvailable(): Promise<Metric[]>;
  getSeries(q: { metrics: Metric[]; start: Date; end: Date; period: Period }): Promise<Series[]>;
}
```

Quella per Home Assistant dovrà ricevere solo una funzione `callWS`. Si potrà così provare con risposte finte, senza un'istanza.

---

## 8. Sicurezza

**Regola principale: nessun token nella versione autonoma.** Finché lo strumento non si collega, il problema non esiste. Con il pannello continua a non esistere, perché usa la sessione già aperta.

Se un giorno servirà il collegamento da una pagina esterna:

- **Usare OAuth con PKCE, non un token a lunga durata.** Quelli a lunga durata valgono 10 anni. Fonti: [internals/auth-api.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/internals/auth-api.md) e [home-assistant-js-websocket/README](https://raw.githubusercontent.com/home-assistant/home-assistant-js-websocket/master/README.md)
- Mai mettere token nel codice, negli URL, in `www`, in un repository o nei file esportati.
- Usare un utente **non amministratore**. Il gruppo "Read only" esiste nel codice dei permessi, ma i controlli valgono solo dove il comando li verifica: non va considerato una barriera completa. Fonte: [internals/permissions.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/internals/permissions.md)
- All'uscita, revocare con `POST /auth/revoke`. Fonte: [internals/auth-api.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/core/internals/auth-api.md)

**CORS.** Le origini consentite si impostano in *Impostazioni > Sistema > Rete > Server HTTP*, con lo schema (`https://esempio.it`). Servono per chiamare la REST da un'altra origine. `/auth/token` e `/auth/revoke` lo consentono già. Il codice del WebSocket non contiene un controllo sull'origine, quindi non dovrebbe servire configurazione *(lettura del codice, non provato)*. Aggiungere solo l'origine precisa. Fonti: [_integrations/http.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_integrations/http.markdown), [http/cors.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/http/cors.py), [auth/__init__.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/auth/__init__.py) e [websocket_api/http.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/websocket_api/http.py)

**HTTPS e HTTP.** Una pagina HTTPS non può collegarsi a un Home Assistant in HTTP: il browser blocca la richiesta. È il limite pratico maggiore per una pagina pubblicata online che voglia parlare con l'istanza di casa, ed è un altro motivo per scegliere il pannello. Fonte: [home-assistant-js-websocket/README](https://raw.githubusercontent.com/home-assistant/home-assistant-js-websocket/master/README.md) (`ERR_INVALID_HTTPS_TO_HTTP`)

**Incorporare Home Assistant in un'altra pagina** è bloccato di norma da `X-Frame-Options: SAMEORIGIN`. Non disattivarlo. Fonte: [http/headers.py](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/http/headers.py)

**Non esporre l'istanza.** Lo strumento non deve mai chiedere di aprire porte sul router. Per l'accesso da fuori la documentazione indica Home Assistant Link o una VPN. Consigliati anche autenticazione a più fattori e blocco degli IP dopo accessi falliti. Fonti: [configuration/securing.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/configuration/securing.markdown) e [configuration/remote.markdown](https://raw.githubusercontent.com/home-assistant/home-assistant.io/current/source/_docs/configuration/remote.markdown)

**Script esterni.** Un pannello ha accesso completo a Home Assistant con i permessi dell'utente: tenere poche dipendenze, incluse nel file e con versione fissata. Fonte: [custom-ui/panel.md](https://raw.githubusercontent.com/home-assistant/contributors.home-assistant.io/main/src/content/docs/frontend/custom-ui/panel.md)

**Privacy.** Le serie orarie dei consumi rivelano quando la casa è vuota. Elaborarle sul dispositivo e avvisare prima di esportarle *(raccomandazione)*.

---

## 9. Percorso proposto

1. **Ora:** motore puro, custom element, `index.html`, sorgente manuale, contratto della sezione 7, prove sul motore.
2. **Poi, senza dati:** pagina aperta in Home Assistant come dashboard "Pagina web".
3. **Fatto, prima lettura:** consumi orari dalle statistiche della dashboard Energia, con `callWS`.
4. **Fatto, uso stabile:** integrazione `guida_solare`, che registra il pannello e crea i sensori del sole disponibile. Vedi [chronos.md](chronos.md).
5. **Solo se serve:** app con ingress, per esempio per ottimizzazioni pesanti.

---

## 10. Cosa non è confermato

- Pannello, statistiche orarie e programmi di Chronos sono provati su Home Assistant 2026.10.4 con dati finti (28 dicembre 2026), non in una casa reale. Il resto viene dal codice. Gli esempi JSON hanno valori inventati.
- Il nuovo formato delle preferenze Energia è solo in `dev`. Il numero di versione indica la 2027.1, ma non c'è ancora un tag pubblicato: potrebbe cambiare o slittare.
- Collegamento WebSocket da un'altra origine senza configurare CORS: dedotto dal codice.
- Se le API di PVGIS, Forecast.Solar o Open-Meteo siano richiamabili direttamente da un browser: non verificato. Se non lo sono, serve inserimento manuale, un file o il passaggio da Home Assistant.
- Eventuali richieste di permesso dei browser per l'accesso alla rete locale: non verificate.
- Comportamento del pannello nell'app ufficiale per telefono (esportazione di file, stampa): non verificato.
- I siti `contributors.home-assistant.io`, `home-assistant.io` e `forecast.solar` non sono stati consultati direttamente. Per i primi due ho letto i sorgenti su GitHub.

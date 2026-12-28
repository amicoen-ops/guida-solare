# Metodi di calcolo per i calcolatori: fotovoltaico e solare termico

Ricerca chiusa il 28/12/2026. Serve a costruire calcolatori da browser per progettare impianti nuovi e ottimizzare impianti esistenti. Non contiene codice pronto, ma formule, limiti, fonti e casi di prova.

## 0. Come leggere questo documento

**Etichette dei risultati attesi**

| Etichetta | Significato |
|---|---|
| **[PUB]** | Valore pubblicato da terzi (risposta PVGIS registrata, articolo) |
| **[LIB]** | Ottenuto eseguendo una libreria aperta (pvlib 0.16.2, oemof.thermal 0.0.8, fluids 1.3.1, CoolProp 8.2.0, numpy-financial 1.1.0, rdtools 3.2.1, pvanalytics 0.2.2) |
| **[MANO]** | Calcolo mio dalla formula: verifica l'aritmetica, non il modello |
| **[SIM]** | Simulazione mia su 8760 ore: plausibilità, non riferimento esterno |

**Etichette dei dati**: *tipico (fonte)* = valore usuale con fonte; *da verificare* = non ho potuto confermarlo su una fonte aperta; *esempio* = dato inventato solo per il caso di prova.

**Limiti di accesso.** I siti JRC/PVGIS, produttori, università ed enti erano bloccati in lettura diretta. Ciò che li riguarda viene dai testi restituiti dal motore di ricerca (indicato con "via ricerca") o da copie su GitHub. Le norme IEC, UNI, CEI sono a pagamento: sono citate, non riprodotte. Prezzi, detrazioni e tariffe sono parametri di ingresso: per i valori vigenti vale la parte normativa del progetto.

**Convenzioni consigliate per tutto il progetto**: energia kWh, potenza kW, irraggiamento W/m², irradiazione kWh/m², temperature °C, perdite come frazione positiva, ora solare o UTC sempre dichiarata. Azimut interno: 0 = nord, 90 = est, 180 = sud (come pvlib), con conversione solo al confine verso PVGIS.

---

## 1. Producibilità fotovoltaica

### 1.1 PVGIS: versione, parametri, accesso

| Punto | Stato | Fonte |
|---|---|---|
| Versione in produzione | **5.3** (dal 25/09/2024), base `https://re.jrc.ec.europa.eu/api/v5_3/` | [JRC PVGIS 5.3](https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/pvgis-releases/pvgis-53_en), via ricerca |
| Versione successiva | **PVGIS 6 in beta da giugno 2026**, versione piena attesa nel 2027 | [JRC Using PVGIS 6](https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-6_en), via ricerca |
| Dati | SARAH-3 ed ERA5, 2005-2023 | come sopra; confermato dalle risposte registrate citate in 1.7 |
| Strumenti | `PVcalc`, `SHScalc`, `MRcalc`, `DRcalc`, `seriescalc`, `tmy`, `printhorizon` | [JRC API](https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/getting-started-pvgis/api-non-interactive-service_en), via ricerca |
| Limiti | solo GET (altrimenti 405); 30 chiamate/s per IP (429); 529 se sovraccarico | come sopra |
| **Chiamata dal browser** | **NO.** La pagina JRC dichiara che l'accesso via AJAX non è consentito e che le richieste di modificare la politica CORS saranno respinte | come sopra |
| Riuso | gratuito citando la fonte | [JRC condizioni d'uso](https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/general-information/usage-conditions-data-protection_en), via ricerca |

**Parametri principali di `PVcalc`**: `lat`, `lon`, `peakpower` (kW), `loss` (%), `angle` (inclinazione), `aspect` (azimut), `mountingplace` (`free` / `building`), `pvtechchoice` (predefinito `crystSi`), `raddatabase` (es. `PVGIS-SARAH3`), `usehorizon` (0/1), `userhorizon` (altezze in gradi, passo uniforme, in senso orario da nord), `optimalinclination`, `optimalangles`, `outputformat=json`. Fonte: [pvlib, iotools/pvgis.py](https://github.com/pvlib/pvlib-python/blob/v0.16.2/pvlib/iotools/pvgis.py) e pagina API JRC.

**Azimut.** PVGIS: **0 = sud, -90 = est, +90 = ovest**. pvlib: 180 = sud. Quindi `aspect = azimut_bussola - 180`. È l'errore più facile da commettere.

**Tre strade per una pagina statica**, senza aggirare il divieto:
1. La pagina compone l'URL PVGIS, l'utente lo apre in una scheda, salva il JSON e lo carica nella pagina. Funziona subito.
2. Un componente lato server chiama PVGIS (documentazione JRC: uso previsto da Python, NodeJS ecc.). Un'integrazione Home Assistant è in Python, quindi rientra in questo caso.
3. Valori precalcolati per provincia, incorporati nella pagina con citazione e data.

Alternativa chiamabile dal browser: **Open-Meteo** dichiara "CORS supported" e nessuna chiave, ma l'API gratuita è **per uso non commerciale** ([README](https://github.com/open-meteo/open-meteo/blob/main/README.md)). Per un installatore l'uso professionale va chiarito prima.

### 1.2 Irradiazione sul piano inclinato

```
G_poa = G_b,poa + G_d,poa + G_r,poa
G_b,poa = DNI · cos(AOI)
cos(AOI) = cos θz · cos β + sin θz · sin β · cos(γs − γ)
G_d,poa (isotropo) = DHI · (1 + cos β)/2
G_r,poa = GHI · ρ · (1 − cos β)/2
```

β inclinazione, γ azimut del piano, θz zenit e γs azimut solare, ρ albedo (0,2 *tipico*, valore usato anche negli esempi pvlib).

**Limiti.** Il modello isotropo tende a sottostimare i piani a sud col cielo sereno; Hay-Davies aggiunge la quota circumsolare. A passo orario l'istante dei dati conta: il TMY PVGIS del caso 1.7 dichiara uno scarto di 0,1761 h rispetto all'ora piena, da applicare alla posizione solare.
Fonte: [pvlib irradiance.py](https://github.com/pvlib/pvlib-python/blob/v0.16.2/pvlib/irradiance.py).

**Prova 1.2 [LIB pvlib]**: β=30°, γ=180°, θz=50°, γs=210°, DNI=600, GHI=500, DHI=180, ρ=0,2

| Grandezza | Atteso |
|---|---|
| AOI | 27,330° |
| Diretta | 533,03 W/m² |
| Diffusa isotropa | 167,94 W/m² |
| Riflessa | 6,70 W/m² |
| Totale | **707,67 W/m²** |

### 1.3 Temperatura di cella

| Modello | Formula | Quando |
|---|---|---|
| NOCT semplice | `Tc = Ta + G·(NOCT − 20)/800` | solo scheda tecnica, senza vento |
| Faiman | `Tc = Ta + G/(U0 + U1·v)` | orario, con vento |

pvlib usa come predefiniti U0=25,0 e U1=6,84 (7 moduli su struttura aperta). Per PVGIS a struttura libera due progetti indipendenti riportano **U0=26,9 e U1=6,2** ([esempio](https://github.com/domenicodigangi/kilowattchiaro/blob/HEAD/src/kilowattchiaro_engine/pv_production.py)); la pagina JRC non era leggibile, ma la prova 1.7 è coerente con questi valori. I coefficienti PVGIS per montaggio integrato sono *da verificare*.
Fonte: [pvlib temperature.py](https://github.com/pvlib/pvlib-python/blob/v0.16.2/pvlib/temperature.py).

**Prova 1.3 [LIB pvlib]**: G=800, Ta=20, v=1 → Faiman predefinito **45,13 °C**; Faiman 26,9/6,2 **44,17 °C**. NOCT=45 °C → 45,0 °C; con G=1000 e Ta=35 → 66,25 °C [MANO].

### 1.4 Potenza in corrente continua

**Lineare (PVWatts)**: `Pdc = Pstc · G/1000 · [1 + γ·(Tc − 25)]`, γ negativo in 1/°C, da scheda tecnica.

**Huld (usato da PVGIS)**, con G'=G/1000, T'=Tc−25, ln naturale:
```
Pdc = Pstc · G' · (1 + k1·ln G' + k2·ln²G' + k3·T' + k4·T'·ln G' + k5·T'·ln²G' + k6·T'²)
```

| Silicio cristallino | k1 | k2 | k3 | k4 | k5 | k6 |
|---|---|---|---|---|---|---|
| PVGIS 5 | -0,017237 | -0,040465 | -0,004702 | 0,000149 | 0,000170 | 0,000005 |
| PVGIS 6 (Chatzipanagi 2025) | -0,006756 | -0,016444 | -0,003015 | -0,000045 | -0,000043 | 0 |

**Limiti.** Sotto circa 20 W/m² Huld può dare valori negativi: tagliare a zero. I coefficienti PVGIS 5 descrivono moduli più vecchi: per moduli recenti PVGIS 5.3 tende a essere prudente (nel caso 2 della tabella 1.4 la differenza a 200 W/m² è circa 5%).
Fonte: [pvlib pvarray.py](https://github.com/pvlib/pvlib-python/blob/v0.16.2/pvlib/pvarray.py), da Huld 2011 e Chatzipanagi 2025.

**Prova 1.4 [LIB pvlib]**, Pstc=5000 W

| Caso | Lineare γ=-0,35%/°C | Huld PVGIS 5 | Huld PVGIS 6 |
|---|---|---|---|
| 1: G=800, Tc=50 | 3650,0 W | 3547,1 W | 3702,0 W |
| 2: G=200, Tc=25 | 1000,0 W [MANO] | 922,9 W | 968,3 W |

### 1.5 Perdite e inverter

Le perdite **si moltiplicano, non si sommano**: `L = 1 − Π(1 − Li)`.

Valori predefiniti PVWatts (*tipici*, [pvlib pvsystem.py](https://github.com/pvlib/pvlib-python/blob/v0.16.2/pvlib/pvsystem.py), da Dobos 2014): sporco 2, ombre 3, neve 0, mismatch 2, cavi 2, connessioni 0,5, LID 1,5, targa 1, età 0, disponibilità 3 (%). Non includono inverter, temperatura e angolo.

Il parametro `loss` di PVGIS raccoglie le perdite di sistema; 14 è il valore usato negli esempi JRC, ma non ho trovato la sua scomposizione ufficiale. **Non sommare due volte** l'inverter o le ombre se sono già dentro `loss`.

Inverter PVWatts, con ζ=Pdc/Pdc0:
```
η = (ηnom/0,9637)·(−0,0162·ζ − 0,0059/ζ + 0,9858);  Pac = min(η·Pdc, Pac0)
```
Fonte: [pvlib inverter.py](https://github.com/pvlib/pvlib-python/blob/v0.16.2/pvlib/inverter.py).

**Prova 1.5a [LIB pvlib]**: valori predefiniti → **14,076%** (la somma darebbe 15,0). Con sporco 3, ombre 2, mismatch 1,5, cavi 1,5, connessioni 0,5, LID 1, disponibilità 1, resto 0 → **10,058%**.
**Prova 1.5b [LIB pvlib]**: Pdc0=6250 W, ηnom=0,96. Pdc=625 → 576,0 W; 3125 → 3006,8 W; 6250 → 6000 W; 7000 → 6000 W (limitato).
**Prova 1.5c [PUB PVGIS]**: AOI -4,00%, spettro +0,93%, temperatura e basso irraggiamento -8,53%, sistema 14% → totale **-23,78%** (0,96 · 1,0093 · 0,9147 · 0,86 = 0,7622).

### 1.6 Indici di resa

```
Yf = E_ac/Pstc [kWh/kWp]     Yr = H_poa/1 [h]     PR = Yf/Yr
```
Concetti della IEC 61724-1 (norma a pagamento, qui solo citata). Il PR grezzo cala d'estate anche in un impianto sano: vedi 4.2.

### 1.7 Catena completa contro PVGIS

**Prova 1.7a [PUB PVGIS 5.3]**: lat 45, lon 8 (Piemonte), 1 kWp, `angle=0`, `loss=14`, `crystSi`, `free`, SARAH3 2005-2023. Fonte: [risposta registrata](https://github.com/jouniverse/pvgis-cli-py/blob/HEAD/response-examples/grid-connected-and-tracking-pv-systems.json).

| | Gen | Feb | Mar | Apr | Mag | Giu | Lug | Ago | Set | Ott | Nov | Dic | Anno |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| E kWh | 39,09 | 54,58 | 94,00 | 115,90 | 139,72 | 150,62 | 160,03 | 137,60 | 100,64 | 64,94 | 36,87 | 31,48 | **1125,46** |
| H kWh/m² | 50,28 | 68,44 | 117,66 | 148,10 | 182,77 | 202,03 | 216,84 | 185,18 | 132,22 | 83,22 | 48,16 | 41,62 | **1476,53** |

PR = 0,762. Variabilità annua (SD) 35,78 kWh, circa 3%.

**Verifica incrociata [SIM contro PUB]**: ho applicato Faiman 26,9/6,2, riflessione Martin-Ruiz e Huld PVGIS 5 al TMY dello stesso punto ([file nei test pvlib](https://github.com/pvlib/pvlib-python/blob/v0.16.2/tests/data/tmy_45.000_8.000_2005_2023.csv)).

| | Mia catena | PVGIS |
|---|---|---|
| E/H | 0,7558 (0,763 aggiungendo lo spettro di PVGIS) | 0,7622 |
| Perdita angolare | -4,41% | -4,00% |
| Temperatura e basso irraggiamento | -8,06% | -8,53% |

L'energia assoluta differisce del 3,6% (1085 contro 1125) soprattutto perché il TMY ha un'irradiazione diversa dalla media pluriennale. **Regola: per il totale annuo usare PVcalc, per la forma oraria il TMY, riscalando ogni mese sul valore PVcalc.**

**Prova 1.7b [PUB PVGIS 5.3]**: Pisa (43,72 N, 10,40 E), 1 kWp, 30°, loss 14%. Totali annui, somma dei 12 mesi registrati in [questo file](https://github.com/domenicodigangi/kilowattchiaro/blob/HEAD/tests/fixtures/pvgis/pisa_pvcalc_1kwp_30deg.json).

| kWh/kWp | Sud | Est | Ovest | Nord |
|---|---|---|---|---|
| `free` | **1400,1** | 1112,9 | 1133,2 | 777,9 |
| `building` | 1343,5 | 1074,0 | 1093,8 | 759,4 |

A sud il montaggio integrato costa circa 4%. Est e ovest rendono circa l'80% del sud: con autoconsumo serale o mattutino può comunque convenire (3.6).

### 1.8 Ombre: semplificazioni ammesse

1. **Orizzonte lontano**: `userhorizon` di PVGIS. Annulla la diretta quando il sole è sotto il profilo.
2. **File parallele**, passo per non avere ombra a mezzogiorno del 21/12: `h = 90 − lat − 23,45`; `d = B·sin β/tan h`; passo = `B·cos β + d`.
3. **Diffusa coperta dalla fila davanti**: angolo medio di Passias ([pvlib shading.py](https://github.com/pvlib/pvlib-python/blob/v0.16.2/pvlib/shading.py)).
4. **Ostacolo vicino** (camino, abbaino): la perdita elettrica supera la quota d'area ombreggiata, per effetto di diodi e stringhe. Una stima affidabile richiede la curva I-V. Nel calcolatore va mostrato un intervallo: minimo = quota d'area, massimo = intera stringa. Con il tetto disegnato la guida usa la geometria vera, un terzo di modulo per diodo: vedi `guida-solare/PROGETTO.md`.

**Prova 1.8 [MANO]**: lat 45°, B=1,72 m, β=30° → h=21,55°, d=2,178 m, passo 3,667 m, GCR=0,469.
**[LIB]**: β=30°, GCR=0,5 → angolo medio 10,003°, perdita di diffusa 0,760%.

---

## 2. Stringhe, correnti e cavi

### 2.1 Tensioni

```
Voc(Tmin)  = Voc,stc + βVoc·(Tmin − 25)          βVoc in V/°C, negativo
Vmp(Tmax)  = Vmp,stc·[1 + βVmp·(Tmax − 25)]      se βVmp manca usare γPmp (prudente)
Nmax,sicurezza = floor( Vdc,max / Voc(Tmin) )
Nmax,mppt      = floor( Vmppt,max / Vmp(Tmin) )
Nmin           = ceil ( Vmppt,min / Vmp(Tmax) )
```

- `Vdc,max` è il **minore** tra limite inverter e tensione di sistema del modulo. È un limite di sicurezza, non superabile.
- Uscire dalla finestra MPPT non è pericoloso: riduce la resa.
- `Tmin`: minima storica dell'aria nel sito, assunta uguale alla cella. **Non usare la minima del TMY**: a 45N 8E il TMY si ferma a -2,3 °C perché è composto da mesi tipici.
- In Italia si usano spesso -10 °C e +70 °C di cella (*tipico, da verificare* nella CEI 82-25: non ho trovato una fonte aperta).
- Aggiungere tensione minima di avvio e tolleranza di Voc.

**Prova 2.1**: modulo dell'esempio pvlib `batzelis` (Voc 50,26 V; Isc 15,98 A; Vmp 42,57 V; Imp 15,27 A; βVoc -0,120624 V/°C), γ=-0,34%/°C (*esempio*). Inverter *esempio*: 600 V, MPPT 160-480 V.

| Grandezza | Atteso | Origine |
|---|---|---|
| Voc(-10) | **54,482 V** | [MANO] = [LIB] |
| Vmp(-10) | 47,12 V | [LIB]; col metodo βVoc assoluto 46,79 V |
| Vmp(70) | 36,06 V con γ; 37,14 V con βVoc assoluto; **36,72 V** | i primi due [MANO], l'ultimo [LIB] |
| Nmax sicurezza | 600/54,482 = 11,01 → **11** | [MANO] |
| Nmax MPPT | 480/46,79 = 10,26 → **10** | [MANO] |
| Nmin | 160/36,06 = 4,44 → **5** | [MANO] |

Il caso è istruttivo: 11 moduli rispettano il limite per lo 0,1%, margine da segnalare in rosso.

### 2.2 Correnti

- MPPT: `Np · Imp ≤ Idc,max`. Se superata, l'inverter limita: perdita, non guasto.
- Cortocircuito: `Np · Isc · k ≤ Isc,max` dell'inverter.
- Dimensionamento cavi e protezioni: fattore 1,25 su Isc *tipico, da verificare* in CEI 64-8 sez. 712 e IEC 62548. Prova [MANO]: 1,25·15,98 = 19,98 A.
- Moduli bifacciali: aumentare Isc del guadagno posteriore dichiarato.
- Con tre o più stringhe in parallelo verificare la corrente inversa contro il fusibile massimo del modulo.

### 2.3 Caduta di tensione e perdita nei cavi

```
R(T) = R20·[1 + 0,00393·(T − 20)]           Ω/km, rame
DC:        ΔV = 2·L·I·R/1000                 P = 2·L·I²·R/1000
AC mono:   ΔV = 2·L·I·(R cosφ + X sinφ)/1000
AC tri:    ΔV = √3·L·I·(R cosφ + X sinφ)/1000
```
L è la lunghezza di sola andata. X trascurabile sotto circa 16 mm² (regola pratica). Limite: la caduta è una scelta energetica (1-2% *tipico*); la portata termica è una verifica separata, con coefficienti di posa da CEI-UNEL.

Resistenze massime a 20 °C, cavo solare H1Z2Z2-K: 4 mm² **5,09**; 6 mm² **3,39**; 10 mm² **1,95** Ω/km ([scheda Eland](https://midsummerwholesale.co.uk/pdfs/eland-pv-cable-datasheet.pdf), [scheda Besled](https://besled.nl/media/wysiwyg/infortis/ultimo/pdf/downloads/solar-kabel-productsheet.pdf), via ricerca). FG16OR16: 4 mm² 4,95 confermato; 6 mm² 3,30 e 10 mm² 1,91 *da verificare*.

**Prova 2.3 [MANO]**: DC, L=30 m, I=15,27 A, V=425,7 V, conduttore a 90 °C

| Sezione | ΔV | ΔV% | Perdita |
|---|---|---|---|
| 4 mm² | 5,946 V | 1,397% | 90,8 W |
| 6 mm² | 3,960 V | 0,930% | 60,5 W |
| 10 mm² | 2,278 V | 0,535% | 34,8 W |

AC mono 6 kW, 230 V, 20 m, 6 mm² (3,30 Ω/km, 70 °C, cosφ=1): I=26,09 A, ΔV=4,12 V, 1,79%. AC tri 20 kW, 400 V, 40 m, 10 mm² (1,91): I=28,87 A, ΔV=4,57 V, 1,14%.

**Perdita annua**: non è la percentuale a piena potenza. Dal profilo 45N 8E, 30° sud, risulta circa 0,59 volte [SIM]: 1% a potenza STC vale circa 0,6% dell'energia.

---

## 3. Autoconsumo e accumulo

### 3.1 Definizioni

```
Ed = Σ min(PV, carico)                              autoconsumo diretto
Autoconsumo      SCR = (Ed + Ecarica)/E_pv          energia non immessa
Autosufficienza  SSR = (Ed + Escarica)/E_carico     carico non prelevato
Valore annuo     = Δprelievo·p_acquisto − Δimmissione·p_vendita
```
Alcuni usano `Ed + Escarica` anche per SCR. La differenza sono le perdite della batteria: **scrivere nel calcolatore quale definizione si usa**.

### 3.2 Simulazione oraria della batteria

Cu = Cnom·DoD capacità utile, ηc = ηd = √η_andata/ritorno, Pmax limite di potenza, dt in ore. Per ogni passo:
```
d  = min(PV, L);  sur = PV − d;  def = L − d
c  = min(sur, Pmax·dt, (Cu − S)/ηc)     S += c·ηc     immissione = sur − c
q  = min(def, Pmax·dt, S·ηd)            S −= q/ηd     prelievo   = def − q
```
Ripetere l'anno finché S finale = S iniziale (altrimenti si regala o si perde energia).
Controlli obbligatori: `PV = d + c + immissione`; `L = d + q + prelievo`; `Σc·ηc − Σq/ηd = ΔS`.

**Valori di ingresso** (*tipici* secondo un motore italiano che cita le convenzioni HTW Berlin: [hourly_match.py](https://github.com/domenicodigangi/kilowattchiaro/blob/HEAD/src/kilowattchiaro_engine/hourly_match.py)): DoD 90%, andata e ritorno 90%, C/2, consumo a vuoto circa 20 W (175 kWh/anno). Il consumo a vuoto non è nelle formule sopra e va aggiunto: su batterie piccole pesa molto. Quel codice è leggibile ma non riutilizzabile in prodotti commerciali (licenza *source-available*).

**Prova 3.2 [MANO, minimo confermato con programmazione lineare]**: Cnom=5, DoD=0,9, η=0,9, Pmax=2 kW, S0=0

| Ora | PV | Carico | Diretto | Carica | Scarica | Immiss. | Prelievo | S fine |
|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0,5 | 0 | 0 | 0 | 0 | 0,5 | 0 |
| 2 | 1 | 0,5 | 0,5 | 0,5 | 0 | 0 | 0 | 0,4743 |
| 3 | 3 | 1 | 1 | 2 | 0 | 0 | 0 | 2,3717 |
| 4 | 4 | 1 | 1 | 2 | 0 | 1 | 0 | 4,2691 |
| 5 | 1 | 2 | 1 | 0 | 1 | 0 | 0 | 3,2150 |
| 6 | 0 | 3 | 0 | 0 | 2 | 0 | 1 | 1,1068 |

Totali: PV 9, carico 8, immissione 1, prelievo **1,5**; SCR 0,8889; SSR 0,8125. L'ottimo del problema lineare è lo stesso prelievo di 1,5 kWh.

### 3.3 Confronto con dati pubblicati

**[PUB]** Con 1 kWp per MWh di consumo: circa 30% di autoconsumo e di autosufficienza senza batteria; con 1 kWh utile per MWh: **59%** e **56%** ([Weniger 2014, HTW Berlin](https://solar.htw-berlin.de/wp-content/uploads/WENIGER-2014-Economics-of-Residential-PV-Battery-Systems-in-the-Self-Consumption-Age.pdf); 30/28% → 59/56% ripresi da [Nyholm 2016](https://research.chalmers.se/publication/248147/file/248147_Fulltext.pdf); via ricerca). Clima tedesco.

**[SIM]** Stessi rapporti, sole di 45N 8E (1310 kWh/kWp) e profilo tedesco medio H25: 29,8% e 39,1% senza batteria; 54,0% e 67,6% con batteria. L'autosufficienza esce più alta per due ragioni: più sole, e **un profilo medio di molte famiglie è troppo liscio** per rappresentarne una.

**Italia [PUB]**: nel residenziale 2025 autoconsumo/produzione circa 44%, con e senza accumuli insieme ([sintesi del rapporto GSE](https://www.infobuildenergia.it/fotovoltaico-in-italia-rapporto-gse-2025/), via ricerca).

**Errore del passo orario**: rispetto a dati a 10 s l'orario sovrastima gli indici di circa 9% ([Ayala-Gilardón 2018](https://ideas.repec.org/a/eee/appene/v229y2018icp990-997.html), via ricerca). Proposta: mostrare anche il risultato con `Ed` ridotto del 10%.

**Dati di carico reali**: il Portale Consumi (ARERA/Acquirente Unico) espone le misure ai 96 quarti d'ora per i contatori 2G, con accesso SPID o CIE ([ARERA](https://www.arera.it/consumatori/il-portale-consumi), via ricerca). Formato e profondità storica del file da verificare sul portale. È l'ingresso migliore per un impianto esistente.

### 3.4 Scelta della taglia: beneficio marginale

Per taglie crescenti: `B(C) = Δprelievo·pa − Δimmissione·pv`, poi `m = ΔB/ΔC` in €/(kWh·anno). Aumentare finché `m · A(r,n) > costo di 1 kWh aggiuntivo`, con `A(r,n) = (1 − (1+r)^−n)/r`.

**Prova 3.4 [SIM]**: 4,5 kWp a 45N 8E 30° sud, carico 3500 kWh H25, prezzi *esempio* 0,28 e 0,10 €/kWh, senza consumo a vuoto né degrado

| kWh nominali | Prelievo evitato | Beneficio €/anno | Marginale €/(kWh·anno) | Cicli eq./anno | SSR |
|---|---|---|---|---|---|
| 0 | 0 | 0 | - | - | 0,408 |
| 2,5 | 679 | 114,7 | 45,9 | 318 | 0,603 |
| **5** | 1259 | 212,7 | 39,2 | 295 | 0,768 |
| 7,5 | 1520 | 256,7 | 17,6 | 237 | 0,843 |
| 10 | 1626 | 274,6 | 7,1 | 190 | 0,873 |
| 15 | 1734 | 292,9 | 3,3 | 135 | 0,904 |

Il beneficio marginale crolla oltre circa 1,5 kWh per MWh di consumo. Con 15 anni e 3% di sconto A=11,94: il passo da 5 a 7,5 kWh si ripaga solo se costa meno di circa 210 €/kWh.

### 3.5 Spostamento dei carichi

Beneficio di 1 kWh spostato sotto surplus: `pa − pv` senza batteria; con batteria solo le perdite evitate, più la capacità liberata.

**Prova 3.5 [SIM]**: impianto 3.4, più 2,5 kWh/giorno (912 kWh/anno)

| Carico aggiunto | Prelievo senza batteria | Prelievo con 5 kWh |
|---|---|---|
| Ore 20-22 | 2983 | 1677 |
| Ore 12-14 | **2271** | 1037 |

Spostare vale 712 kWh/anno, cioè 128 €/anno coi prezzi *esempio*, **a costo quasi nullo**. Va proposto prima della batteria.

### 3.6 Est-ovest contro sud

**[SIM]** 4,5 kWp, 3500 kWh, 30°: sud 1310 kWh/kWp e 1429 kWh autoconsumati; est-ovest 1012 kWh/kWp e 1483 kWh autoconsumati. Est-ovest perde il 23% di produzione e guadagna il 4% di autoconsumo: conviene solo se l'energia immessa vale poco o il tetto lo impone.

---

## 4. Diagnosi di un impianto esistente

### 4.1 Atteso contro misurato

```
E_attesa = Σ Pstc·G/1000·[1 + γ(Tc − 25)]·(1 − L_note)·(1 − Rd)^anni
Indice = E_misurata/E_attesa
```
Due livelli: **mensile** con PVGIS (basta il contatore) e **orario** con irraggiamento misurato o da satellite dello stesso periodo. Con la media pluriennale PVGIS lo scarto naturale annuo è circa ±3% (1 SD, 1.7) e molto maggiore sui singoli mesi. Un -5% su un solo anno **non dimostra un guasto**.

**Prova 4.1 [MANO]**: Pstc=6000 W, G=900, Ta=28, v=2, U0/U1 26,9/6,2, γ=-0,35% → Tc=50,90 °C, Pdc=4910,5 W; con sistema 0,90 e inverter 0,96 → Pac=**4242,7 W**.

### 4.2 PR corretto in temperatura

```
PRcorr = E_ac / Σ[ Pstc·G/1000·(1 + γ·(Tc − Trif))·dt ]
```
Trif = 25 °C (confrontabile fra impianti), oppure la temperatura di cella media **annua**, pesata sull'irraggiamento, del sito (metodo NREL, [Dierauf 2013](https://www.nrel.gov/docs/fy13osti/57991.pdf)). Concetto anche in IEC 61724-1.

**Trappola verificata.** `pvanalytics.performance_ratio_nrel` calcola Trif sui dati forniti ([metrics.py](https://github.com/pvlib/pvanalytics/blob/main/pvanalytics/metrics.py)). Se si passa un solo mese, la correzione si annulla per costruzione e PRcorr coincide col PR grezzo. Fissare Trif annua o usare 25 °C.

**Prova 4.2 [LIB per Tc, MANO per PR]**: Pstc=5 kW, γ=-0,35%, quattro ore

| G | Ta | v | Pac kW | Tc (SAPM -3,56/-0,075/3) |
|---|---|---|---|---|
| 200 | 10 | 1 | 0,95 | 15,877 |
| 600 | 20 | 1 | 2,65 | 37,630 |
| 1000 | 30 | 2 | 4,05 | 57,478 |
| 800 | 30 | 3 | 3,30 | 50,567 |

PR grezzo **0,8423**; PR a 25 °C **0,9146**; con Trif=38 °C **0,8715**; con Trif sui dati stessi (47,57 °C) 0,8423, cioè nessuna correzione.

**[SIM]** Impianto sano, 45N 8E: PR grezzo da 0,819 (dicembre) a 0,738 (giugno); PR a 25 °C da 0,795 a 0,819. La correzione toglie quasi tutta la stagionalità: ciò che resta è diagnostico.

### 4.3 Distinguere le cause

| Causa | Firma nei dati | Verifica |
|---|---|---|
| **Sporco** | PRcorr cala piano e risale di colpo dopo pioggia forte o lavaggio; tutte le stringhe insieme; corrente giù, tensione normale | lavare una stringa e confrontarla |
| **Ombra** | perdita a ore fisse, ricorrente, che si sposta con la stagione; assente a cielo coperto | profilo per ora e azimut solare |
| **Stringa aperta** | gradino improvviso e costante; corrente di un ingresso a zero; perdita circa 1/N stringhe | corrente per stringa, Voc |
| **Diodo o modulo** | gradino piccolo; **tensione** di stringa più bassa di circa 1/3 di modulo per diodo; corrente normale | termografia, curva I-V |
| **Limitazione inverter (clipping)** | plateau piatto alla potenza nominale nelle ore centrali serene; nessuna perdita sotto soglia | grafico Pac-G |
| **Sovratensione di rete** | arresti o riduzioni a mezzogiorno con tensione AC alta; ripartenze | registro eventi, Vac |
| **Surriscaldamento inverter** | riduzione sotto la nominale nei giorni caldi | temperatura inverter |
| **Degrado** | deriva lenta su anni, visibile solo confrontando gli stessi mesi | metodo anno su anno |
| **Sensore sporco o starato** | PR troppo alto o in crescita | confronto con satellite |

Ordine: 1) dati mancanti e arresti; 2) filtri (G tra 200 e 1200 W/m²; escludere clipping, [rdtools filtering.py](https://github.com/NREL/rdtools/blob/master/rdtools/filtering.py)); 3) stringhe fra loro; 4) PRcorr nel tempo; 5) profilo orario. Il confronto **tra stringhe uguali** non richiede sensori ed è il più robusto.

**Degrado.** Metodo anno su anno: mediana delle pendenze tra valori normalizzati a 365 giorni di distanza; servono almeno 2 anni ([rdtools degradation.py](https://github.com/NREL/rdtools/blob/master/rdtools/degradation.py)). Riferimento *tipico* per il silicio cristallino: mediana **0,5-0,6%/anno**, media 0,8-0,9%/anno ([Jordan 2016](https://www.osti.gov/biblio/1259256), via ricerca).
**Vita e calo nei documenti ARERA.** Lo studio RSE allegato alla delibera 115/2018 usa 25 anni e 0,5% l'anno. La [delibera 558/2018](https://www.arera.it/fileadmin/allegati/docs/18/558-18ti.pdf) passa a 20 anni e 0,8% l'anno "sulla base di dati medi nazionali". Contesto: isole minori, dove il sale accelera il degrado; i 20 anni coincidono con il periodo di incentivo. La guida parte da 0,8% l'anno e 25 anni, modificabili, e mostra il rientro con tutte e tre le ipotesi, compresa la garanzia del produttore (30 anni, 0,4%).
**Prova 4.3a [LIB rdtools]**: serie giornaliera 2021-2025, `y = 0,993^t · (1 + 0,03·cos(2π(g−15)/365,25))`, vero -0,70%/anno → anno su anno **-0,697%**; regressione lineare semplice **-0,746%** (ingannata dalla stagionalità).

**Clipping. Prova 4.3b [SIM]**, 45N 8E, 30° sud, perdite 10% a monte, dati **orari**: DC/AC 1,2 → 0,01%; 1,3 → 0,22%; 1,5 → 2,75%. Con dati al minuto le perdite sono maggiori: valori da trattare come minimi.

**Sporco e lavaggio.** Con deposito lineare r al giorno, valore energia v €/giorno e costo lavaggio C, l'intervallo ottimo è `T* = √(2C/(r·v))`. Vale senza pioggia: se piove prima di T* il lavaggio non serve.
**Prova 4.3c [MANO]**: 100 kWp, 500 kWh/giorno a 0,12 €/kWh, r=0,05%/giorno, C=600 € → **200 giorni**. Casa, 25 kWh/giorno, C=80 € → 327 giorni: lavaggio programmato non conveniente.
Tassi: Kimber predefinito 0,15%/giorno e pioggia pulente 6 mm ([pvlib soiling.py](https://github.com/pvlib/pvlib-python/blob/v0.16.2/pvlib/soiling.py), origine California); media europea modellata da 0,9% a 5,3% annuo secondo l'efficacia della pioggia ([Fernández Solas 2025](https://iris.uniroma1.it/handle/11573/1729273), via ricerca). **Non ho trovato tassi giornalieri misurati in Italia**: ingresso dell'utente.

### 4.4 Revamping e repowering

*Revamping*: ripristino a potenza circa uguale. *Repowering*: aumento di potenza. Confrontare sempre **differenze** rispetto a "non fare nulla":
```
ΔE = E_nuova − E_attuale (con degrado di entrambe)
VAN = −C + Σ (ΔE_t·p_t + costi evitati − tariffa persa)/(1+r)^t
```
Verifiche tecniche: nuova stringa dentro il vecchio inverter (sez. 2, attenzione alla corrente: moduli recenti hanno Imp spesso oltre il limite di inverter datati); moduli diversi mai in serie; carico strutturale; altezza e passo delle file.
**Bloccante:** gli impianti in Conto Energia hanno regole GSE su sostituzione moduli e potenza. Chiedere sempre "incentivato? quale conto? fino a quando?" prima di mostrare un VAN.

**Prova 4.4 [MANO]**: 20 kWp a 1000 kWh/kWp, recupero 5% con nuovo inverter (1000 kWh/anno a 0,12 €), costo 3000 €, 10 anni, 4% → VAN **-2026,7 €**. L'intervento si giustifica solo se evita un guasto, non per il rendimento.

---

## 5. Solare termico

### 5.1 Fabbisogno di acqua calda

```
Q [kWh/giorno] = V · 1,163·10⁻³ · (Tu − Tf)       V in litri
```
**Volume residenziale**: la forma è `V = a·S + b` (litri/giorno, S superficie utile) dalla UNI/TS 11300-2. I coefficienti stanno nella norma; il [progetto di appendice nazionale alla UNI EN 12831-3, in consultazione pubblica a giugno 2026](https://www.uni.com/wp-content/uploads/an_consultazionepubblica_12831-3_26062026.pdf) (via ricerca), riporta per 50-200 m² a=1,067 e b=36,67. È una bozza: usare il testo vigente per relazioni ufficiali.

**Profili UE** (Reg. 812/2013, Qref utile al giorno): M **5,845**, L **11,655**, XL **19,07** kWh ([allegato VII](https://legislation.gov.uk/eur/2013/812/annex/VII/data.pdf), copia britannica, via ricerca). Nel 2026 risulta una proposta di sostituzione del regolamento: controllarne lo stato.

Per ottimizzare un impianto esistente è meglio un consumo misurato. Aggiungere sempre dispersioni di accumulo e ricircolo, spesso decisive.

**Prova 5.1 [MANO]**: 100 m² → 143,37 l/giorno; 143,4 l da 15 a 40 °C → 4,169 kWh/giorno. 200 l da 12 a 60 °C → 11,165 kWh/giorno.

### 5.2 Rendimento del collettore

```
η = η0 − a1·ΔT/G − a2·ΔT²/G      ΔT = Tm − Ta (Tm media del fluido)
```
Coefficienti da EN ISO 9806, tipicamente nel certificato Solar Keymark. **Usare la stessa area** (lorda o di apertura) dei coefficienti. Se η<0 porre 0. Per angoli elevati moltiplicare η0 per l'IAM.
Fonte: [oemof.thermal](https://github.com/oemof/oemof-thermal/blob/dev/src/oemof/thermal/solar_thermal_collector.py).

**Prova 5.2 [LIB oemof = MANO]**: η0=0,78, a1=3,5, a2=0,015 (*esempio*). ΔT=40, G=800 → **0,575**; ΔT=40, G=400 → **0,370**; ΔT=20, G=800 → 0,685.

### 5.3 Metodo f-chart (mensile)

Per ogni mese di N giorni, area A, irradiazione mensile sul piano H (kWh/m²), carico L (kWh):
```
Y = A · FR(τα) · H / L
X = A · FRUL · (100 − Ta) · N·24/1000 · K1 · K2 / L
K1 = (V/(75·A))^−0,25                                    accumulo, litri
K2 = (11,6 + 1,18·Tw + 3,86·Tm − 2,32·Ta)/(100 − Ta)     sola ACS
f = 1,029·Y − 0,065·X − 0,245·Y² + 0,0018·X² + 0,0215·Y³      0 ≤ f ≤ 1
F annua = Σ f·L / Σ L
```
Tw acqua richiesta, Tm acquedotto, Ta aria media mensile.

**Dal certificato EN al metodo.** f-chart vuole coefficienti riferiti all'**ingresso**, EN ISO 9806 li dà sulla temperatura media:
`U' = a1 + a2·ΔT` (ΔT circa 40 °C); `k = 1/(1 + A·U'/(2·ṁcp))`; `FR(τα) = η0·k`; `FRUL = U'·k`. Poi circa 0,95 per lo scambiatore e 0,96 per l'angolo (valori usati da [solarcalc](https://github.com/Alejandro-Robles1993/solarcalc/blob/HEAD/src/core/termica.ts)).

**Fonti.** Metodo di Klein, Beckman e Duffie; testo di riferimento Duffie-Beckman, *Solar Engineering of Thermal Processes*, cap. 20. I coefficienti coincidono in tre codici indipendenti ([solarcalc](https://github.com/Alejandro-Robles1993/solarcalc/blob/HEAD/src/core/termica.ts), [domus](https://github.com/svr-net/domus/blob/HEAD/tools/hotwater.js), [sostenibilidadEnergetica](https://github.com/Harriangel/sostenibilidadEnergetica/blob/HEAD/energias/solar/termica/fChartAcs.py)) e nelle [dispense dell'Università di Trieste](https://moodle2.units.it/pluginfile.php/250788/mod_resource/content/1/METODO%20F-CHART.pdf) (via ricerca). La UNI/TS 11300-4 usa un metodo mensile simile con X e Y propri: per una relazione di legge vale la norma, non questo calcolo.

> **Errore trovato in un codice pubblico**: in [sisol](https://github.com/mglorena/sisol/blob/HEAD/modules/Calefon.pm) il K2 divide per (100−Ta) solo l'ultimo termine. Il numeratore va tutto tra parentesi.

**Limiti.** Y ≤ 3 e X ≤ 18; V/A tra circa 37,5 e 300 l/m² (*da verificare* sul testo). Errore 5-10% ([Penn State](https://courses.ems.psu.edu/eme811/node/585), via ricerca). Non adatto a sistemi a circolazione naturale, svuotamento, carichi solo estivi.

**Prova 5.3a [MANO = formula di domus eseguita a parte]**: A=4 m², FR(τα)=0,70, FRUL=3,6, V=300 l, H=100, N=31, Ta=5, Tm=12, Tw=60, 200 l/giorno → L=346,109 kWh; Y=0,80899; X=3,62538; K1=1; K2=1,23284; **f=0,4715**.
**Prova 5.3b [MANO]**: H=190, Ta=24, Tm=16 → L=317,266; Y=1,67682; X=2,98783; **f=0,9598**.
**Prova 5.3c [SIM]** anno intero, 45N 8E, 30° sud, FR(τα)=0,665, FRUL=3,42, Tm=12, 200 l/giorno a 60 °C, 75 l/m²

| Area m² | Copertura annua | kWh utili per m² |
|---|---|---|
| 2 | 40,7% | 828 |
| 4 | 68,3% | 696 |
| 6 | 82,1% | 557 |
| 8 | 89,0% | 454 |

La resa per m² crolla con l'area: oltre circa il 65-70% si pagano metri quadri che lavorano poco e aumentano la stagnazione.

### 5.4 Accumulo

Regola: 50-75 l/m² (*tipico*: 75 l/m² è la base di f-chart; 50 l/m² raccomandato da un costruttore, via ricerca). Effetto [SIM], 4 m²: 150 l → 65,5%; 200 l → 66,7%; 300 l → 68,3%; 400 l → 69,4%. Raddoppiare l'accumulo vale circa 3 punti.
Prevedere la gestione antilegionella (accumulo ad alta temperatura o cicli): la strategia va presa dalle linee guida vigenti.

### 5.5 Portata e perdite di carico

```
Q = q·A          q circa 30-50 l/(h·m²) in piccoli impianti (tipico, Sanha via ricerca)
ΔT = η·G·A/(ṁ·cp)
Δp = f·(L/D)·ρ·v²/2
Re < 2300: f = 64/Re     altrimenti Swamee-Jain: f = 0,25/[log10(ε/3,7D + 5,74/Re^0,9)]²
```
Le proprietà del glicole cambiano molto: con glicole propilenico al 40% la viscosità passa da 4,4 a 1,3 mPa·s tra 20 e 60 °C [LIB CoolProp]. Calcolare a caldo e a freddo. Aggiungere collettori, scambiatore, valvole.

**Prova 5.5 [LIB CoolProp e fluids]**: glicole 40%, 40 °C (ρ=1020,06; cp=3770,5; μ=2,1408 mPa·s), tubo 13 mm interno, ε=1,5 µm, 30 m

| Area, a 40 l/(h·m²) | Portata | v | Re | Δp 30 m |
|---|---|---|---|---|
| 4 m² | 160 l/h | 0,335 m/s | 2074 | **4,07 kPa** (laminare) |
| 8 m² | 320 l/h | 0,670 m/s | 4148 | **20,9 kPa** (f Colebrook 0,03960; Swamee-Jain 0,04023) |

Salto termico con 4 m², η=0,5, G=800: 9,36 °C. Vicino a Re 2300-4000 il risultato è incerto: segnalarlo.

### 5.6 Stagnazione

Temperatura a rendimento nullo: `Ts = Ta + [−a1 + √(a1² + 4·a2·η0·G)]/(2·a2)`.

**Prova 5.6 [MANO]**, G=1000, Ta=30: piano (0,78; 3,5; 0,015) → **169,5 °C**; sottovuoto *esempio* (0,72; 1,2; 0,006) → **290,6 °C**. Confrontare con la temperatura di stagnazione dichiarata nel certificato.
Mesi con f vicino a 1 = mesi a rischio (giugno-agosto nel caso 5.3c). Rimedi: meno area, inclinazione maggiore, svuotamento, dissipazione.

### 5.7 Vaso di espansione

```
Vu = (Vimp·e + Vcoll + Vvap)·k
Vn = Vu·(Per + 1)/(Per − P0)     pressioni relative in bar
Per = taratura valvola − 0,5     P0 ≈ altezza statica/10 + margine
```
La formula di Vn e il "-0,5" vengono dalla [scheda Caleffi 01246](https://www.caleffi.com/sites/default/files/media/external-file/01246_IT.pdf) (via ricerca). [Swissolar](https://swissolar.ch/01_wissen/anwendung-solarwaerme/merkblatt_expansionsgefasse_it.pdf) conferma che il vaso deve contenere **anche il volume che evapora**. Coefficiente e: dalla densità del glicole 40%, 10→90 °C, risulta 5,4% [LIB CoolProp]; 7% con margine. Il fattore k=1,1 è *da verificare*.

**Prova 5.7 [MANO]**: Vimp=20 l, Vcoll=4 l, Vvap=2 l, e=0,07, k=1,1, valvola 6 bar, P0=2,5 → Vu=8,14 l; Vn=17,64 l → vaso commerciale da 18 l, meglio il successivo.

---

## 6. Pompa di calore e auto elettrica

### 6.1 Pompa di calore

```
Q_risc = H·GG·24/1000 [kWh/anno]     H in W/K, GG gradi giorno
COP = ηC·Tcaldo/(Tcaldo − Tfreddo)   temperature in kelvin
E_el = Q/COP
```
ηC (qualità rispetto a Carnot) 0,4 *esempio*: tararlo su un punto del costruttore. Più preciso: coefficienti per modello da dati Keymark in [hplib](https://github.com/FZJ-IEK3-VSA/hplib) (MIT, dati CC BY 4.0). Formula: [oemof.thermal](https://github.com/oemof/oemof-thermal/blob/dev/src/oemof/thermal/compression_heatpumps_and_chillers.py), con riduzione per brina sotto circa 2 °C.

**Prova 6.1a [LIB oemof]**, ηC=0,4: aria 7 °C, acqua 35 °C → **4,402**; acqua 50 °C → **3,006**; aria 15 °C, acqua 55 °C → 3,282.
**Prova 6.1b [MANO]**: H=150 W/K, GG=2404 (*esempio*) → 8654 kWh termici; con SCOP 3,5 → 2473 kWh elettrici.

**Come carico spostabile**
- **ACS**: il caso migliore. 200 l da 12 a 50 °C = 8,84 kWh termici, 2,95 kWh elettrici a COP 3: quasi il carico spostato in 3.5. A mezzogiorno l'aria è anche più calda, quindi il COP sale.
- **Surriscaldare l'accumulo**: 300 l da 50 a 60 °C = 3,49 kWh termici, ma il COP peggiora. Conviene se `pv/COP_alto < pa/COP_basso`.
- **Riscaldamento**: consumo in inverno e di notte, produzione in estate. Non promettere coperture alte: il bilancio va fatto ora per ora o almeno mese per mese, mai annuale.

### 6.2 Auto elettrica

`E = km · consumo / η_ricarica`. Potenza minima: 6 A, cioè **1,38 kW monofase e 4,14 kW trifase** (6 A è la corrente minima predefinita di [evcc](https://github.com/evcc-io/evcc/blob/master/core/loadpoint.go)). Corrente da surplus: `I = P/(230·fasi)`, sospendere sotto 6 A con isteresi temporale.

**Prova 6.2a [MANO]**: 12.000 km, 0,18 kWh/km, η=0,9 (*esempio*) → 2400 kWh/anno. Surplus 3 kW: monofase 13,0 A, ricarica possibile; trifase 4,3 A, **sotto soglia**. Su impianti piccoli la ricarica monofase sfrutta meglio il sole.

**Prova 6.2b [SIM]**: impianto 3.4 più 2400 kWh/anno di auto

| Ricarica | Prelievo | Immissione | SCR | SSR |
|---|---|---|---|---|
| Sempre di sera | 4471 | 4467 | 24,2% | 24,2% |
| Su surplus 8-17, resto la sera | 2717 | 2713 | 54,0% | 54,0% |

È un **limite superiore**: suppone l'auto a casa ogni giorno. Il calcolatore deve chiedere in quali giorni e ore è collegata.

---

## 7. Economia

```
CF_t = Eac_t·pa_t + Eimm_t·pv_t + incentivi_t − O&M_t − sostituzioni_t
Eac_t, Eimm_t ∝ (1 − d)^(t−1)
VAN = −C0 + Σ CF_t/(1+r)^t           TIR: VAN(TIR) = 0
Ritorno semplice / attualizzato: anno in cui il cumulato diventa ≥ 0
LCOE = [C0 + Σ costi_t/(1+r)^t] / Σ [E1·(1−d)^(t−1)/(1+r)^t]
```

**Avvertenze**
- Tasso e prezzi entrambi nominali **oppure** entrambi reali.
- LCOE va confrontato col prezzo medio di autoconsumo **e** immissione, non solo col prezzo in bolletta.
- Se i costi di sostituzione rendono negativi i flussi, il TIR può non essere unico: mostrare il VAN come indicatore principale.
- Il risparmio è solo la parte **variabile** della bolletta: le quote fisse restano.
- La detrazione vale solo entro l'imposta dovuta dall'utente.
- Costi e prezzi: ingressi con data. Mostrare sempre tre scenari.

Fonti: [numpy-financial](https://github.com/numpy/numpy-financial/blob/main/numpy_financial/_financial.py); LCOE a tasso fisso di SAM: `(FCR·C + O&M)/E + var` ([cmod_lcoefcr.cpp](https://github.com/NREL/ssc/blob/develop/ssc/cmod_lcoefcr.cpp)).

**Prova 7a [LIB numpy-financial]**: -1000, poi 300 per 5 anni; r=5% → VAN **298,84**; TIR **15,238%**.
**Prova 7b [LIB per VAN e TIR, MANO il resto]** (*esempio*): C0=9000 €, E1=5896 kWh, autoconsumo 42%, pa=0,28, pv=0,10, O&M 100 €/anno, inverter 1500 € al 13° anno, d=0,5%, r=3%, 25 anni, nessun incentivo

| Grandezza | Atteso |
|---|---|
| CF anno 1 | 935,34 € |
| VAN | **5354,25 €** |
| TIR | **7,989%** |
| Ritorno semplice | 9,86 anni |
| Ritorno attualizzato | 11,92 anni |
| LCOE | **0,12067 €/kWh** (11.762,74 € / 97.477,17 kWh) |

**Prova 7c [MANO]**: somma attualizzata con degrado in forma chiusa `(1 − ((1−d)/(1+r))^n)/(r+d)` = 16,53276 con i dati 7b; coincide con la somma anno per anno.
**Prova 7d [MANO, formula SAM]**: FCR al 5% su 20 anni = 0,080243; C=10.000, O&M=100, E=6000 → 0,15040 per kWh.

---

## 8. Calcolatori proposti, in ordine di valore per l'ottimizzazione

| # | Calcolatore | Ingressi essenziali | Metodi | Riferimento indipendente |
|---|---|---|---|---|
| 1 | **Autoconsumo, spostamento carichi, batteria** | produzione oraria (file PVGIS), carico orario o bolletta F1/F2/F3, taglie, prezzi | 3 | parziale: ordine di grandezza HTW |
| 2 | **Diagnosi impianto esistente** | potenza, orientamento, anno, letture mensili o orarie, correnti di stringa, incentivo | 4 | parziale: rdtools, pvlib |
| 3 | **Producibilità** | luogo, kWp, inclinazione, azimut, montaggio, perdite, JSON PVGIS | 1 | **sì: PVGIS** |
| 4 | **Economia e confronto interventi** | costi, prezzi, incentivi, tasso, energie da 1-3 | 7 | sì: numpy-financial |
| 5 | **Pompa di calore e auto su surplus** | H o consumo, GG, COP, km, ore di presenza | 6 + 3 | solo COP |
| 6 | **Stringhe e cavi** | schede modulo e inverter, Tmin, lunghezze, sezioni | 2 | sì per le tensioni: pvlib |
| 7 | **Solare termico ACS** | persone o m², collettore, area, accumulo, clima | 5.1-5.4 | parziale: codici concordi, non il libro |
| 8 | **Circuito solare** (portata, perdite, vaso, stagnazione) | area, tubo, glicole, altezza, valvola | 5.5-5.7 | sì per le perdite; no per il vaso |
| 9 | **Repowering** | dati 2 + nuovi componenti + vincoli GSE | 4.4, 2, 7 | no |

**Per Home Assistant**: separare il nucleo di calcolo (funzioni pure, passo dt variabile, unità dichiarate) dall'interfaccia. Le stesse funzioni di 3.2, 4.2 e 6.2 possono poi ricevere dati veri dai sensori. Il lato server Python può interrogare PVGIS, il browser no.

## 9. Punti deboli e verifiche ancora aperte

1. **Profili di carico italiani**: le simulazioni usano il profilo medio tedesco H25 ([demandlib](https://github.com/oemof/demandlib)), troppo liscio per una singola casa. L'autosufficienza è sovrastimata. Priorità: caricare curve reali dal Portale Consumi.
2. **Batteria**: verificata su 6 ore a mano e con programmazione lineare; confronto su un anno intero poi eseguito con programmazione lineare su 8760 ore: stesso prelievo minimo per 4 tecnologie (`guida-solare/test/verifica_pvlib_lp.py`).
3. **PVGIS**: catena oraria confrontata con PVcalc solo su piano orizzontale in un punto. Per Pisa ho i valori PVGIS pubblicati non confrontati direttamente. Il motore della guida è stato poi confrontato con pvlib su 8 orientamenti (45 N, 8 E): scarto massimo 0,6%.
4. **f-chart**: nessun esempio pubblicato recuperato. Prima della pubblicazione rifare l'esempio 20.2.1 di Duffie-Beckman e controllare gli intervalli di validità.
5. **Norme**: -10/+70 °C, 1,25·Isc, limiti di caduta di tensione, k=1,1 del vaso vanno confermati su CEI 82-25, CEI 64-8 sez. 712, IEC 62548 e schede tecniche.
6. **Clipping, autoconsumo e ombre a passo orario** sono ottimistici. Scriverlo accanto al risultato.
7. **PVGIS 6**: a uscita definitiva cambieranno coefficienti, dati e forse API. Registrare versione e data in ogni calcolo.
8. **Pagine lette solo via ricerca** (JRC, HTW, GSE, Caleffi, Swissolar, UNI): rileggere l'originale prima di citarle in un manuale.


## Aggiunte del 28 dicembre 2026

- **Resa per comune.** 527 punti PVGIS 5.3 interpolati sui comuni e agganciati al clima ERA5. Pisa, quattro orientamenti: da -4,3% a -8,5% rispetto a PVGIS. Otto città: scarto medio 2,3%.
- **Ottimizzatori.** Energia = (1 - ombre + ombre x recupero) x (1 - perdite proprie). Recupero 36% (542 Tigo misurati: 8,3% invece di 13%), perdite proprie 1%. Fonti lette solo dai risultati di ricerca, non dagli articoli interi.
- **Falde diverse sulla stessa stringa.** Ogni ora: il massimo tra tutti i moduli alla corrente della falda più debole e la sola falda più forte con l'altra esclusa dai diodi. Est e Ovest a 25 gradi: perdita 14,6%, calcolata e non misurata.
- **Spazio sul tetto.** Falda vera = misura in pianta / cos(inclinazione). File = (profondità - 2 bordi + 2 cm) / (lato del modulo + 2 cm), moduli per fila allo stesso modo, sempre arrotondati in basso; si provano verticale e orizzontale. Su trapezi e triangoli ogni fila usa la larghezza al suo lato alto. Tetto piano: spazio tra le file = lato x sen(inclinazione) / tan(90 - latitudine - 23,45), cioè 2,5 volte l'altezza a 45° N, contro 2,6 del materiale del corso.
- **Tetto dalla mappa.** Rettangolo di area minima attorno alla sagoma. Gronda = lato lungo, profondità di una falda = metà del lato corto, falda perpendicolare al colmo; tra le due si propone quella più vicina a sud. L'ipotesi è un tetto a due falde uguali.
- **Prezzo dell'elettricità.** Medie annue tutto compreso, famiglia da 2.700 kWh e 3 kW. 2004-2026: ARERA, maggior tutela. 3° e 4° trimestre 2026 ricavati dal comunicato per 2.000 kWh (30,3 e 42,1 c€/kWh). 1995-2003: indice Istat delle Relazioni annuali agganciato al 2004; manca il 1996. Regressione ln(prezzo) = a + b x anno: b = 3,4% (errore 0,3%), crescita 3,5% l'anno. Scarti: s(t+1) = 0,26 s(t) + sbalzo. Futuri: 2.000 estrazioni degli sbalzi osservati e della pendenza; "bassi" e "alti" sono la media dei percorsi tra il 5° e il 15° e tra l'85° e il 95° posto per prezzo medio. Non coprono un cambio di regime: per questo c'è l'ipotesi "solo inflazione", prezzo 2025 + 2% l'anno.
- **Spesa con e senza impianto.** Somma da oggi, in euro correnti. Con: acquisto + bollette - energia ceduta + manutenzione + ricambi + tassa - detrazione. Manutenzione e ricambi +2% l'anno, tranne con il prezzo fermo.
- **Tassa futura.** Ipotesi, non norma: energia autoconsumata x tassa dall'anno scelto. Accisa 0,0227 e oneri 0,0332 €/kWh (4° trimestre 2026), IVA 10%.
- **Autosufficienza.** Pareggio = consumo annuo / resa di 1 kWp. Senza rete = potenza minima che copre il 99% dei consumi ora per ora, con batteria da 2 e da 4 giorni di consumo medio. Un solo anno tipico: un inverno peggiore chiede di più.

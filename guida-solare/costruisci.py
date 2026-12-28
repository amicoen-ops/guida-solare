"""Unisce motore, dati e interfaccia in un solo file che funziona anche senza rete. Uso: python3 costruisci.py"""
import pathlib
q = pathlib.Path(__file__).parent
leggi = lambda p: (q / p).read_text(encoding='utf8')
assert '</script' not in leggi('src/interfaccia.js') + leggi('src/motore.js') + leggi('src/computo.js') + leggi('src/luogo.js') + leggi('src/alternative.js') + leggi('src/terzi.js') + leggi('src/prezzi.js') + leggi('src/tetto.js') + leggi('src/moduli.js') + leggi('src/mappa.js') + leggi('src/disegno.js') + leggi('src/vista3d.js') + leggi('src/interfaccia-disegno.js') + leggi('src/riscaldamento.js') + leggi('src/interfaccia-termica.js') + leggi('dati/dati.json') + leggi('dati/comuni.json')
html = f'''<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><title>Guida solare</title>
<meta name="claude:search" content="Calcolatore in italiano per fotovoltaico nuovo ed esistente, batterie e riscaldamento, tarato sul comune della casa. Si inseriscono investimento, consumi, tetto e prezzo dell'energia e si legge in quanti anni si rientra della spesa. Confronta batterie LFP, NMC, al sale e a ioni di sodio, con diagnosi della resa. Fascia gialla con il risultato sempre visibile, grafici e tabelle.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600&display=swap" rel="stylesheet">
<style>:root{{color-scheme:light dark}}:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}body{{margin:0;background:light-dark(#fff,#14130f)}}</style></head>
<body><guida-solare></guida-solare>
<script>window.DATI_SOLARE={leggi('dati/dati.json')};</script>
<script>{leggi('src/motore.js')}</script>
<script>{leggi('src/computo.js')}</script>
<script>window.COMUNI_SOLARE={leggi('dati/comuni.json')};</script>
<script>{leggi('src/moduli.js')}</script>
<script>{leggi('src/luogo.js')}</script>
<script>{leggi('src/alternative.js')}</script>
<script>{leggi('src/terzi.js')}</script>
<script>{leggi('src/prezzi.js')}</script>
<script>{leggi('src/tetto.js')}</script>
<script>{leggi('src/mappa.js')}</script>
<script>{leggi('src/disegno.js')}</script>
<script>{leggi('src/vista3d.js')}</script>
<script>{leggi('src/interfaccia-disegno.js')}</script>
<script>{leggi('src/riscaldamento.js')}</script>
<script>{leggi('src/interfaccia-termica.js')}</script>
<script>{leggi('src/interfaccia.js')}</script>
</body></html>
'''
(q / 'guida-solare.html').write_text(html, encoding='utf8'); print(len(html) // 1024, 'KB')

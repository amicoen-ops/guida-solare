"""Unisce motore, dati e interfaccia in un solo file che funziona anche senza rete. Uso: python3 costruisci.py"""
import pathlib
q = pathlib.Path(__file__).parent
leggi = lambda p: (q / p).read_text(encoding='utf8')
# In ordine: ognuno usa quelli sopra.
PEZZI = ['window.DATI_SOLARE=' + leggi('dati/dati.json') + ';', 'window.COMUNI_SOLARE=' + leggi('dati/comuni.json') + ';'] + [leggi(f'src/{n}.js') for n in (
    'motore', 'computo', 'moduli', 'luogo', 'alternative', 'terzi', 'prezzi', 'cer', 'chronos', 'tetto', 'mappa', 'disegno', 'vista3d',
    'interfaccia-disegno', 'riscaldamento', 'interfaccia-termica', 'interfaccia')]
assert not any('</script' in x for x in PEZZI)
script = '\n'.join(f'<script>{x}</script>' for x in PEZZI)
html = f'''<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><title>Guida solare</title>
<meta name="claude:search" content="Calcolatore in italiano per fotovoltaico nuovo ed esistente, batterie e riscaldamento, tarato sul comune della casa. Si inseriscono investimento, consumi, tetto e prezzo dell'energia e si legge in quanti anni si rientra della spesa. Confronta batterie LFP, NMC, al sale e a ioni di sodio, con diagnosi della resa. Fascia gialla con il risultato sempre visibile, grafici e tabelle.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600&display=swap" rel="stylesheet">
<style>:root{{color-scheme:light dark}}:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}body{{margin:0;background:light-dark(#fff,#14130f)}}</style></head>
<body><guida-solare></guida-solare>
{script}
</body></html>
'''
(q / 'guida-solare.html').write_text(html, encoding='utf8'); print(len(html) // 1024, 'KB')
# Lo stesso programma, in un file solo, per il pannello di Home Assistant.
ha = q.parent / 'custom_components/guida_solare/www/guida-solare.js'; ha.parent.mkdir(exist_ok=True); ha.write_text('\n'.join(PEZZI), encoding='utf8')

"""Package the family circuit and approved artwork as a single offline document."""
from pathlib import Path
import json,base64,sys
here=Path(__file__).resolve().parent
root=here.parent
family=json.loads((root/'game/data/characters/family.json').read_text())
images={key:'data:image/webp;base64,'+base64.b64encode((here/(key+'.webp')).read_bytes()).decode() for key in ('front','back','profile','quarter','lookout','roadside','landmarks','hillEnd','setShot','fielders','grandstand','panorama','treasures','growth','brothers','squad','garden','dad','gridDusk','coast','city')}
# Several raw takes combine into one mastered effect. Ship just the masters.
# Omit superseded kick and slap samples 21, 25 and 27.
slots=[*range(21),22,23,24,26,*range(28,93),*range(95,112),*range(120,130)]
pack={i:base64.b64encode((here/'mix'/f'{i:02}.mp3').read_bytes()).decode() for i in slots}
html=(here/'index.html').read_text().replace('/*GAME*/',''.join((here/name).read_text() for name in ['race.js','courses.js','painted.js','sprites.js','effects.js','tour.js','circuits.js','oval.js','sampler.js','score.js','recordings.js','radio.js','music.js','story.js','siblingStories.js','familyCup.js','exhibition.js','footy.js','controls.js','lighting.js','weapons.js','idles.js','handling.js','foundry.js','festival.js','attractions.js','presentation.js','progress.js','gamepad.js','backyard.js','workshop.js','marquee.js','titleKarts.js','titleSprint.js','title.js','paddock.js','split.js'])).replace('/*DATA*/', 'const audioPack='+json.dumps(pack)+',art='+json.dumps(images)+', names='+json.dumps([c['display_name'] for c in family])+';')
fonts=''.join('@font-face{font-family:'+name+';src:url(data:font/ttf;base64,'+base64.b64encode((here/(name+'.ttf')).read_bytes()).decode()+') format("truetype")}' for name in ['RaceText','RaceDisplay'])
html=html.replace('<style>','<style>\n/* '+(here/'Barlow-OFL.txt').read_text()+' */\n'+fonts,1)
(here/'LucasKart.html').write_text(html)

# Modelled artwork

Archie's boosters, Nina's bulb and Matty's cat Bud are small 3D models, ray-cast
at each heading the game needs and inked to match the painted karts. The sheets
in `art.js` come from these scripts. Needs `numpy`, `scipy`, `numba` and `Pillow`.

| Script | Makes | Key in `art.js` |
| --- | --- | --- |
| `bud.py`, `poses.py`, `bud_sheet.py` | Bud: 10 gallop, 3 leap, 3 scuffle frames and a crouch at 12 headings | `bud` |
| `portrait.py` | Bud's medallion, the item icon | `budFace` |
| `booster.py`, `booster_sheet.py` | The booster at 48 headings | `rocket` |
| `bulb.py` | The bulb tumbling, its icon, the dead bulb, the rocket icon | `bulb` |
| `jumper.py` | Bessica's 5 on her Lions jumper, painted over the old 12 | `growth` |

    python3 bud_sheet.py bud.png          # prints the cell table used in index.html
    python3 portrait.py budFace.png
    python3 booster_sheet.py rocket.png 4 # pixels per unit
    python3 bulb.py                       # writes bulb.png and bulb.webp

To see one pose from any side: `python3 poses.py g out.png 0,45,90 0,3,5 6`
(`g` gallop or `p` pounce, headings in degrees, frame numbers, pixels per unit).

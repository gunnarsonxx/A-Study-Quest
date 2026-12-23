# A+ Quest

A dark fantasy study RPG for the CompTIA A+ Core 1 exam (220-1201). You learn each fact from Rosalind the witch, then use it to repair broken machines, trace network faults on a command line and beat bosses.

- 36 quests across the five exam domains
- 11 hands-on repairs, including a simulated Windows command line
- Boss battles, spaced review of what you miss, and a 90-question practice exam

An unofficial study game, not affiliated with or endorsed by CompTIA.

## Play

It is plain HTML, CSS and JavaScript with nothing to build. Serve the folder and open the address it prints:

```bash
python3 -m http.server 8000
```

Progress is saved in the browser. Settings can export it and restore it on another device.

## Layout

| Folder | What is in it |
| --- | --- |
| `js/c0.js` to `c5.js` | Lessons and questions, one file per land, then the harder questions |
| `js/lab.js` | Hands-on repairs and the simulated network |
| `js/game.js`, `battle.js`, `trial.js` | Quests and menus, fights, practice exam |
| `js/sound.js`, `audio/` | Music and sound |
| `tools/` | Scripts that made the art and the score |

Rebuilding the music with `tools/score.py` needs Python with `mido` and `numpy`, plus `fluidsynth`, `ffmpeg` and the FluidR3 GM soundfont.

## Artwork and licences

Rosalind's picture (`art/rosalind*`) is based on third-party artwork that was not made for this project. All rights stay with its artist, and nothing here grants permission to reuse it. Any character can be replaced in Settings, under Your own artwork.

The Alegreya, Alegreya SC and Grenze Gotisch fonts are under the SIL Open Font License; the texts are in `fonts/`.

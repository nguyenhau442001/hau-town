# Tân Binh Tân Bình

A small 3D role-playing game set in Tân Bình, Saigon. You arrive with 200k and an old motorbike, then work, make friends and dress up until the whole neighbourhood knows you.

Play: https://nguyenhau442001.github.io/hau-town/

The game is in Vietnamese, runs in the browser and is single player. Progress is saved on your device only.

## Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD, arrow keys or click the ground | Joystick or tap the ground |
| Talk, pick up | E | Action button |
| Get on or off the bike | F | Bike button |
| Jump | Space | Emote button |
| Turn the camera | Drag | Drag |
| Zoom | Mouse wheel | Pinch |

## Run locally

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. There is no build step.

## Files

| File | What it holds |
|---|---|
| `avatar.js` | Character model, outfits and poses |
| `world.js` | Map, buildings, traffic, weather, day and night |
| `data.js` | Characters, quests, items and dialogue |
| `rpg.js` | Game rules: stats, money, quests, saves |
| `ui.js`, `style.css` | Menus, HUD and touch controls |
| `game.js` | Movement, camera and interaction |
| `vendor/three.min.js` | Three.js r159 (MIT) |

## Deploy

GitHub Pages serves the `main` branch from `/`. Every push updates the site.

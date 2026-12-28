# Tân Binh Tân Bình

A small 3D role-playing game set in Tân Bình, Saigon. You arrive with 200k and an old motorbike, then work, make friends and dress up until the whole neighbourhood knows you.

The streets follow the real map of Tân Bình at 1:4 scale: Bảy Hiền, Lăng Cha Cả, Tân Bình market and Hoàng Văn Thụ park, with real street names and one-way streets. Roads are widened, small alleys are left out, and the buildings and characters are made up. Traffic police fine players who break the rules.

Play: https://nguyenhau442001.github.io/hau-town/

The game is in Vietnamese, runs in the browser and is single player. Progress is saved on your device only.

## Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD, arrow keys or click the ground | Joystick or tap the ground |
| Talk, pick up | E | Action button |
| Get on or off the bike | F | Bike button |
| Book a ride | G | Phone button |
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
| `map.js` | Street data, made from OpenStreetMap |
| `world.js` | Buildings, traffic, weather, day and night |
| `data.js` | Characters, quests, items and dialogue |
| `rpg.js` | Game rules: stats, money, quests, saves |
| `ui.js`, `style.css` | Menus, HUD and touch controls |
| `game.js` | Movement, camera and interaction |
| `vendor/three.min.js` | Three.js r159 (MIT) |

## Map data

Street data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License (ODbL).

## Deploy

GitHub Pages serves the `main` branch from `/`. Every push updates the site.

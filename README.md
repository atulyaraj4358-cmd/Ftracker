# Focus Glass

A study tracker that watches you through the phone camera and plays a sound when you get distracted. Put your phone on the desk facing you, start a focus timer, and study.

Built with plain HTML, CSS and JavaScript. Face, hand, body and phone detection run in the browser with MediaPipe, so your video never leaves your device.

Website Link:- https://atulyaraj4358-cmd.github.io/Ftracker/

A creation by **Atulya**. Instagram: https://www.instagram.com/the_atulya_04/

## Features

- **Focus timer:** 30 min, 1, 2, 3 hours or any custom time
- **Full-screen camera** with a face box and detection confidence
- **Sound for every situation** (see the table below), with a master on/off switch, a volume slider and a switch for each sound
- **XP, levels and ranks** based on focused minutes, plus a daily goal ring, streak, 7-day chart and badges
- **3 interface styles**, switched from the top of the home screen: Liquid Glass, Glassmorphism and Brutalism, with a circular reveal animation
- **10 themes** and **custom colors** (3 accents and a background) that work in every theme and every style
- Logo splash screen and an animated loading screen
- Keeps the screen awake during a session

## What triggers what

| Situation | Sound |
|---|---|
| Session starts / face locked / calibration done | `start`, `click`, `calibrated` |
| Face covered or hidden | `hide` (instant) |
| Not visible for 2 minutes / 30 minutes | `away2` / `away30` |
| Back after being away | `back` |
| Laughing | `laugh` |
| Smiling for long or zoning out | `zoneout`, `depression`, `lekin` (random) |
| Talking | `talking` |
| Looking around | `america`, `talking` (random) |
| Turned away for a few seconds | `lekin` |
| Silly face (tongue out, puffed cheeks) | `silly` |
| Phone seen or phone use | `phone`, `zoneout` (random) |
| Staring down at a screen without moving | `screen` |
| Hand in or above hair | `beautiful` |
| Namaste or salute | `namaste` |
| Arms spread wide or biceps flex | `motivation` (plays fully, never cut) |
| Eyes closed for 2 seconds | `sleepy` (repeats until eyes open) |
| Every hour done | `hourly` |
| Level up | `levelup` |
| 3 distractions in a row | `distract3`, `gareeb` (random) |
| Proud expression or session complete | `proud`, `happy` (random) |

Distraction sounds stop on their own when you are focused again. Reading with your head down counts as focused. `motivation` is never interrupted.

## Files

```
index.html
style.css
script.js
logo.jpg
sounds/        26 mp3 files (all names above, lowercase, .mp3)
README.md
```

The `sounds` folder must contain exactly the files used in `script.js` (`SOUNDS` list). A missing or misspelled file simply stays silent.

## How to run

1. Keep all files together with the same folder structure.
2. The camera needs a secure page. Use one of these:
   - Run `python -m http.server` in the folder and open `http://localhost:8000`
   - Upload the folder to GitHub Pages or Netlify
3. Allow camera access, look straight at the camera for the first 3 seconds (it learns your normal face), then study.

An internet connection is needed the first time to download the detection models.

### Updating on GitHub Pages
After uploading new files, hard refresh (Ctrl+Shift+R) or close and reopen the tab, otherwise the old files may still show.

## Tips

- Place the phone so your face, shoulders and both arms fit in the frame.
- Good, even light on your face works best.
- Side by side with other apps: sounds play through Web Audio so other audio keeps playing.

## Tuning

- Open `script.js` and edit the `CONFIG` block at the top to change how strict each detection is.
- Tick **Show debug values** on the home screen to see live numbers (`fps`, `smile`, `jaw`, `yaw`, `pitch`, `phoneHits` and any error). Untick it for a clean camera screen.
- Turn off any sound you do not like in **Sound > Choose sounds**.

## Privacy

Everything runs on your device. Video is never uploaded. XP, goals, theme, style, colors and sound settings are saved in your browser (localStorage).

## Known limits

- Detection is heuristic and can be wrong, especially in poor light or on slow phones.
- Phone use is guessed from a visible phone, or from a still hand with the head down.
- If the phone is slow, check the `fps` number in the debug line. Below about 5 fps, reactions get late.
- Chrome, Edge and other Chromium browsers give the full experience, including the circular style-change animation. Other browsers fall back to a light sweep.

## Tech

MediaPipe Tasks Vision (face landmarker, face detector, hand landmarker, pose landmarker, object detector), Web Audio API, Wake Lock API, View Transitions API, localStorage.

# Focus Glass

A study tracker that watches you through the camera and plays a sound when you get distracted. Put your phone on the desk facing you, start a focus timer, and study.

This was the website link:-"https://atulyaraj4358-cmd.github.io/Ftracker/"

Built with plain HTML, CSS and JavaScript. Face, hand and phone detection run in the browser with MediaPipe, so no video leaves your device.

## Features
- Focus timer (30 min, 1, 2, 3 hours or custom)
- Full-screen camera with a face box and confidence percent
- Different sound for each situation: covering your face, laughing, talking, looking around, eyes closed, leaving your seat, phone in view, staring at a screen, namaste or salute, hand in hair, and more
- Hourly sound, level-up sound and a finish sound
- XP, levels and ranks based on focused study time
- 5 liquid glass themes
- Loading screen with progress

## How to run
1. Keep `index.html`, `style.css`, `script.js` and the `sounds` folder together.
2. Camera needs a secure page. Use one of these:
   - Run `python -m http.server` in the folder and open `http://localhost:8000`
   - Upload the folder to Netlify or GitHub Pages
3. Allow camera access, look straight at the camera for 3 seconds, then study.

An internet connection is needed the first time to download the detection models.

## Sounds
Sound files live in `sounds/`. To change one, replace the mp3 or edit the `SOUNDS` list at the top of `script.js`. Some situations pick a random sound from several files.

## Tuning
Open `script.js` and edit the `CONFIG` block to change how fast or strict each detection is. Tick "Show debug values" on the home screen to see live numbers while tuning.

## Notes
- Detection is based on heuristics and can be wrong, especially in poor light.
- First 3 seconds are used to learn your normal face, so look straight at the camera.
- XP and theme are saved in your browser (localStorage).

## Tech
MediaPipe Tasks Vision (face landmarker, face detector, hand landmarker, object detector), Web Audio, Wake Lock API.

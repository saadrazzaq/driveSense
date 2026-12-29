# HamRaah

A car home screen for Android panels, with a real wine-red Raize (or a 3D model), GPS speed, speed alerts, prayer times, a music player for panel and USB songs, and trip logs.
Developed by MSR (Muhammad Saad Razzaq). Android 5.0 and newer.

![HamRaah](docs/preview.png)

**Install:** open [release/HamRaah.apk](release/HamRaah.apk) on the car panel.

## What it records
Everything stays on the panel, in `Download/HamRaah`.

| File | Content |
|---|---|
| `trip-*.csv` | every GPS fix of a drive: speed, place, accuracy, GPS gap and delay, acceleration |
| `events-*.log` | starts, crashes, picture rate (`fps`), free memory, heat, over-limit, hard braking, your marks (`MARK`), power messages of the panel |
| `trips.jsonl` | one line per trip |
| `panel.txt` | model, Android version, memory, sensors, built-in apps of the maker |

Share: Trips and logs → Share. The ZIP leaves out your position unless you switch it on. Logs older than 90 days are removed.
The app goes online only for the weather (Open-Meteo, position rounded to about 10 km). It sends nothing to the car.

## Music
Finds mp3, m4a, aac, flac, ogg, opus and wav files on the panel and on USB sticks, also when a stick is plugged in later. The list button on the music card opens the songs.

## Build
Ubuntu 24.04: `apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-17-jdk-headless`, and Node.

    cd web && npm install && bash build.sh && cd ../android && ./build.sh

`android/hamraah.keystore` signs the app. Keep a private copy: without the same key, an update cannot be installed over the old version. It is in `.gitignore`, so it does not go to GitHub.

## Parts
`web/src/car/` cut-outs of the real car (from dealer photos: for your own use, do not publish), `web/src/car.js` the 3D car, `web/src/world.js` the scenes, `web/src/app.js` the screen, `android/src` GPS, logs, alerts, music (`Player.java`).
Change the paint: `0x70091c` in `car.js`. Change the name: `HamRaah` in `AndroidManifest.xml` and `web/www/index.html`.

Uses three.js (MIT) and Figtree (OFL). Weather by Open-Meteo.com (CC BY 4.0).

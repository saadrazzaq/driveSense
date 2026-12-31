# DriveSense
by Muhammad Saad Razzaq

A car home screen for Android panels, with a real wine-red Raize (or a 3D model), GPS speed, speed alerts, prayer times, a music player for panel and USB songs, and trip logs.
Android 5.0 and newer.

**Live demo:** https://saadrazzaq.github.io/driveSense/

![DriveSense](docs/preview.png)

**Install:** [release/DriveSense.apk](release/DriveSense.apk) for the Toyota Raize, [release/DriveSense-Cars.apk](release/DriveSense-Cars.apk) for all other cars.

## Two apps
- **DriveSense.apk** is for the Toyota Raize and shows the real car.
- **DriveSense-Cars.apk** is for all other cars. It asks for the model, colour, gearbox, hybrid, and lane or collision assist at the first start, and shows only what fits: no P N D for a manual, no lane assist where there is none. Alto, Wagon R, Swift, Aqua, City, Civic, BR-V, Mira, Hijet and Rocky are real photos from behind that take any of the 12 colours; the other cars are drawn from code in the proportions of each model. The number plate shows the name of the chosen car until you enter your own number. They are not copies of the makers' designs and carry no badges.

Both come from the same source. `android/build.sh` builds them after `web/build.sh`.

## What it records
Everything stays on the panel, in `Download/DriveSense`.

| File | Content |
|---|---|
| `trip-*.csv` | every GPS fix of a drive: speed, place, accuracy, GPS gap and delay, acceleration |
| `events-*.log` | starts, crashes, picture rate (`fps`), free memory, heat, over-limit, hard braking, your marks (`MARK`), power messages of the panel |
| `obd-*.csv` | engine data once a second, when an OBD2 adapter is in use |
| `trips.jsonl` | one line per trip |
| `panel.txt` | model, Android version, memory, sensors, built-in apps of the maker |

Share: Trips and logs → Share. The ZIP leaves out your position unless you switch it on. Logs older than 90 days are removed.
The app goes online only for the weather and air quality (Open-Meteo, position rounded to about 10 km) and for roads (Overpass, the 2 km square around you). It sends no commands to the car.

## Music
Finds mp3, m4a, aac, flac, ogg, opus and wav files on the panel and on USB sticks, also when a stick is plugged in later. The list button on the music card opens the songs.

## Your car and words
Settings has a number plate field with three plate colours. The plate is drawn on the car and stays on the panel: it is never sent or written to the logs. The full Bismillah stands at the top of the screen (Amiri Quran font, SIL Open Font License) and can be switched off.

## Day and night
Every theme has a day and a night view. Automatic changes at sunrise and sunset at your place. Themes also has a fixed Day and Night.

## Steering wheel and rear camera
Next, Previous and Play from the steering wheel work as media buttons after you teach them in the settings of the panel. Settings, Steering wheel buttons shows what arrives and lets you choose another action. In reverse, most panels show their own camera above every app. Where they do not, DriveSense can open the camera after you teach the reverse gear, if the panel gives its camera to apps.

## Widgets
Everything is switched on or off under **Widgets**: up to six cards, signs ahead, boards beside the road, round dial, date and next prayer, gear, open door and a higher view above 40 km/h. Gear and doors come from the panel after you teach them; without that the gear is marked as a guess. The driving report counts hard braking, fast starts and sharp turns from GPS. The fuel log measures from one full tank to the next.

Voice reminders (prayer, break, fog, headlights, open door) also speak while another app is open.

When a drive starts, the travel dua (Quran 43:13-14) is offered for one minute. The recitation is by Mishary Alafasy. It is loaded once from Quran.com and kept on the panel. Your own recording `Download/dua.mp3` is used first when it exists.

## Live road
A parked car whose GPS drifts is held at one place and shows 0 (`Still.java`): it counts as moving after a clear speed, or after it has left the place by more than the signal can be wrong. With an OBD2 adapter the car's own speed decides.

**Updates:** the app looks at `release/update.json` every six hours when there is internet, loads a newer APK, compares its SHA-256 and shows it while parked. Android then asks for one tap on Install, and refuses files with another signature. Settings, App update.

**Offline map:** the app asks once, while parked, and saves the roads of your city or area from OpenStreetMap in the background. It goes on after the car was switched off and renews itself every month (Settings, Offline map).

The **Real Map** theme draws the OpenStreetMap roads around the car, with street names, and follows your position and direction. It is a clean map with wide roads and the car as the pointer. Settings, Streets and views can add houses and trees; those are made up. City, Open Road and Clear Road are drawings that follow the bends of the real road. On the road you always see the car from behind and its tyres roll with your speed. In Studio, Liquid, Carbon and Pearl the car is parked.

Roads, limits, speed cameras, bumps, crossings and U-turns come from OpenStreetMap through the Overpass servers. Every part you drive through is kept on the panel and works later without internet. "Save this area" keeps about 15 x 15 km. Many roads in Pakistan have no limit on the map; then your own limit counts.

## Car signals, camera and OBD2
- **Car signals:** `Signals.java` listens to messages, properties and settings of the panel. `Match.java` finds the one that follows a lamp while you switch it, down to a single bit, and you confirm it on a live lamp. `Motion.java` feels braking with the motion sensor of the panel, if there is one.
- **Lights:** the car on the screen has working headlights, brake lights, indicators and a reverse light. They follow the signals you match in Settings, Match lights with the car. Until then the brake light follows the motion sensor or the GPS speed, the headlights follow the theme and the time of day, and the indicators stay off.
- **Rear camera:** off until you choose a camera. It closes itself when there is no picture, so the panel's own reverse view can use it.
- **OBD2:** `Obd.java` sends only the reading questions listed in `ObdData.java`.

## Tests
`cd web && node test.cjs` (needs Playwright's Chromium), `npx esbuild src/roads.js --bundle --format=esm --outfile=.roads.mjs && node roads.test.mjs`, `npx esbuild src/offline.js --bundle --format=esm --outfile=.off.mjs && node offline.test.mjs`, and `android/test/Check.java`.

## Build
Ubuntu 24.04: `apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-17-jdk-headless`, and Node.

    cd web && npm install && bash build.sh && cd ../android && ./build.sh

`android/hamraah.keystore` signs the app. Keep a private copy: without the same key, an update cannot be installed over the old version. It is in `.gitignore`, so it does not go to GitHub.

## Parts
`web/src/car/` cut-outs of the real car (from dealer photos: for your own use, do not publish), `web/src/car.js` the 3D car, `web/src/world.js` the scenes, `web/src/app.js` the screen, `android/src` GPS, logs, alerts, music (`Player.java`).
Change the paint: `0x70091c` in `car.js`. Change the name: `DriveSense` in `AndroidManifest.xml` and `web/www/index.html`.

Map data © OpenStreetMap contributors (ODbL). Uses three.js (MIT), qrcode-generator (MIT) and Figtree (OFL). Weather by Open-Meteo.com (CC BY 4.0).

## Live demo page
https://saadrazzaq.github.io/driveSense/

`cd web && node build-demo.cjs` writes the page to `demo/`. The branch `gh-pages` holds its content.

## New in 2.3

Real skies and light (Poly Haven HDRIs, CC0), procedural asphalt with stones, cracks and repairs, ambient occlusion, soft sun shadows, wet roads that mirror the street and the car, particles (rain splashes, spray, dust, leaves) and film-like colours. Automatic graphics starts in the middle, climbs only when the panel keeps above 52 pictures a second, and drops effects first when it falls below 38. Light turns the extra effects off.

## Car photos

From Wikimedia Commons, cut out and recoloured (the Alto also straightened). The changed pictures are shared under the same licence as the original.

- alto: [Suzuki ALTO S (HA36S) rear.JPG](https://commons.wikimedia.org/wiki/File:Suzuki_ALTO_S_%28HA36S%29_rear.JPG), Tokumeigakarinoaoshima, CC0
- wagonr: [Suzuki WAGON R HYBRID FZ Limited (DAA-MH55S-WFZB-LAJ).jpg](https://commons.wikimedia.org/wiki/File:Suzuki_WAGON_R_HYBRID_FZ_Limited_%28DAA-MH55S-WFZB-LAJ%29.jpg), Tokumeigakarinoaoshima, CC BY-SA 4.0
- swift: [Suzuki SWIFT XR Limited (DBA-ZC83S-VBGE-SJM) rear.jpg](https://commons.wikimedia.org/wiki/File:Suzuki_SWIFT_XR_Limited_%28DBA-ZC83S-VBGE-SJM%29_rear.jpg), Tokumeigakarinoaoshima, CC BY-SA 4.0
- aqua: [Toyota Prius c WAS 2017 1599.jpg](https://commons.wikimedia.org/wiki/File:Toyota_Prius_c_WAS_2017_1599.jpg), Mariordo (Mario Roberto Durán Ortiz), CC BY-SA 4.0
- city: [2018 Honda City Hybrid (89).jpg](https://commons.wikimedia.org/wiki/File:2018_Honda_City_Hybrid_%2889%29.jpg), Bindydad123, CC BY-SA 4.0
- brv: [Honda BR-V (Rear), Jakarta, Indonesia.jpg](https://commons.wikimedia.org/wiki/File:Honda_BR-V_%28Rear%29,_Jakarta,_Indonesia.jpg), RichardSummersault, CC0
- mira: [The rearview of Daihatsu Mira e-S L"SA III" 2WD (DBA-LA350S).jpg](https://commons.wikimedia.org/wiki/File:The_rearview_of_Daihatsu_Mira_e-S_L%22SA_III%22_2WD_%28DBA-LA350S%29.jpg), Tokumeigakarinoaoshima, CC BY-SA 4.0
- hijet: [Daihatsu HIJET CARGO Deluxe"SA III" 2WD (EBD-S321V-ZQDF) rear.jpg](https://commons.wikimedia.org/wiki/File:Daihatsu_HIJET_CARGO_Deluxe%22SA_III%22_2WD_%28EBD-S321V-ZQDF%29_rear.jpg), Tokumeigakarinoaoshima, CC BY-SA 4.0
- ciaz: [Suzuki Ciaz (53580686114).jpg](https://commons.wikimedia.org/wiki/File:Suzuki_Ciaz_%2853580686114%29.jpg), Jason Lawrence, CC BY 2.0
- cross: [Toyota COROLLA CROSS GR SPORT (6AA-MXGH15-RHXRB).jpg](https://commons.wikimedia.org/wiki/File:Toyota_COROLLA_CROSS_GR_SPORT_%286AA-MXGH15-RHXRB%29.jpg), Tokumeigakarinoaoshima, CC0

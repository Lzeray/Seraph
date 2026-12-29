# Seraph · Bloom

**[Launch the 3D flight](https://lzeray.github.io/Seraph/)** · [Watch the film](https://lzeray.github.io/Seraph/film/) · [Get the offline HTML](https://lzeray.github.io/Seraph/Seraph.html) · [Creative prompt](PROMPT.md)

[![Swifts above the winged gateway at sunrise](docs/wings.jpg)](https://lzeray.github.io/Seraph/)

A continuous two-minute flight through a floating city, followed by open exploration. The title screen is silent until you choose a flight. The first score builds through the gates and gives way to a quieter loop as you take the controls.

## Play

Choose **Begin ascent** for the guided journey or **Explore meadow** to start beside the rabbits. Press **Free flight** at any moment to keep exploring from that exact position. No account or install is needed. The live world requires WebGL 2 and hardware acceleration. **Daylight film · MP4** opens the pre-recorded daytime version. The player starts at 1080p on large screens and 720p on small screens or with data saving enabled. Switch quality at any time and use **Save MP4** to download the selected version.

For offline play, press **L** and choose **Download offline HTML**, then open the downloaded file in a browser. The short code in the filename identifies the build. Download again to get updates. Building from source with `npm ci` and `npm run build` creates the same standalone file as **index.html**. It includes the renderer, world, typefaces, two instrumental scores, wind, water and rustling trees. Offline play uses no network requests. If a browser policy restricts local HTML files, run `npm start` with Python 3 installed and visit [localhost](http://127.0.0.1:8020/).

The 3D world renders on your device. Press **L** for the lens menu. **Automatic** adapts resolution to device performance. You can also lock the render size at HD, Full HD, QHD or Ultra HD. The pixel counter shows the actual dimensions for the window shape. 4K needs a capable GPU. Select **Save power** in the lens menu to cap the frame rate at 30 and reduce the render resolution. The app suspends playback in background tabs. Resume the tour with Space when you return.

Two sun breaks briefly turn the view white around 0:41 and 1:23. Turn off **Sun whiteouts** with **L** before the journey to keep the ordinary sun glow. Whiteouts start disabled when the OS requests reduced motion. The MP4 has these effects baked in.

## Journey

| Act | Time | Chapter | What to look for |
| --- | --- | --- | --- |
| I | 0:00 | Ascending | Swifts, stone guardians and the first winged threshold |
| I | 0:29 | Ruins | Swaying leaves, lanterns and timber bridges over a canyon |
| II | 0:46 | Heaven’s Gate | A mechanical orrery suspended over a pool |
| II | 1:00 | The Prelude | Opening lilies, paired fountains, flowering boughs and waterfalls |
| III | 1:12 | Ultimate Paradice | A rolling cloud front, a crystal halo and turning frames |
| III | 1:30 | Ascended | The last ascent to the sanctuary at sunset |

Look to the left around 0:39 for a small dedication. Choose Vesper Chapel in **Places** to mark it on the flight compass. The arrow shows which way to turn. Fly toward the diamond once aligned. Click the marker to clear it. Selecting a location never moves the camera.

## Free flight

Hold **W**, **A**, **S** or **D** and move the mouse to turn. You can leave both mouse buttons up. At rest, drag to look around or use the arrow keys. For continuous turning past the screen edges, press **C** or select **Lock mouse** on the left. The cursor disappears and a small dot marks the center. Press **Esc** or **C** to release.

For simultaneous keyboard and touchpad control, [start with held WASD](https://lzeray.github.io/Seraph/?controls=wasd). If the pointer freezes while typing on Ubuntu or GNOME, see [Touchpad on GNOME](#touchpad-on-gnome).

**Tap to fly** is an optional hands-free mode. Turn it on at the left or [start in tap mode](https://lzeray.github.io/Seraph/?controls=touchpad). Tap the scene or **W** to fly, then tap again to stop. Swipe with two fingers to turn even when the pointer reaches the edge. **V** toggles a slow glide with either control scheme.

Open the time control on the left to choose **Night**, **Dawn**, **Day** or **Evening**. **Auto** completes one cycle every four minutes. **T** cycles through the options even while the mouse is locked. Click **Replay** on the bottom bar or press **R** to replay the same camera path and score under the current sky. The sky button also works during the journey and on the title screen. [Start under the stars](https://lzeray.github.io/Seraph/?sky=night). Auto holds the light for the journey and resumes when you take control. The night flight has no solar flares or white flashes.

Try flying low along the flower beds or hovering by a pool. A few meadows are home to shy rabbits. Give them a little space and watch their ears. Look under the lily pads for koi, then come back at dusk as the petals fold and the fireflies come out. Listen for a faint chirp as nearby fireflies light up. Use **Places → Wildlife nearby** for directions to rabbits, owls and koi.

There are six little encounters, one near each chapter. Search on your own or open **Places → Little wonders** and pick a clue. Fly close enough to say hello. The creatures respond to your presence and a heart appears. Discoveries stay in this browser when local storage is available.

| The Prelude | Ultimate Paradice | Ascended |
| --- | --- | --- |
| ![Lotus garden](docs/lotus.jpg) | ![Turning frames in a cloud bank](docs/storm.jpg) | ![Angel at sunset](docs/evening.jpg) |

## Touchpad on GNOME

Run `bash Seraph-GNOME.sh` from the project directory in a GNOME terminal. It checks **Disable While Typing**, temporarily turns it off if enabled and opens the live site with held WASD. This affects all apps in your desktop session. Leave the terminal open while playing. Return to it and press Enter to restore the previous value. Closing the browser alone will leave the launcher running.

To check the setting manually, run `gsettings get org.gnome.desktop.peripherals.touchpad disable-while-typing`. If it was originally enabled and the launcher is forcibly terminated, run `gsettings set org.gnome.desktop.peripherals.touchpad disable-while-typing true` to restore it.

## Controls

| Mode | Action | Control |
| --- | --- | --- |
| Journey | Pause or resume | Space |
| Journey | Seek | Drag the timeline or use ← / → for one second |
| Journey | Take control here | Free flight |
| Free flight | Lock or release the mouse | C to toggle, Esc to release |
| Free flight | Look around | Move the mouse while flying, lock it, drag or use arrow keys |
| Free flight | Fly and strafe | W A S D |
| Free flight | Toggle glide | V, or tap the scene in tap mode |
| Free flight | Rise | Space or E |
| Free flight | Descend | Ctrl or Q. Use Q when combining with W to avoid browser shortcuts. |
| All | Change time of day | T or the time control on the left |
| Free flight | Accelerate | Hold Shift |
| Free flight | Change speed | Use the speed control under ? or scroll in WASD mode |
| Free flight | Set a waypoint | G or Places |
| Both | Save a clean PNG | P or the camera icon on pause or in free flight |
| Free flight | Replay with the current sky | R |
| Both | Adjust softness, focus radius, sunlight, motion blur or power use | L or the aperture icon |
| Both | Mute, full screen, hide interface | M, F, H |
| Both | Close panels and restore interface | Escape |

To fly through the gardens, drag the timeline to 1:04 and choose **Free flight**. With **P**, a running tour pauses for the photo. The camera re-renders the frame at full detail with a long edge of up to 1,920 pixels by default or up to 3,840 with Ultra HD, then restores your performance settings.

Touch controls appear on small screens and touch devices. Drag to turn, use the left stick for movement, and tap the arrows to change altitude. The camera can pass through geometry. Use **Places** to reorient yourself.

## Sound and camera

A continuous camera spline follows a smooth timing curve. The rhythm builds from the first piano notes to a fast orchestral breakbeat with an original solo violin. The middle passage runs at 172 BPM. The final drum passage resolves around 1:30, leaving a quiet approach to the sanctuary. The two-minute stereo mix is embedded in assets/rise.mp3. After the tour the sound crossfades into a looping free-flight score. The listener follows the camera. Each waterfall, pool and grove contributes to a stereo field weighted by distance and orientation.

Lens softness controls the spread of colors at the edge of vision. Focus radius changes how far the sharp central area extends. Sun glare controls the luminous veil, streaks and aperture reflections. The default focus radius is 47%. Motion blur changes with turns and musical cues. The film adds a short fade to ivory at the end.

## Build and check

Use Node.js 20+ and npm. Run `npm ci` and `npm run build` to recreate index.html. The interactive scene builds the 3D cloud density field at startup. Run `node tools/check.mjs` to validate the camera, weather, sun breaks and spatial audio. The optional smoke test needs Python, Playwright and Chromium. Run `python3 tools/smoke.py` from the project directory.

- **src/world.js**, **src/chapters.js**, **src/flight.js** and **src/pace.js** define the landmarks, chapter timing and camera spline.
- **src/daylight.js** controls the sky cycle and flower opening. **src/wildlife.js** and **src/grass.js** animate animals and meadows. **src/clouds.js** integrates cloud density up to the nearest surface along each viewing ray. **src/wonders.js** handles the six encounters with clues.
- **src/architecture.js**, **src/shrines.js**, **src/grove.js**, **src/blossom.js**, **src/petals.js**, **src/springs.js** and **src/swifts.js** build the scenery from procedural 3D geometry.
- **src/weather.js**, **src/optical-pass.js**, **src/solar.js**, **src/render.js**, **src/visibility.js**, **src/materials.js** and **src/wind.js** implement shading, visibility, lens effects, motion and wind.
- **src/sound.js** and **src/ambience.js** handle Web Audio playback, fades, loops and seeking.
- **tools/clouds.cpp** generates the original background sprites used for the recorded film. To regenerate them on Linux with OpenMP and FFmpeg, run the following commands.

```sh
g++ -O3 -ffast-math -fopenmp tools/clouds.cpp -o /tmp/seraph-clouds
OMP_NUM_THREADS=4 /tmp/seraph-clouds | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgba -s 720x408 -i - -c:v libwebp -quality 94 -start_number 0 assets/cloud%d.webp
npm run build
```

## GitHub Pages

The site uses only static files. `npm run pages` writes the interactive page, audio assets, offline edition and video player to **_site/**. The deployment workflow retrieves the two MP4s from the dedicated [film branch](https://github.com/Lzeray/Seraph/tree/film). Use GitHub Actions as the Pages source, then push to main or run the workflow manually. The site works under a repository subpath.

To preview the site locally with both video resolutions, run these commands after `npm ci`.

```sh
npm run pages
git fetch origin film
git archive FETCH_HEAD Seraph.mp4 Seraph-1080p.mp4 | tar -x -C _site/film
python3 -m http.server 8020 --directory _site --bind 127.0.0.1
```

## Optional film export

With the browser build ready, use Python 3, Playwright, Chromium and FFmpeg with libx264. Render to a fresh directory. On a software renderer this may take many minutes. Allow 2 GB for 2,880 Full HD frames. Use `--height 720` for a smaller capture.

```sh
python3 tools/capture.py /tmp/seraph-frames --height 1080
python3 tools/export.py /tmp/seraph-frames /tmp/seraph-film
```

To inspect an exported video, install NumPy and run `python3 tools/inspect_film.py /tmp/seraph-film/Seraph-Bloom.mp4`. This checks the chapter markers, frame count, whiteout timing and sudden frame changes.

The exporter packages a chaptered MP4 at the capture resolution, a lightweight 360p MP4, a ZIP of the smaller film and a standalone HTML video player. It uses the embedded tour MP3 by default. To use your own 120-second stereo mix, pass a WAV file as a third argument to export.py. The published film was encoded from a lossless mix.

**tools/positions.mjs** exports projected sunlight coordinates. The older **tools/diffuse.cpp** utility is retained for raw frames from earlier builds. The Bloom render already includes the full optical pass.

## Credits

The visual starting point was the atmosphere of *Ascended to Heaven* in Geometry Dash and the reference images supplied for this project. Seraph has its own 3D route, structures, materials and camera choreography. Original instrumental music, wind, foliage, stream and splash effects were generated for this scene with OpenAI Sound. Three.js and the Cinzel and Manrope typefaces are bundled with their licenses at the end of index.html.

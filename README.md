# Seraph · Bloom

**[Launch the 3D flight](https://lzeray.github.io/Seraph/)** · [Watch the film](https://lzeray.github.io/Seraph/film/) · [Get the offline HTML](https://lzeray.github.io/Seraph/Seraph.html) · [Creative prompt](PROMPT.md)

[![Swifts above the winged gateway at sunrise](docs/wings.jpg)](https://lzeray.github.io/Seraph/)

A continuous two-minute flight through a floating city, followed by open exploration. The title screen is silent until you click **Begin ascent**. The first score builds through the gates and gives way to a quieter loop as you take the controls.

## Play

Click **Begin ascent** for the guided journey. Press **Free flight** at any moment to keep exploring from that exact position. No account or install is needed. The live world requires WebGL 2 and hardware acceleration. **Watch film** plays the same journey as video.

For offline play, save **Seraph.html** and open the file in a browser. Building from source with `npm ci` and `npm run build` creates the same standalone file as **index.html**. It includes the renderer, world, typefaces, two instrumental scores, wind, water and rustling trees. Offline play uses no network requests. If a browser policy restricts local HTML files, run `npm start` with Python 3 installed and visit [localhost](http://127.0.0.1:8020/).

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

| The Prelude | Ultimate Paradice | Ascended |
| --- | --- | --- |
| ![Lotus garden](docs/lotus.jpg) | ![Turning frames in a cloud bank](docs/storm.jpg) | ![Angel at sunset](docs/evening.jpg) |

## Controls

| Mode | Action | Control |
| --- | --- | --- |
| Journey | Pause or resume | Space |
| Journey | Seek | Drag the timeline or use ← / → for one second |
| Journey | Take control here | Free flight |
| Free flight | Look around | Drag the view or use arrow keys |
| Free flight | Fly and strafe | W A S D |
| Free flight | Rise or descend | E or Space / Q |
| Free flight | Accelerate | Hold Shift |
| Free flight | Change speed | Scroll or click the speed control under ? |
| Free flight | Set a waypoint | G or Places |
| Both | Save a clean PNG | P or the camera icon on pause or in free flight |
| Free flight | Replay the journey | R |
| Both | Adjust softness, focus radius, sunlight, motion blur or power use | L or the aperture icon |
| Both | Mute, full screen, hide interface | M, F, H |
| Both | Close panels and restore interface | Escape |

To fly through the gardens, drag the timeline to 1:04 and choose **Free flight**. With **P**, a running tour pauses for the photo. The camera re-renders the frame at full detail with a long edge of up to 1,920 pixels by default or up to 3,840 with Ultra HD, then restores your performance settings.

Touch controls appear on small screens and touch devices. Drag to turn, use the left stick for movement, and tap the arrows to change altitude. The camera can pass through geometry. Use **Places** to reorient yourself.

## Sound and camera

A continuous camera spline follows a smooth timing curve. The rhythm builds from the first piano notes to a fast orchestral breakbeat with an original solo violin. The middle passage runs at 172 BPM. The final drum passage resolves around 1:30, leaving a quiet approach to the sanctuary. The two-minute stereo mix is embedded in assets/rise.mp3. After the tour the sound crossfades into a looping free-flight score. The listener follows the camera. Each waterfall, pool and grove contributes to a stereo field weighted by distance and orientation.

Lens softness controls the spread of colors at the edge of vision. Focus radius changes how far the sharp central area extends. Sun glare controls the luminous veil, streaks and aperture reflections. The interactive scene and the movie share the same WebGL lens shader. Both use a 47% focus radius by default. Motion blur changes with turns and musical cues. The film adds a short fade to ivory at the end.

## Build and check

Use Node.js 20+ and npm. Run `npm ci` and `npm run build` to recreate index.html. The cloud textures are already included. Run `node tools/check.mjs` to validate the camera, weather, sun breaks and spatial audio. The optional smoke test needs Python, Playwright and Chromium. Run `python3 tools/smoke.py` from the project directory.

- **src/world.js**, **src/chapters.js**, **src/flight.js** and **src/pace.js** define the landmarks, chapter timing and camera spline.
- **src/architecture.js**, **src/shrines.js**, **src/grove.js**, **src/blossom.js**, **src/petals.js**, **src/springs.js** and **src/swifts.js** build the scenery from procedural 3D geometry.
- **src/weather.js**, **src/optical-pass.js**, **src/solar.js**, **src/render.js**, **src/visibility.js**, **src/materials.js** and **src/wind.js** implement shading, visibility, lens effects, motion and wind.
- **src/sound.js** and **src/ambience.js** handle Web Audio playback, fades, loops and seeking.
- **tools/clouds.cpp** generates the cloud sprites offline. To regenerate them on Linux with OpenMP and FFmpeg, run the following commands.

```sh
g++ -O3 -ffast-math -fopenmp tools/clouds.cpp -o /tmp/seraph-clouds
OMP_NUM_THREADS=4 /tmp/seraph-clouds | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgba -s 720x408 -i - -c:v libwebp -quality 94 -start_number 0 assets/cloud%d.webp
npm run build
```

## GitHub Pages

The site uses only static files. `npm run pages` writes the interactive page, audio assets, offline edition and video player to **_site/**. Place a two-minute H.264 MP4 in **_site/film/Seraph.mp4** to serve the film locally. The deployment workflow retrieves that MP4 from the dedicated [film branch](https://github.com/Lzeray/Seraph/tree/film) to keep source checkouts small. Use GitHub Actions as the Pages source, then push to main or run the workflow manually. The site works under a repository subpath.

## Optional film export

With the browser build ready, use Python 3, Playwright, Chromium and FFmpeg with libx264. Render to a fresh directory. On a software renderer this may take many minutes. The resulting 2,880 frames require about 900 MB.

```sh
python3 tools/capture.py /tmp/seraph-frames
python3 tools/export.py /tmp/seraph-frames /tmp/seraph-film
```

To inspect an exported video, install NumPy and run `python3 tools/inspect_film.py /tmp/seraph-film/Seraph-Bloom.mp4`. This checks the chapter markers, frame count, whiteout timing and sudden frame changes.

The exporter packages a chaptered 720p MP4, a lightweight 360p MP4, a ZIP of the smaller film and a standalone HTML video player. It uses the embedded tour MP3 by default. To use your own 120-second stereo mix, pass a WAV file as a third argument to export.py. The release film was encoded from a lossless mix.

**tools/positions.mjs** exports projected sunlight coordinates. The older **tools/diffuse.cpp** utility is retained for raw frames from earlier builds. The Bloom render already includes the full optical pass.

## Credits

The visual starting point was the atmosphere of *Ascended to Heaven* in Geometry Dash and the reference images supplied for this project. Seraph has its own 3D route, structures, materials and camera choreography. Original instrumental music, wind, foliage, stream and splash effects were generated for this scene with OpenAI Sound. Three.js and the Cinzel and Manrope typefaces are bundled with their licenses at the end of index.html.

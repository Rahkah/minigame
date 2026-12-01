# WATERLINE · Game Concept & Art Direction v0.2

> Summer 1999. In forty days, the valley town of Heron Bend will be flooded by a new reservoir.
> Sixteen-year-old Mina has a second-hand Walkman and one plan: record the whole town before the water comes.

![Key art](renders/01-key-art.jpg)

This document sets the **overall concept** and the **art direction**. Gameplay details come next (open questions at the end).
Every image here is rendered live in three.js; the scenes live in `public/concept/`, so the look already runs in a browser.

---

## 1. Concept at a glance

| | |
|---|---|
| One line | Keep it before it's gone. |
| Genre | Narrative exploration + memory anthology: every memory has its own art style and its own way to play |
| Platform | Web (three.js / WebGL), portrait-first to match the repo's H5 setup; landscape works too |
| Length | 5 chapters + an epilogue, about 2–3 hours |
| Mood | Summer, goodbyes, being sixteen. Bittersweet, never mournful: people are packing, but they're also arguing, singing and eating ice cream |
| Core symbol | **The waterline**: a red line painted on every building that will go under, marked "156.5 ▼" |
| Core object | **The Walkman**: record a sound → open a memory |

### Why it's universal

Towns drowned by dams exist on every continent: Capel Celyn in Wales, Curon in Italy, Mansilla in Spain, Hasankeyf in Turkey, the Tennessee Valley towns in the US, the Three Gorges towns in China. Heron Bend is none of them. It's a fictional valley town with no flag, no language on its signs beyond plain English, and no single country's architecture. The feelings it's about (leaving home, the last summer with friends, the people who refuse to move) don't need translating.

1999 is the last summer of the century: cassettes and Walkmans, video rental shops, Y2K jokes, and a quiet sense that something is ending anyway.

### What we take from the three references

| Reference | Take | Leave |
|---|---|---|
| *Mixtape* | Handmade collage UI and transitions; music-driven montage; stop-motion timing on characters (12 fps); reckless teenage energy | Its specific suburban imagery |
| *Goodbye Volcano High* | Big colour fields, coloured shadows, strong rim light; neon nights and gradient skies; a band and "the last summer before the end of the world" | Dinosaur characters, comic-panel UI |
| *What Remains of Edith Finch* | Text that lives in the space; one room, one story; each memory with its own style and controls; dense, lived-in rooms | Photoreal materials, gothic gloom |

---

## 2. World: Heron Bend and the line

- **Heron Bend**: a fictional river town on a hillside. Houses climb the slope in stepped rows, with narrow lanes and stairs between them. Pastel render, blue glass, shutters, rooftop water tanks, washing lines, utility poles. A bandstand by the river, a photo studio, a record shop, a video store, a high school with a clock tower at the top of the hill.
- **The dam**: downstream, nearly finished. Concrete monoliths at uneven heights, tower cranes turning all day. Filling starts on August 15.
- **The line**: the final water level is 156.5 m above sea level. Surveyors painted a red line on every building that will go under, and a red X on the ones already condemned. Most of town is below it: the bandstand, the photo studio, the video store, the primary school, Mina's house. Only the high school and the top rows stay dry.
- **Time**: July 6 – August 15, 1999.

### Chapters = sides of a tape

Each chapter the water rises, and the town you can reach shrinks from the bottom up. Chapter titles read like track names.

| # | Title | Water level | Date | Light | Mood | Memory vignette style |
|---|---|---|---|---|---|---|
| 1 | Cicadas | 141.0 m (old river) | Jul 6 | Noon | Curious, busy | Main style |
| 2 | Soda | 145.0 m | Jul 15 | Afternoon | Light | Paper cut-out, stop motion |
| 3 | Storm | 149.5 m | Jul 28 | Rain | Uneasy | Black-and-white comic halftone |
| 4 | The Last Show | 153.0 m | Aug 8 | Night | Wild, farewell | Neon flat colour (see concept) |
| 5 | Waterline | 156.5 m | Aug 15 | Dawn | Calm | Silver-gelatin photographs from the studio |
| Epilogue | Twenty Years Later | 7 m down | 2019 | Underwater | Letting go | Underwater caustics |

Same camera, five chapters, the water higher each time:

| 1 Cicadas | 2 Soda | 3 Storm | 4 The Last Show | 5 Waterline |
|---|---|---|---|---|
| ![](renders/02-colorscript-1.jpg) | ![](renders/02-colorscript-2.jpg) | ![](renders/02-colorscript-3.jpg) | ![](renders/02-colorscript-4.jpg) | ![](renders/02-colorscript-5.jpg) |

---

## 3. Cast

![Cast lineup](renders/07-characters.jpg)

| Character | Age | Three colours | One line |
|---|---|---|---|
| Mina | 16 | apricot / navy / lemon | Quiet, with sharp ears. Records the whole town on a second-hand Walkman. |
| Jonah | 17 | ink / bleach blond / mint | Bassist in Whalefall. Always talking about leaving; now he's the one who can't. |
| Wren | 17 | pink / teal / ink | Lead singer. Her family runs the river café; her voice carries the whole street. |
| Bean | 8 | lime / yellow / mint | Mina's little brother. Convinced the town will turn into Atlantis. |
| Nana Iris | 72 | maroon / silver / slate | Runs the photo studio. She's shot this town for forty years and won't leave. |

Shape rules: big heads (about 1 : 4.5), short sturdy limbs, flat colour blocks, no texture. Everyone reads by silhouette and three colours. These are blockouts; final models should be built in Blender and exported as glTF.

---

## 4. Art direction

**In one line: a scrapbook left out in the summer sun.** The 3D world is the page; the UI is paper stuck on top of it.

### 4.1 Six visual pillars

1. **The waterline.** One red painted line in world space, written into the shader every material shares. It cuts across houses, terrain, the dam and furniture, and it drips. Above the line stays; below the line is lost. It's the most important graphic in the game.
2. **Coloured shadows.** Shadows are never grey: warm key light, cool violet ambient, three stepped tones. The light/shadow edge wobbles slightly in world space, so it reads as painted.
3. **Ink outlines.** Violet-black (`#2b2233`) inverted-hull outlines, scaled with distance to stay roughly even on screen, fading into the haze far away.
4. **Paper and grain.** Post adds paper texture, film grain, a touch of chromatic aberration and a violet vignette. Night scenes and memories add halftone and posterization.
5. **Collage UI.** Torn paper, tape, label-maker strips, cassette J-cards, handwriting. UI always looks stuck on: it has thickness, a shadow and a slight tilt. The title is a ransom-note of cut-out letters.
6. **Words in the world.** Narration is handwritten and placed in 3D: on walls, in the sky, next to objects.

### 4.2 Style breakdown (one frame, layer by layer)

| Base colour | + stepped light & the line | + outlines | + paper, grain, grade | + collage UI |
|---|---|---|---|---|
| ![](renders/08-layer-flat.jpg) | ![](renders/08-layer-toon.jpg) | ![](renders/08-layer-line.jpg) | ![](renders/08-layer-post.jpg) | ![](renders/08-layer-full.jpg) |

### 4.3 Palette

| Name | Hex | Use |
|---|---|---|
| Ink | `#2b2233` | Outlines, text |
| Paper | `#f6ebd9` | UI scraps, highlights |
| Apricot | `#f4a259` | Sunlight, Mina |
| Dusk pink | `#f28ca3` | Sky, Wren |
| Lavender | `#8e7cc3` | Shadows, ambient |
| Soda mint | `#7fd1c1` | River, the bike |
| Teal | `#3c8c99` | Deep water |
| Waterline red | `#e2332a` | The line, condemned X, REC. The only warning colour in the game |
| Lemon | `#ffd34d` | Walkman, cranes |

Rule: waterline red is reserved for the line, the X marks and the record button. Never decoration.

### 4.4 Lettering

All in-game text is English and handwritten or hand-made: Caveat for narration, Abril Fatface / Archivo Black / Bungee for cut-out titles and shop signs, Special Elite for label tape, Permanent Marker for spray paint. Keep text short so it localizes well.

### 4.5 Form and motion

- Buildings are softened boxes with slightly exaggerated proportions: flat roofs with parapets and water tanks, or slate gables.
- Trees are a few outlined spheres, like balls of paper.
- Characters animate at 12 fps (on twos); the camera, water and particles stay at 60 fps. Choppy bodies, smooth world.

---

## 5. Scenes

**In-game, portrait.** From the river, looking at the stacked town; Mina stands on a rooftop whose ground floor is already flooded. The tide gauge on the right shows today's level against the 156.5 line; the Walkman at the bottom records while you hold REC.

![In-game portrait](renders/06-ingame-portrait.jpg)

**Chapter 5 · The Night Before.** First person. The floor is 1 m below the line, so the red line runs straight through the boombox, the boxes and the fan. Narration is written on the walls.

![Room](renders/03-room.jpg)

**Chapter 4 · The Last Show (memory vignette).** The style switches to a two-step hard ramp, neon rim light, halftone and posterization. Whalefall plays the half-flooded bandstand; the crowd listens from boats; Mina holds up her Walkman.

![The Last Show](renders/04-concert.jpg)

**Epilogue · Twenty Years Later.** The surface is the line. The photo studio sign is still down there, and an unspooled tape drifts up toward the light.

![Underwater](renders/05-underwater.jpg)

---

## 6. Tech (proven)

- three.js r170; every scene is procedural, no external models; fonts from Google Fonts.
- `MeshToonMaterial` + `onBeforeCompile` injection: ramp, terminator wobble, brush noise, rim light, world-space waterline with drips, aerial perspective and underwater caustics, all driven by one set of shared uniforms.
- Static geometry is batched by vertex colour, so the whole town is a dozen or so draw calls; outlines use an inverted hull built from merged, smoothed normals.
- Post: `EffectComposer` → bloom → output → a custom grade pass (chromatic aberration, split-tone, posterize, halftone, paper, grain, vignette).
- The collage UI is DOM/SVG over the canvas, not WebGL: quick to change and crisp at any size.
- Blender isn't needed at concept stage; use it for final characters and hero props, exported as glTF onto the same materials.

### Files

| Path | What |
|---|---|
| `public/concept/lib/style.js` | Stylized rendering kit (materials, outlines, sky, water, lights, post) |
| `public/concept/lib/town.js` | Heron Bend generator (terrain, river, stepped rows, streets, dam, trees, power lines) |
| `public/concept/lib/characters.js` | Character blockouts and the bike |
| `public/concept/lib/collage.css` · `overlays.js` | Collage UI |
| `public/concept/town.html` | Key art / colour script / in-game portrait (`?chapter=1..5`, `?view=portrait`, `?layer=flat\|toon\|line\|post\|full`) |
| `public/concept/room.html` · `concert.html` · `underwater.html` · `characters.html` | Other concept scenes |
| `docs/concept/renders/` | Rendered concept art |

After `npm run dev`, open `/concept/town.html` etc. After `npm run deploy`: `https://rahkah.github.io/minigame/concept/town.html`.

---

## 7. Open questions (next)

1. **Core loop**: is recording just collecting, or can recorded sounds be played back to change the world (play cicadas underwater and a memory lights up again)?
2. **Camera**: fixed side-scrolling shots in portrait (like a pop-up book), or a free third-person camera?
3. **Memory vignettes**: how many, how long, and which mechanic for each?
4. **Music**: are Whalefall's original songs a main thread or collectibles?
5. **First playable slice**: one street in Chapter 1 "Cicadas", to prove walking, listening, recording and the rising-water rhythm.

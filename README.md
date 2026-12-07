# Astrolabe Terrarium

An interactive 3D Wardian glass botanical conservatory built with **Three.js**, **React**, and **TypeScript**. Inside a domed brass-and-glass vessel sits a central mechanical celestial astrolabe surrounded by procedural flora, rippling water, dynamic 24-hour day/night lighting, and atmospheric weather controls.

<img width="1369" height="991" alt="Screenshot 2026-12-07 at 2 50 20 PM" src="https://github.com/user-attachments/assets/6a6e8d5f-773e-4525-8b0f-8df9245bc471" />

---

## Features

- **Glass Conservatory Vessel & Layered Terrain**
  - Turned walnut-and-brass pedestal base with a soft radial contact shadow.
  - Visible geological soil strata, sculpted mossy terrain heightfield, river stones, quartz crystal outcrops, and a sunken pond basin with shader-driven water ripples.
  - Curved architectural glass dome with patinated brass ribs and crown finial (can be toggled on or off for unobstructed inspection).

- **Central Mechanical Brass Astrolabe**
  - Multi-part articulated assembly featuring a slate-and-bronze plinth, engraved compass rose deck, meridian cradle yoke, engraved Mater dial, rotating equatorial and 23.4° ecliptic gimbal rings, star-pointer Rete lattice, solar-tracking Alidade sighting rule, and a glowing celestial sun-and-moon orrery core.

- **Procedural Botanical Ecosystem**
  - Sculptural bonsai trees with sinuous `TubeGeometry` trunks, root flares, and instanced leaf canopies.
  - Arching woodland ferns, phyllotaxis succulent rosettes, instanced swaying grass blades, and bioluminescent mushroom clusters that illuminate at dusk and night.

- **24-Hour Day/Night Lighting & Atmosphere**
  - Continuous solar/lunar time scrubber (`00:00`–`24:00`) with **Dawn**, **Day**, **Dusk**, and **Night** presets plus an **Auto Cycle** mode.
  - Physically based lighting rig (`ACESFilmicToneMapping`, `RoomEnvironment` reflections, warm/cool directional + hemisphere fill, horizon-matched `FogExp2`), exterior starfield, daytime pollen motes, and nighttime fireflies.

- **Weather & Procedural Audio**
  - Switch between **Clear**, **Mist**, **Rain**, and **Storm** modes with adjustable wind intensity, dome condensation, raindrop streaks, and occasional storm lightning.
  - Optional zero-dependency Web Audio API soundscape synthesizing gentle rain patter and wind breeze.

- **Zero-Asset Procedural Pipeline**
  - All textures (astrolabe engravings, compass rose, brushed metal, moss, soil strata, walnut wood, and particle sprites) and geometry are procedurally generated in code with no external asset dependencies.

---

## Controls

| Action | Control |
| --- | --- |
| Orbit camera | Left-click + drag |
| Pan camera | Right-click + drag |
| Zoom in / out | Mouse wheel / pinch |
| Inspect specimen | Click the central astrolabe or bonsai grove |
| Toggle controls dock | `H` key or **Hide / Show Controls** button |

---

## Tech Stack

- **3D Rendering:** Three.js (`WebGLRenderer`, `OrbitControls`, `RoomEnvironment`, `InstancedMesh`, custom `onBeforeCompile` shaders)
- **UI & State:** React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Build Tooling:** Vite

---

## Project Structure

```text
├── index.html
├── metadata.json
├── package.json
└── src
    ├── App.tsx                 # Viewport layout, WebGL mount, specimen caption & keyboard shortcuts
    ├── index.css               # Tailwind CSS setup and custom slider styling
    ├── main.tsx                # Application entry point
    ├── components
    │   └── ControlDock.tsx     # Collapsible bottom dock for lighting, weather, and camera presets
    ├── scene
    │   ├── TerrariumEngine.ts  # Three.js lifecycle, lighting rig, raycasting, and render loop
    │   ├── astrolabe.ts        # Multi-part mechanical brass astrolabe & kinematics
    │   ├── audio.ts            # Procedural Web Audio rain & wind soundscape
    │   ├── flora.ts            # Procedural trees, ferns, succulents, fungi, stones & grass
    │   ├── materials.ts        # Calibrated PBR materials & shader extensions
    │   ├── terrain.ts          # Glass dome, walnut base, soil strata, moss terrain & pond
    │   ├── textures.ts         # Procedural CanvasTexture generators
    │   └── weather.ts          # Rain, mist, fireflies, night starfield & lightning
    └── types
        └── terrarium.ts        # Shared TypeScript interfaces
```

---

## Getting Started

### Prerequisites

- Node.js 20+

### Installation & Development

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

### Build & Type Check

```bash
npm run lint
npm run build
```

---

## Creator

Made by [Vincent Kovar](https://github.com/VincentKovar).

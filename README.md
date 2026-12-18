# The Love Garden

[Visit The Love Garden](https://the-love-garden.vercel.app) · [Emróz Software House](https://www.instagram.com/emroz_softwarehouse/)

An explorable 3D botanical garden with a rose woven from multilingual text, a walkable stream and palace, and a day-to-night lighting cycle.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. WebGL 2 and a modern browser are required.

```sh
npm test
npm run build
npm run preview
```

## Explore

- **W A S D** or **arrow keys** walk. Scroll to walk forward or backward.
- **Drag** to look around. Click the ground to walk toward it.
- Use **Places** to visit the rose, sunflower, blossom tree, rainwater bench, stream or palace.
- At **Rainwater Bench**, select **Sit on the bench** for a clear, full-screen lakeside view. Drag or use the arrow keys to look around. Toggle nature sound or select **Stand up** to return.
- At **Blossom Tree**, use the viewpoint slider or drag to rotate around the canopy. Scroll to zoom and use **Back to garden** or Escape to leave.
- Select **Day**, **Dusk** or **Night** to change the lighting. The circular arrow toggles the automatic cycle.
- **Replay bloom** gathers words into a closed bud and opens the rose again.
- At night, move the pointer across the garden to attract fireflies and illuminate nearby flowers. Touch devices have movement buttons and drag-to-look.

## How it is built

Three.js renders the world and the third-person character. GSAP sequences the rose bloom and lighting transitions. Procedural geometry creates the plants, bridge, palace and terrain. The rose petals, stem and leaves use transparent canvas-rendered lettering on animated 3D surfaces. The close-up uses a dark viewing background to make the letters easier to read. The sunflower uses the same text-only approach and turns toward the sky’s sun direction during the day, holding above the horizon at night. The meadow grows in staggered waves and sways in the wind. Water lilies rise and unfold, while layered tree canopies and blossoms light up at night.

The illustrated flower-bed texture in `public/assets/wildflower-cluster.png` was generated for this project. It is combined with independently modeled plants for depth. The reference images informed the art direction. The scene is a stylized real-time interpretation.

See [the design and technical notes](docs/experience.md) for the design system, architecture and requirements.

[View the botanical design study](docs/garden-design-study.svg)

In **Places → Water Lily**, drag to orbit the flower. **Replay bloom** restarts just that lily. Walk or scroll to return to the stream.

Choose **Places → Word Rose** to follow the words up the stem and watch five layers of petals open. Drag to orbit, scroll or use + and − to zoom, and use ‹ and › to cycle through all 69 languages. The language menu jumps directly to any translation. **Words** opens the full collection. **Replay bloom** repeats the sequence. Escape or **Back to meadow** returns to walking. Reduced motion opens the completed rose immediately.

### Fireworks

Select **Fireworks** to switch to night and launch a short show beyond the palace. Fireworks also appear periodically during the night cycle. Reduced-motion visitors can trigger a still display.

The original particle effect draws inspiration from [Todd Gray's Three.js fireworks](https://github.com/toddegray/fireworks).


### Rain house and studio credit

The bench opens a separate real-time scene with a cabin, reflected trees, falling rain and expanding ripples. Birdsong plays over a quiet rain and wind bed after sound is enabled. Sound can be muted at any time.

The garden includes an Emróz Software House credit linking to its Instagram profile. The logo is stored in `public/assets/emroz-software-house.png`.

### Garden audio

Select **Sound off** to play an original, browser-synthesized piano accompaniment with garden ambience. The gear opens volume settings and a local audio-file picker. Selected files stay on the device and must be selected again after a reload. Use only recordings you have permission to play. The public source includes no third-party song recording.

At the Rainwater Bench, the piano pauses and birds, rain and breeze play. The seat’s nature-sound button mutes or restores the ambience. Browser audio starts only after a user interaction.

Bird recording [Birds chirping in a garden](https://commons.wikimedia.org/wiki/File:Birds_chirping_in_a_garden.ogg) by Akum20 is available under CC0 1.0.

Use **Places → Sunflower Grove** to orbit and zoom into the sunflower’s lettering.

## Share an idea

Have a perspective or an idea? [Tell us on Instagram](https://www.instagram.com/emroz_softwarehouse/) and we’ll build it.

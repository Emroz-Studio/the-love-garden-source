# The Love Garden

## Experience and requirements

The visitor explores a romantic botanical world from a third-person view. A rose made of words is the emotional focal point. The garden includes wildflowers, water lilies, butterflies, a rabbit, fireflies, a bridge and an accessible palace room.

- Walking works with keyboard, wheel, ground clicks and touch controls.
- A closed text bud opens after the words gather. The sequence can be replayed.
- Daylight, sunset and night blend smoothly. Night changes flower colors, reveals stars and the moon, and activates fireflies and the “For you” message.
- Fireflies and flower glows respond to the character and pointer.
- Visitors can select a lighting state or visit a landmark directly.
- Reduced-motion preferences disable automatic cycling and the opening animation.

## Design system

| Element | Direction |
| --- | --- |
| Day | Leaf green, warm ivory, rose pink, pale blue |
| Dusk | Amber, coral, mauve |
| Night | Indigo, orchid, turquoise, firefly gold |
| Interface | Cream serif titles, compact sans-serif controls, translucent dark surfaces |
| Motion | Slow camera follow, staggered growth, soft easing, gentle swaying |

The central rose uses fine text strands and curved petal surfaces. The available phrases are a curated multilingual set. The artwork uses Unicode and browser font fallback for different scripts. Translation coverage and rendering can be expanded with language review.

## System design

- `src/world.js` constructs the terrain, sky, water, architecture, lighting and animated wildlife.
- `src/botany.js` builds seeded flower and grass instances and illustrated flower beds. A shader controls staggered growth, petal opening, wind and night accents.
- `src/trees.js` builds curved, tapered branches and layered canopy volumes with leaf and blossom textures. Warm canopy light, illuminated bark, ground pools and sparkling points appear at night.
- `src/understory.js` adds curved fern-like foliage and reeds along the stream banks.
- `src/lilies.js` builds notched, veined pads and layered water-lily petals. Buds rise and unfold using morph targets, with golden stamens and surface ripples.
- `src/rose.js` builds curved petals, stem and leaves with text textures. Morph targets and a GSAP timeline control the bloom.
- `src/character.js` builds the traveler and its walking animation.
- `src/navigation.js` contains testable movement bounds, floor heights, bridge and water rules.
- `src/main.js` connects input, camera, rendering, lighting controls and dialogs.

## Rendering approach

Procedural geometry is generated once with a seeded random source. Repeated meadow objects use instancing. The flower-bed artwork is placed on camera-facing surfaces, while the hero rose, structure, character and other plants occupy 3D space. The sky and water use shaders. Shadows and pixel density are limited for browser performance.

Python botanical animations often calculate curves and grow petals over time before rendering frames. This project uses the same procedural idea directly in the browser, where the camera and character can move in real time. Relevant references include [a Python lily animation](https://github.com/shubh-source/lily-animation) and [Midnight Garden](https://github.com/Metanome/midnight-garden). The exact project the user saw is unconfirmed.

## Verification

Run `npm test` for navigation tests and `npm run build` for the production bundle. Check keyboard movement, the bridge, palace entrance, lighting presets, bloom replay, touch controls and reduced-motion behavior in a WebGL browser.

## Language notes

The rose draws from the expressions in `src/languages.js`. The Words panel provides a readable list. Common forms vary by gender, relationship, dialect and register. Some entries use a masculine speaker or a particular addressee. The collection is a starting point and does not cover every language.

The [Wiktionary “I love you” entry](https://en.wiktionary.org/wiki/I_love_you) is a reference for many of the expressions. Wiktionary content is contributed under its [licensing terms](https://en.wiktionary.org/wiki/Wiktionary:Copyrights). Community review is welcome before publishing a language-specific edition. Browser font availability affects script coverage.

## Artwork

The built-in image-generation tool created the [wildflower cluster](../public/assets/wildflower-cluster.png). Its prompt was

> Create a single isolated botanical asset for a high-end cinematic 3D garden game. Transparent background, full plant cluster visible from base to flower tips, no ground plane, no backdrop, no text. A lush natural asymmetric grouping of 7 to 10 slender wildflowers growing from one tight base: pink and coral open cosmos flowers with softly translucent petals and golden centers, small creamy white daisies, delicate lavender spikes and a few graceful green leaves and stems. Photorealistic stylized 3D botanical rendering with exquisite organic detail, softly backlit from upper left by warm golden afternoon sunlight, rich jewel colors, gently curving stems, varied flower heights, beautifully natural proportions and silhouette. The arrangement should feel like a patch of living wild meadow plants growing from the ground, never like a cut flower bouquet, no ribbon or vase. Isolated alpha cutout with clean edges, generous transparent padding on all sides, no cast shadow, no watermark.

## Botanical design study

![Day, dusk and night garden design study with water-lily growth stages](garden-design-study.svg)

The design uses three lighting states with a consistent landscape. Daylight emphasizes green foliage and soft pink flowers. Dusk introduces amber and mauve. At night, warm tree uplighting, luminous blossoms and fireflies contrast with the indigo sky. The water lily starts below the surface, rises as a closed bud, then opens in layers to reveal its center. Replay bloom restarts plant growth.

The illustration is a color and form study. The interactive scene uses its own real-time materials and camera.

### References reviewed

- [New York Botanical Garden photography](https://www.nybg.org/planttalk/presently-at-nybg-stunning-scenes-near-or-far/) for layered planting and water-lily forms.
- [Kew’s Victoria boliviana](https://www.kew.org/plants/victoria-boliviana) for botanical context on buds, floating pads and nighttime flowers.
- [Longwood Gardens lighting](https://longwoodgardens.org/blog/2022-12-21/art-behind-lights) for the use of lighting in a garden setting.

The scene combines botanical cues from these references with a fictional palette and simplified real-time growth.

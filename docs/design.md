# Human / Moment — implementation design

## Product

Human / Moment is a desktop-first interactive anatomy atlas. Its first chapter is a 60–90 second guided journey through a sneeze, followed by unrestricted inspection of the same scene. The app is educational, not diagnostic.

The product must be impressive without depending on a network API: the anatomy, timings, labels, citations, camera presets, and animation state are deterministic. The primary artifact is a static React/Three.js website in a public repository. An optional ChatGPT Apps SDK wrapper controls this same scene through a publicly deployed read-only MCP tool, but it cannot generate or modify anatomy.

## Experience

- One central, high-resolution 3D body with medically sourced layers.
- Six stages: trigger, signal, inspiration, compression, release, recovery.
- Play, pause, scrub, speed, next/previous, keyboard controls, and free orbit.
- Clickable stage rail and structure-aware evidence panel.
- Visible confidence language: measured, established, representative, or schematic.
- Sources and asset attributions remain reachable without leaving the experience.
- Mobile receives a simplified stacked inspection layout; desktop is the judging target.

## Scene architecture

The aligned NIH Human Reference Atlas assets provide skin, lung, trachea, larynx, mouth, and eye geometry. Surface anatomy is translucent so internal organs remain legible. Stage animation is limited to defensible transformations: lung expansion/recoil, abdominal/diaphragm direction indicators, laryngeal focus, small blink-derived globe movement, airflow, and pressure visualization. Approximate nerve paths are explicitly labeled schematic.

The authoritative content lives in `src/content/sneeze.ts`. Components consume content and scene state; medical prose is not embedded ad hoc in render components.

## Accuracy contract

- The six-stage presentation timeline is normalized and must not be shown as universal physiology.
- Compression is produced by glottic closure with expiratory muscle contraction—not by the epiglottis or nose sealing.
- Eye movement is subtle and identified as extrapolated from blink research, not sneeze-specific measurement.
- Airflow speed, timing, and particle claims include units and evidence qualifiers.
- Procedural overlays are never presented as segmented anatomy.

## Performance and degraded states

Core surface and respiratory assets load first. Eye and mouth detail load on demand. The renderer caps pixel density, respects reduced motion, and exposes a retry/error state if a model cannot load. UI and evidence remain usable if WebGL is unavailable.

## Verification

- Contract tests validate stage ordering, timing boundaries, source URLs, and the deterministic MCP payload/schema.
- Playwright smoke tests verify the production-preview journey, exact scene deep links, layer state, camera focus, and keyboard dismissal of the sources drawer.
- ESLint, the full TypeScript project check, and the base-path production build must all complete successfully.

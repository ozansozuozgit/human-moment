# Devpost submission draft

## Project name

Human / Moment

## Elevator pitch

Step inside a sneeze: a source-linked 3D anatomy atlas built from aligned NIH models, with a deterministic six-stage journey, evidence confidence, and no API key required.

## Public links

- Live demo: https://ozansozuozgit.github.io/human-moment/
- Source: https://github.com/ozansozuozgit/human-moment
- ChatGPT/MCP endpoint: https://human-moment-mcp.ozanpochette.workers.dev/mcp
- Thumbnail: `docs/human-moment-preview.png` (1200 × 800, 3:2)

## Inspiration

Most explanations of everyday physiology flatten the body into arrows and circles. Human / Moment asks a more compelling question: what if a person could pause a single human reflex, look through the skin, inspect the exact structures involved, and see which claims are measured versus merely illustrative?

## What it does

Human / Moment is an interactive, evidence-linked 3D journey through a sneeze. It follows six physiological stages—trigger, neural signal, inspiration, compression, release, and recovery—using aligned NIH Human Reference Atlas geometry for the surface anatomy, lungs, trachea, larynx, mouth, and right eye.

Users can play the deliberately slowed 72-second sequence, scrub time, change speed, jump between stages, toggle anatomy systems, adjust skin opacity, orbit freely, and inspect structure provenance. Procedural neural, pressure, diaphragm, glottal, eyelid, and airflow visuals are clearly labeled as schematic. Research confidence and primary sources remain visible throughout.

The public experience is completely static: no login, API key, generated medical claims, or model call is required. An optional, publicly deployed read-only Apps SDK/MCP companion maps a ChatGPT request to the same deterministic stage, camera, and layer deep link.

## How it was built

- React 19, TypeScript, Vite
- Three.js, React Three Fiber, and Drei
- Six aligned NIH / Human Reference Atlas GLBs under CC BY 4.0
- Meshopt delivery compression with decoded topology and attributes preserved
- Static, source-linked physiology content and representative timing
- Vitest contract tests, Playwright production smoke tests, ESLint, and full TypeScript checks
- A stateless, read-only MCP server and self-contained Apps SDK resource with no OpenAI API key

Codex with GPT-5.6 helped research the evidence, align the product and interaction design, implement the renderer and deterministic MCP contract, optimize assets, audit accessibility and licensing, and automate verification. The medical source of truth remains inspectable static content rather than generated output.

## Challenges

The hardest problem was balancing visual fidelity with scientific honesty. The NIH models are real segmented anatomy, while some parts of the event—nerve propagation, pressure, eyelid closure, and ejecta fragmentation—need explanatory animation. Every procedural layer is therefore visibly marked as schematic, and uncertain eye behavior is presented as a small blink-derived extrapolation rather than a dramatic myth.

The other major challenge was shipping more than one million triangles smoothly in a browser. The final Meshopt pipeline cut model transfer size by 56.9% without changing decoded topology, vertex attributes, transforms, materials, bounds, or triangle counts. On-demand rendering and staged prefetching keep the first interaction responsive.

## Accomplishments

- Replaced placeholder geometry with six real, aligned NIH anatomy systems.
- Made the entire sneeze sequence explorable and evidence-linked.
- Preserved a zero-key public experience while adding an optional ChatGPT control surface.
- Added deterministic deep links for exact stage, camera focus, and visible-layer combinations.
- Built visible degraded states, reduced-motion behavior, keyboard controls, provenance, attribution, and reproducible tests.

## What I learned

High-resolution anatomy is only convincing when uncertainty is designed into the interface. Separating reference meshes, measured motion, extrapolated motion, and explanatory overlays made the experience both more accurate and more visually interesting.

## What's next

The same atlas framework can support additional ordinary human moments—swallowing, hiccups, yawning, blinking, and coughing—each as a deterministic, source-reviewed chapter. The deployed MCP endpoint can also grow into a richer ChatGPT navigation surface while keeping anatomy and medical claims static.

## 90-second demo route

1. Open the landing view and call out real NIH geometry plus zero API keys.
2. Start the journey and jump from Trigger to Inspiration.
3. Open Compression; isolate the larynx, eye, and pressure layers.
4. Point out the schematic glottal aperture and subtle eye movement.
5. Open Release; show the mouth/nose route language and representative fragmentation plume.
6. Open Sources to show claim qualifiers, research links, myths, and model provenance.
7. End on the deterministic deep-link/MCP companion and public repository.

# Asset and research attributions

Human / Moment's source code is MIT licensed. Third-party models remain under their original licenses.

## NIH Human Reference Atlas models

The skin, lung, trachea, larynx, mouth, and right-eye objects are derived from the National Library of Medicine Visible Human Male dataset and distributed by NIH 3D / the Human Reference Atlas under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Accessed July 18, 2026. No DOI was displayed for these entries.

- HRA. *Skin, Male* [3D model]. Version 2. NIH 3D. Published 2025. [3DPX-021016](https://3d.nih.gov/entries/3DPX-021016).
- HRA. *Lung, Male* [3D model]. Version 1.01; distributed file identified as lung-male v1.3. NIH 3D. Published 2025. [3DPX-021008](https://3d.nih.gov/entries/3DPX-021008).
- HRA. *Trachea, Male* [3D model]. Version 1.01; distributed file identified as trachea-male v1.0. NIH 3D. Published 2025. [3DPX-021021](https://3d.nih.gov/entries/3DPX-021021).
- HRA. *Larynx, Male* [3D model]. Version 1.01; distributed file identified as larynx-male v1.0. NIH 3D. Published 2025. [3DPX-021006](https://3d.nih.gov/entries/3DPX-021006).
- HRA. *Mouth, Male* [3D model]. Version 1. NIH 3D. Published 2025. [3DPX-022831](https://3d.nih.gov/entries/3DPX-022831).
- HRA. *Eye, Male, Right* [3D model]. Version 1.01; distributed file identified as right-eye-male v1.2. NIH 3D. Published 2025. [3DPX-020999](https://3d.nih.gov/entries/3DPX-020999).

Modifications: the browser copies were geometry-optimized and renamed for delivery, while their shared anatomical coordinate alignment was preserved. Their existing 16-bit quantization was retained, and their buffers were reordered and losslessly compressed with `EXT_meshopt_compression`; decoded mesh topology, vertex attributes, transforms, materials, and scene bounds were verified unchanged. The application supplies new runtime materials for legibility against a dark background. No anatomy was sculpted or generatively altered.

The NIH entries credit the Visible Human source data to Spitzer, Ackerman, Scherzinger, and Whitlock (1996), and Ackerman (1998); stable bibliography and DOIs are available on each entry page.

## Fonts

Manrope and IBM Plex Mono are redistributed under the SIL Open Font License 1.1.
Their copyright notices and the complete license accompany the public build in
[public/THIRD_PARTY_NOTICES.md](public/THIRD_PARTY_NOTICES.md).

## Research

Medical and engineering sources are linked directly from the application and listed in `src/content/sneeze.ts`. Timings are representative rather than universal. Human / Moment is an educational visualization and not medical advice.

# Cerebra Labs

Developer handoff for the Cerebra Labs research website. Read AGENTS.md for the shared workflow.

## Scope and acceptance

Build a responsive React and Tailwind frontend for researchers, collaborators, and prospective partners. The first task was to verify the lab's research and contact details. Visitors should be able to understand the lab's focus, explore three research areas, and reach the existing contact form. Check these paths at desktop and phone sizes, including keyboard operation and a production build.

The lead owns implementation and integration. The robotics artwork teammate owns the posed hand renders and motion atlas. The verification teammate checks the integrated site through the browser. Use the existing contact service to avoid operating a second form or collecting visitor data in this frontend.

## Local development

Use Node 22.12 or later and npm. Run from the project root.

```sh
npm ci
npm run dev
```

For the production build and local preview, run these in order.

```sh
npm run build
npm run preview
```

Vite prints the local URL. Deploy the contents of dist/ to a static host at the domain root.

## Sources

- Research scope, founder and location: https://www.ycombinator.com/companies/nutation-research
- Industry and official profile: https://www.linkedin.com/company/nutation-research/
- Team backgrounds: https://www.nutationresearch.com/
- Public contact form: https://www.nutationresearch.com/contact.html
- Founder's essay: https://www.nutationresearch.com/blog-flailing-fish.html
- Design references: https://www.sarvam.ai/ and https://niera.in/

Cerebra Labs is the requested website branding. External source pages and the contact form use the existing Nutation Research name. Research illustrations explain ideas and do not present experimental measurements.

## Implementation and verification

The homepage, Approach tabs, and research articles are in `src/main.jsx`. The research gallery is in `src/ResearchIndex.jsx`. The shareable `?research=` URLs work directly on a static host. `src/researchNavigation.js` carries the selected plate between views and restores the selected entry on Back. Research copy and external destinations live in `src/research.js`.

The theme and responsive layouts live in `src/styles.css`. The dark studio cover opens onto a paper-colored research index. Instrument Serif, DM Sans, and IBM Plex Mono ship locally. Find license notices in `public/THIRD-PARTY-NOTICES.txt`.

`src/Hero.jsx` opens with a point rendering of the Shadow Dexterous Hand. Two diagonal, silhouette-masked GSAP sweeps reveal the matching infill and solid images in order. After 4.33 seconds of visible playback the hand is solid. It eases 1% closer over the next 0.9 seconds, anchored near the sphere, then holds. Reduced motion shows the solid hand at its original scale. The three WebPs share a 1480 × 1000 camera crop and alpha channel. Their CAD attribution and license are in `public/art/CREDITS.txt`.

Each Research Index film tells its story visually. Unified world models brings a camera view of a cup and a sensed gripper position into one scene for a grasp. Robot manipulation follows a displaced cube through pickup and placement. Scientific discovery shows a beam striking a crystal, a diffraction pattern forming on a detector, and the arrangement of atoms inferred from that pattern. The diffraction study is an illustration. Each film has a short caption beneath it and a still for the article and reduced-motion preview.

Hover or focus a desktop entry to expand its description and select its film. Moving the pointer away closes the description. Keyboard focus takes precedence over a stationary pointer. On a phone, the thumbnail expands its description and illustration, and the title opens the article. Only the visible selection loads its film.

Rebuild a poster and its silent H.264 clip with the corresponding command. Each script pins its Blender Python dependencies. FFmpeg with libx264 is required for encoding.

```sh
uv run --script scripts/world_model_scene.py both
uv run --script scripts/manipulation_scene.py both
uv run --script scripts/crystal_study.py both
```

The Approach tabs cycle every 3.5 seconds while visible. The bold label, underline, and explanation follow the selected tab. The trailing edge of the underline starts 40 ms after the leading edge. In `src/GraspStudy.jsx`, the hand plays an independent 3.84-second loop at 25 exposures per second. It reaches, closes, lifts, lowers the sphere, and opens its fingers for the next reach. Only a mouse, touch, or keyboard selection hands control of the film to the tabs. Choosing the movement already on screen holds it. Any other selection advances the hand to the requested pose in forward order. A choice starts a fresh 3.5-second interval. Timers suspend offscreen and in hidden documents. Reduced motion uses manual tabs and matching stills.

The hand loads two WebP sheets near Approach when motion is enabled. The first holds 58 exposures of the grasp in rows of ten. The second holds 38 distinct exposures of the return movement in rows of eight. The tiles are 600 × 405 pixels. A single canvas presents the entire loop. The key poses use full-resolution stills when held.

`src/motion.js` connects Lenis wheel scrolling to the GSAP ticker. Touch scrolling stays native. Research entries retain shared-image navigation, focus restoration, and the manipulation article’s Solid and Points inspection.

The lab pairs Shiva Mudide’s profile with the founder’s essay. Its illustrated digital cover links to the original article. To regenerate the fish engraving and paper texture, run `python3 scripts/essay_engraving.py` with Pillow and NumPy installed. For the research diagrams and studio backdrop, run `python3 scripts/research_art.py`.

### Browser checks

Open the local production preview using the commands above.

1. Watch the dotted hero resolve into a solid hand in two sweeps. Check that the 1% move begins after the second sweep and settles without looping. Follow Inspect the hand to open the Solid and Points comparison in the manipulation article.
2. Hover and focus each research entry. Watch the two views merge and the cup lift, the gripper move the displaced cube, and the detector pattern appear before the crystal’s internal structure. Check that each picture is free of text and playback controls. On a phone, expand each thumbnail, open the article, and use Back. Check the restored row, focus and expanded illustration.
3. Navigate to Approach. Leave the tabs untouched for eight seconds. Check that the hand keeps moving through each tab change and both loop boundaries. During Reach, click Action. Check that the hand passes through Contact and holds the sphere. Click Reasoning from Hold. Watch it release the sphere and advance to Contact on the next grasp. Reselect Reasoning and check that Contact holds for another 3.5 seconds. Use Left, Right, Home, and End to interrupt the sequence. Verify the pose, label, focus, and underline alignment after a resize.
4. Enable reduced motion and reload. Check the solid hero, static research posters, and manual model tabs. Check that the films and motion atlas stay off the network path.
5. Check mobile navigation, the founder and essay links, article refresh, and the existing contact service. Inspect the homepage at 320, 390, 700, 701, 768, 1024, and 1440 CSS pixels.

Browser checks cover the production build at seven viewport widths, animated research selections, restored focus and phone expansion on Back, independent hand playback, 3.5-second tab rotation, manual pose selection, reduced motion, and the absence of transport controls. Phone checks use browser viewports.

## Delivery

Source is tracked on `main` at https://github.com/VickyKumarOfficial/cerebra. Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main` after each push. This iteration delivers a local production preview and the GitHub source. Public hosting and domain configuration are open.

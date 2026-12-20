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

The five-second Unified world models film follows the instruction “Lift the cup.” The camera sees a cup on a table. At 1.25 seconds, an outline shows the position reported by the gripper’s joint sensors. At 2.75 seconds the two views merge, then the jaws close and lift the cup. `src/WorldModelKey.jsx` highlights each stage using the clip’s playback time. The article and reduced-motion preview show the final pose with a static key.

The other two films each last 3.6 seconds. A cube moves through successive poses, and a scan reveals an illustrative intensity field. Hover or focus a desktop entry to select its film. On a phone, the thumbnail expands its illustration below the row and the title opens the article. Only the visible selection loads its film.

To rebuild the cup poster and film, run `uv run --script scripts/world_model_scene.py both` with FFmpeg and libx264 installed. The script pins its Blender Python dependencies. To regenerate only the other films, use `python3 scripts/research_motion.py manipulation` and `python3 scripts/research_motion.py discovery` with NumPy and Pillow installed.

The Approach tabs cycle every two seconds while visible. The bold label, underline, and explanation follow the selected tab. The trailing edge of the underline starts 40 ms after the leading edge. The hand plays its own 4.8-second Reach, Contact, and Hold sequence in `src/GraspStudy.jsx` until a visitor selects a tab by mouse, touch, or keyboard. That choice starts a fresh two-second interval. Selecting the movement already on screen holds it. Selecting another movement advances the film to that pose, passing through the next loop when needed. Hold dissolves into Reach at the loop boundary. The labels follow the movement on screen. Timers suspend offscreen and in hidden documents. With reduced motion, selection is manual and the hand displays the matching still.

The hand’s 1.51 MiB WebP atlas loads near Approach when motion is enabled. Its 6000 × 2430 sheet holds 58 rendered exposures in rows of ten. Each tile is 600 × 405 pixels. The three key poses use full-resolution stills. Interrupted gestures move from the current exposure to the newly selected pose.

`src/motion.js` connects Lenis wheel scrolling to the GSAP ticker. Touch scrolling stays native. Research entries retain shared-image navigation, focus restoration, and the manipulation article’s Solid and Points inspection.

The lab pairs Shiva Mudide’s profile with the founder’s essay. Its illustrated digital cover links to the original article. To regenerate the fish engraving and paper texture, run `python3 scripts/essay_engraving.py` with Pillow and NumPy installed. For the research diagrams and studio backdrop, run `python3 scripts/research_art.py`.

### Browser checks

Open the local production preview using the commands above.

1. Watch the dotted hero resolve into a solid hand in two sweeps. Check that the 1% move begins after the second sweep and settles without looping. Follow Inspect the hand to open the Solid and Points comparison in the manipulation article.
2. Hover and focus each research entry. In Unified world models, check Camera view against the cup, Gripper position against the outline, and Shared scene against the grasp and lift. Watch the selected illustration settle into its poster. On a phone, expand each thumbnail, open the article, and use Back. Check the restored row, focus and expanded illustration.
3. Navigate to Approach. Leave the tabs untouched for six seconds. Check that the active tab, weight, explanation, and underline cycle together while the hand plays independently. During Reach, click Action. Check that the hand passes through Contact and holds the sphere. Click Reasoning from Hold. Watch it dissolve into Reach and advance to Contact. Reselect Reasoning and check that Contact holds for another two seconds. Use Left, Right, Home, and End to interrupt the sequence. Verify the pose, crossfade, focus, and underline alignment after a resize.
4. Enable reduced motion and reload. Check the solid hero, static research posters, and manual model tabs. Check that the films and motion atlas stay off the network path.
5. Check mobile navigation, the founder and essay links, article refresh, and the existing contact service. Inspect the homepage at 320, 390, 700, 701, 768, 1024, and 1440 CSS pixels.

Browser checks cover the production build at seven viewport widths, animated research selections, restored focus and phone expansion on Back, independent hand playback, two-second tab rotation, manual pose selection, reduced motion, and the absence of transport controls. Phone checks use browser viewports.

## Delivery

Source is tracked on `main` at https://github.com/VickyKumarOfficial/cerebra. Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main` after each push. This iteration delivers a local production preview and the GitHub source. Public hosting and domain configuration are open.

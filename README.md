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

The homepage, model tabs, and research articles are in `src/main.jsx`. The shareable `?research=` URLs work directly on a static host. `src/researchNavigation.js` carries the selected plate between views and restores the selected entry on Back. Research copy and external destinations live in `src/research.js`.

The theme and responsive layouts live in `src/styles.css`. The dark studio cover opens onto a paper-colored research index. Instrument Serif, DM Sans, and IBM Plex Mono ship locally. Find license notices in `public/THIRD-PARTY-NOTICES.txt`.

`src/Hero.jsx` opens with a point rendering of the Shadow Dexterous Hand. Two diagonal, silhouette-masked GSAP sweeps reveal the matching infill and solid images in order. Each completed sweep preserves its material. The hand settles after 4.33 seconds of visible playback. Replay runs the sequence again. The three WebPs share a 1480 × 1000 camera crop and alpha channel. Their CAD attribution and license are in `public/art/CREDITS.txt`.

Approach pairs the Perception, Reasoning, and Action tabs with `src/GraspStudy.jsx`. The hand plays once when the player comes into view. Its 1.51 MiB WebP atlas loads near the section. The 6000 × 2430 atlas holds 58 rendered exposures in rows of ten. Each tile is 600 × 405 pixels. Reach, Contact, and Hold are exposures 1, 28, and 58 in the player. The native range, pose buttons, and play/pause work independently of scrolling. Full-size stills supply the key poses. A reduced-motion preference shows the solid hero immediately and disables automatic gestures. Explicit playback under reduced motion steps through the three key poses.

`src/motion.js` connects Lenis wheel scrolling to the GSAP ticker. Touch scrolling stays native. Research entries retain shared-image navigation, focus restoration, and the manipulation article’s Solid and Points inspection.

The lab pairs Shiva Mudide’s profile with the founder’s essay. Its illustrated digital cover links to the original article. To regenerate the fish engraving and paper texture, run `python3 scripts/essay_engraving.py` with Pillow and NumPy installed. For the research diagrams and studio backdrop, run `python3 scripts/research_art.py`.

### Browser checks

Open the local production preview using the commands above.

1. Watch the hero from a fresh load. Check dots, the first sweep’s persistent fill, then solid metal. Wait for the hand to rest. Use Replay reveal to run both passes again. On a phone, scroll until only the replay control remains visible, then tap it. The hand should come back into view before the sweep.
2. Use Explore research, open an article, and use Back. Check that keyboard focus and the selected illustration return to the same entry. Refresh each article to verify its direct URL. Open the manipulation article and switch between Solid and Points.
3. Navigate to Approach. Check that the grasp plays on entry. Pause mid-grasp, resume, and select Reach, Contact, and Hold. Scrub with a pointer and the arrow keys. Switch the model tabs with Left, Right, Home, and End and read the corresponding explanation.
4. Open the mobile menu with Enter, close it with Escape, then follow each section link. Inspect the hero, film controls, and essay cover at 320, 390, 700, 701, 768, 1024, and 1440 CSS pixels.
5. Enable reduced motion, reload, then check for a static hero and a resting grasp. Exercise the manual film controls. Disable the preference and replay the hero.
6. Follow the founder, essay, and contact links. The existing Nutation Research service handles contact submissions.

The production build passed at all seven viewport widths. Browser checks covered both material sweeps, replay, reduced motion, deferred atlas loading, model tabs, all 58 exposures, touch controls, article refresh, and keyboard focus on Back. Direct requests to the founder profile, essay, and contact page returned HTTP 200. Automated axe scans at 390 and 1440 CSS pixels found zero violations under the WCAG A and AA rules tested. Phone testing used browser viewports.

## Delivery

Source is tracked on `main` at https://github.com/VickyKumarOfficial/cerebra. Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main` after each push. This iteration delivers a local production preview and the GitHub source. Public hosting and domain configuration are open.

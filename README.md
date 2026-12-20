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

`src/GraspStudy.jsx` displays three 1480 × 1000 key poses. Its 6000 × 810 WebP atlas contains 20 registered renders in two rows of ten. Each tile is 600 × 405 pixels. Reach, Contact, and Hold correspond to frames 0, 9, and 19. Canvas blends adjacent exposures during motion and the stills supply full detail at the key poses. The artwork illustrates a grasp with a Shadow Hand CAD model. Its source and license are in `public/art/CREDITS.txt`.

GSAP handles the opening movement, pose changes, and scroll-linked grip. Manual controls take priority. `src/motion.js` connects Lenis wheel scrolling to the GSAP ticker and keeps touch scrolling native. Reduced-motion preferences bypass smooth scrolling, the opening gesture, scroll-linked posing, and shared-image transitions. The model inspection in the manipulation article retains the solid and point-cloud views.

To regenerate the diagrams, essay print, and studio backdrop with Python, Pillow, and NumPy installed, run `python3 scripts/research_art.py`.

### Browser checks

Open the local production preview using the commands above.

1. Watch the opening reach, then scroll out of the cover to close the grip. Return to the top and select each pose. Scrub with the mouse or arrow keys, pause playback, and resume.
2. Hover or focus a research entry. Open its article and use browser Back. Check that the selected illustration and keyboard focus return to the same entry. Refresh each article to check its direct URL.
3. Open the robot manipulation article and switch between Solid and Points. Confirm both images decode.
4. Select model stages with the left and right arrows, Home, and End. The text and diagram should match the selected tab.
5. On a phone, open the menu with Enter and close it with Escape. Select a section and drag the full-width frame control. Repeat with reduced motion enabled.
6. Follow the contact and founder essay links to confirm their destinations. The existing Nutation Research service handles contact submissions.

The production build passed at 320, 390, 700, 701, 768, 1024, and 1440 CSS pixels. Checks covered the opening gesture, scroll grip, manual override, native range, pause and resume, section navigation, restored gallery focus, article refresh, and reduced motion. A mixed-input regression check confirmed that Back preserves the keyboard-selected research entry while the mouse remains over a different row. Phone checks used browser viewports. Automated axe scans of the homepage at 390 and 1440 pixels reported zero violations under the WCAG A and AA rules tested.

## Delivery

Source is tracked on `main` at https://github.com/VickyKumarOfficial/cerebra. Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main` after each push. This iteration delivers a local production preview and the GitHub source. Public hosting and domain configuration are open.

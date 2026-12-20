# Cerebra Labs

Developer handoff for the Cerebra Labs research website. Read AGENTS.md for the shared workflow.

## Scope and acceptance

Build a responsive React and Tailwind frontend for researchers, collaborators, and prospective partners. The first task was to verify the lab's research and contact details. Visitors should be able to understand the lab's focus, explore three research areas, and reach the existing contact form. Check these paths at desktop and phone sizes, including keyboard operation and a production build.

The lead owns implementation and integration. The robotics artwork teammate owns the two grasp illustrations. The verification teammate checks the integrated site through the browser. Use the existing contact service to avoid operating a second form or collecting visitor data in this frontend.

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

The homepage, mobile menu, model tabs, and research reading view live in `src/main.jsx`. Research copy and external destinations live in `src/research.js`. Each brief uses a shareable `?research=` URL that survives refresh on a static host.

The Tailwind theme and responsive layout live in `src/styles.css`. Instrument Serif sets the display headlines, DM Sans sets body text and controls, and IBM Plex Mono labels the figures. Fonts, icons, and images ship locally. Dependency notices are in `public/THIRD-PARTY-NOTICES.txt`.

The two transparent grasp images use the same camera and pose. See `public/art/CREDITS.txt` for the Shadow Hand CAD source, modifications, and license. The six other diagrams are original conceptual illustrations. To regenerate those six images with Python, Pillow, and NumPy installed, run `python3 scripts/research_art.py` from the root.

The lead tested the production build at 320, 390, 700, 701, 768, 1024, and 1440 CSS pixels. Both grasp images decoded at every size. Automated axe checks on the homepage at 320 and 1440 pixels reported zero violations under the WCAG A and AA rules tested. The independent verifier also checked both images and the revised headline at 390 and 1440 pixels.

To repeat the browser checks, open the local production preview using the commands above.

1. Activate **Explore research**, open each brief, refresh, follow **Next research area**, and return to the gallery.
2. Switch between **Solid** and **Points**. Check that the hand changes rendering and the sphere stays in place.
3. Select a model stage. Use the left and right arrows, Home, and End with a tab focused. The selected stage, text, and diagram should agree.
4. At phone width, open the menu with Enter and close it with Escape. Reopen it and select a section. Confirm the menu closes and the section comes into view.
5. Follow **Get in touch** and **Read the essay** to confirm their destinations. The existing Nutation Research site handles contact submissions.

## Delivery

Source is tracked on `main` at https://github.com/VickyKumarOfficial/cerebra. Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main` after each push. This iteration delivers a local production preview and the GitHub source. Public hosting and domain configuration are open.

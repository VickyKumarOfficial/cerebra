# Cerebra Labs

Developer handoff for the Cerebra Labs robotics website. Read AGENTS.md for the shared workflow.

## Scope and acceptance

Visitors should be able to explore the three research areas, match a task to a project plan, compare scope and deliverables, and prepare a brief. The first check for each release is the path from Solutions to a downloaded brief at desktop and phone sizes. Keep the research links, animations, keyboard controls, and reduced-motion experience working.

## Plans and project briefs

`src/Projects.jsx` holds the task selector, pricing, FAQ, lab profile and project brief. The Pilot, Integration and Research partnership plans describe proposed work and use project quotes. Fixed rates, team biographies and credentials require confirmation before publication. `src/projects.css` contains the responsive layouts and `src/pages.js` supplies route metadata.

Until the separate Workspace inbox can receive mail, leave `VITE_CONTACT_EMAIL` unset. Visitors can download plain text or copy it. The site stores no brief in a database or browser storage. Test each `/contact/?plan=` route with `pilot`, `integration` and `partnership`. Check that the plan is selected, blank input is rejected, and the downloaded file contains the correct plan and brief without a network submission.

After domain verification, Gmail activation and a successful delivery test, set `VITE_CONTACT_EMAIL` to the verified public address at build time. That version opens an email draft for the visitor to review and send. Remove the setting and rebuild to restore local downloads. Vite exposes client settings publicly, so never put credentials there.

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

Vite prints the local URL. The build writes the home page and real directory indexes for `/solutions/`, `/pricing/`, `/about/` and `/contact/` under `dist/`. Serve from the domain root.

## Implementation and verification

The homepage, Approach tabs, and research articles are in `src/main.jsx`. The research gallery is in `src/ResearchIndex.jsx`. The shareable `?research=` URLs work directly on a static host. `src/researchNavigation.js` carries the selected plate between views and restores the selected entry on Back. Research copy lives in `src/research.js`.

The theme and responsive layouts live in `src/styles.css`. The dark studio cover opens onto a paper-colored research index. Instrument Serif, DM Sans, and IBM Plex Mono ship locally. Find license notices in `public/THIRD-PARTY-NOTICES.txt`.

`src/Hero.jsx` opens with a point rendering of the Shadow Dexterous Hand. Two diagonal, silhouette-masked GSAP sweeps reveal the matching infill and solid images in order. After 4.33 seconds of visible playback the hand is solid. It eases 1% closer over the next 0.9 seconds, anchored near the sphere, then holds. Reduced motion shows the solid hand at its original scale. The three WebPs share a 1480 × 1000 camera crop and alpha channel. Their CAD attribution and license are in `public/art/CREDITS.txt`.

The research index links to the illustrated marble experiment at `/#touch`. The two Hostinger AI illustrations in `public/art/` are conceptual. See `public/art/CREDITS.txt` for the DIGIT and GelSight papers. `src/TouchStudy.jsx` draws the approximate contact arc from circular geometry. The range changes the depth of the illustration, without predicting force or reporting lab measurements. Its responsive layout lives in `src/touch.css`.

Each Research Index film tells its story visually. Unified world models brings a camera view of a cup and a sensed gripper position into one scene for a grasp. Robot manipulation follows a displaced cube through pickup and placement. Scientific discovery shows a beam striking a crystal, a diffraction pattern forming on a detector, and the arrangement of atoms inferred from that pattern. The diffraction study is an illustration. Each film has a description in its poster’s alternative text and a still for reduced motion.

Hover or focus a desktop entry to expand its description and select its film. Moving the pointer away closes the description. Keyboard focus takes precedence over a stationary pointer. On a phone, the thumbnail expands its description and illustration, and the title opens the article. Only the visible selection loads its film.

Rebuild a poster and its silent H.264 clip with the corresponding command. Each script pins its Blender Python dependencies. FFmpeg with libx264 is required for encoding.

```sh
uv run --script scripts/world_model_scene.py both
uv run --script scripts/manipulation_scene.py both
uv run --script scripts/crystal_study.py both
```

The study images use responsive sources. After changing the original WebPs, refresh the smaller exports with ImageMagick and check the source selection in Chrome.

```sh
convert public/art/marble-grip.webp -resize 108x -quality 85 public/art/small/marble-grip.webp
for file in marble-grip optical-tip grasp-reach grasp-action grasp-contact world-models manipulation discovery; do
  convert "public/art/$file.webp" -resize 540x -quality 86 "public/art/small/$file-540.webp"
done
```

The Approach tabs rotate every 3.5 seconds while visible. The selected label becomes bold and its explanation opens. The orange underline starts moving its trailing edge 40 ms after its leading edge.

The tabletop grasp in `src/GraspStudy.jsx` plays an eight-second, 24 fps film independently until a visitor selects a tab. The hand reaches for a sphere resting on limestone. The camera moves closer as the thumb and four fingers wrap around the sphere, then widens to show the wrist turning palm-up. The hand sets the sphere down and withdraws into the start of the next grasp.

Clicking or using an arrow key starts a fresh 3.5-second interval. Selecting the movement on screen holds the film in place. Selecting another movement plays forward to its pose, including the set-down and next reach when the target is on the next loop. Subsequent automatic tab changes use the same forward path. The three reference frames are 0 (Reach), 67 (Contact), and 111 (Action). A reduced-motion preference uses the corresponding WebP stills and manual tabs. The film pauses offscreen and in hidden documents.

To rebuild the shot, use the Shadow Hand model revision in `public/art/CREDITS.txt` and run the command below with the path to its `shadow_hand` directory. The generator uses Blender, FFmpeg and the same pinned Python environment as the research films.

```sh
uv run --script scripts/grasp_cycle.py --cad /path/to/mujoco_menagerie/shadow_hand
```

`src/motion.js` connects Lenis wheel scrolling to the GSAP ticker. Touch scrolling stays native. Research entries retain shared-image navigation, focus restoration, and the manipulation article’s static Shadow Hand illustration. Before a jump to a section, the scroller refreshes its position so a just-completed native scroll cannot change the destination.

For the research diagrams and studio backdrop, run `python3 scripts/research_art.py`. The hero uses smaller variants in `public/art/small/` and a pointer spotlight from Taste Skill. The original full-resolution art and sources remain available.

### Browser checks

Open the local production preview using the commands above.

1. Watch the dotted hero resolve into a solid hand in two sweeps. Verify that neither manual rendering controls nor a replay button appear. Follow Inspect the hand from About and use Explore touch sensing to reach the new study.
2. Hover and focus each research entry. Watch the two views merge and the cup lift, the gripper move the displaced cube, and the detector pattern appear before the crystal’s internal structure. Check that each picture is free of text and playback controls. On a phone, expand each thumbnail, open the article, and use Back. Check the restored row, focus and expanded illustration.
3. Navigate to Approach and watch a full loop without touching the tabs. Check the grounded sphere, slower reach, closer view at contact, full-hand grip, palm-up turn, set-down, and release. Check that tab changes every 3.5 seconds leave the film running. During Reach, click Action. Wait for the palm-up pose. Click Reasoning and check that the hand sets the sphere down before reaching Contact on the next grasp. Reselect Reasoning and check that Contact holds. Exercise Left, Right, Home, and End and check focus, underline alignment and the change in pose. Check that the film has no text overlays.
4. Enable reduced motion and reload. Check the solid hero, research posters, and manually selected grasp stills. The film files should stay off the network path.
5. Check mobile navigation, footer section links and article refresh. On the homepage and each article, verify that navigation stays on the current origin except for the two cited papers. Inspect the homepage at 320, 390, 700, 701, 768, 1024, and 1440 CSS pixels.
6. Click the illustrated marble link immediately after scrolling the research index into view. Check the destination and both images. Drag the slider, then use Home, End and the arrow keys. Confirm that a deeper indentation widens the highlighted arc.

Browser checks cover the production build at seven viewport widths, animated research selections, restored focus and phone expansion on Back, independent hand playback, 3.5-second tab rotation, manual pose selection, reduced motion, and the absence of transport controls. Phone checks use browser viewports.

## Delivery

Source lives at https://github.com/VickyKumarOfficial/cerebra. Compare `git rev-parse HEAD` with `git ls-remote origin "refs/heads/$(git branch --show-current)"` after a push. A Git push and a hosting release are separate operations.

Azure Static Web Apps serves both https://www.cerebralabs.dev/ and https://cerebralabs.dev/. Hostinger retains domain registration, DNS, mail records and the previous site. Leave the Hostinger copy available for rollback. Use the existing authenticated Azure CLI account with access to the production app. Run these commands from the project root to publish an approved build.

```sh
set -e
npm run build
az staticwebapp hostname list -n cerebra-labs -g rg-cerebra-labs --query '[].{domain:domainName,state:status}' -o table
SWA_CLI_DEPLOYMENT_TOKEN="$(az staticwebapp secrets list -n cerebra-labs -g rg-cerebra-labs --query properties.apiKey -o tsv)" npm exec --yes --package=@azure/static-web-apps-cli@2.1.0 -- swa deploy ./dist --env production --no-use-keychain
for domain in www.cerebralabs.dev cerebralabs.dev; do
  curl -fsSL "https://$domain/" | cmp dist/index.html -
  curl -fsSL "https://$domain/pricing/" | cmp dist/pricing/index.html -
done
```

Repeat the browser checks on the live domains. For a design rollback, build a previously verified revision in a clean worktree and repeat the Azure release. Keep project briefs local until the Workspace mailbox passes a delivery test.

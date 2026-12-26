# Cerebra Labs

Developer handoff for the Cerebra Labs robotics website. Read AGENTS.md for the shared workflow.

## Scope and acceptance

Visitors should be able to explore the three research areas, match a task to a project plan, compare scope and deliverables, and prepare a brief. Teams with several robots or sites should reach the enterprise brief from any page. The first check for each release is the path from Solutions to a downloaded brief at desktop and phone sizes. Keep the research links, animations, keyboard controls, and reduced-motion experience working.

## Plans and project briefs

`src/Projects.jsx` holds the task selector, pricing, FAQ, lab profile and project brief. The Pilot, Integration and Research partnership plans describe proposed work and use project quotes. Fixed rates, team biographies and credentials require confirmation before publication. `src/projects.css` contains the responsive layouts and `src/pages.js` supplies route metadata.

`src/Enterprise.jsx` and `src/enterprise.css` hold the vermilion enterprise band. It closes every page except Pricing and Contact. Pricing carries the full version at `/pricing/#enterprise`, with the list of what to put in the brief. Its button opens `/contact/?plan=enterprise`. The copy describes how a program is scoped and quoted. It names no customers, certifications or service levels, because none are confirmed.

The brief asks separate questions. The prompts are `taskPrompts` and `enterprisePrompts` in `src/Projects.jsx`. Only the first answer is required, and blank answers are left out of the file.

Until the separate Workspace inbox can receive mail, leave `VITE_CONTACT_EMAIL` unset. Visitors can download plain text or copy it. The site stores no brief in a database or browser storage. Test each `/contact/?plan=` route with `pilot`, `integration`, `partnership` and `enterprise`. Check that the plan is selected, blank input is rejected, and the downloaded file contains the correct plan and brief without a network submission.

After domain verification, Gmail activation and a successful delivery test, set `VITE_CONTACT_EMAIL` to the verified public address at build time. That version opens an email draft for the visitor to review and send, and the enterprise button reads “Contact us about enterprise”. Before turning it on, test a draft with four long answers, because some mail programs cut long `mailto:` links short. Remove the setting and rebuild to restore local downloads. Vite exposes client settings publicly, so never put credentials there.

## Local development

Use Node 22.12 or later and npm. Run from the project root.

```sh
npm ci
npm run dev
```

The development server returns an error for the motion scripts in `public/assets/`, because Vite does not import modules from `public/`. Use the production build to judge motion.

For the production build and local preview, run these in order.

```sh
npm run build
npm run preview
```

Vite prints the local URL. The production build generates complete HTML under `dist/` for the homepage, product pages, research pages and journal. Serve from the domain root.

## Journal and search

The journal at `/blog/` uses `src/Journal.jsx` and `src/journal.css`. To add an article, put its entry first in `src/posts.js`. Use a stable lowercase slug, a real publication date, a title and description specific to that article, an illustration with alt text, a matching research slug, sections and primary sources. An optional `share` image is a 1200 × 630 JPEG. List meaningful revisions with `updated`. Publish only finished entries. Every entry goes live with the build. The homepage highlights the first three articles. The pick success example is illustrative and the CSV at `public/pick-trial-log.csv` is an empty log template.

The production build uses Vite and React to render all routes before deployment. The route list, preferred www address, social metadata, breadcrumbs and structured data live in `src/seo.js`. The generator in `scripts/prerender.mjs` writes the HTML, sitemap, crawler instructions and journal feed. Duplicate routes, repeated descriptions or titles, and missing article images fail the build. No runtime server is required.

After building, run the checks below with Python 3. The first checks local output. Run the last two after publication. They parse the XML and HTML, follow internal links and anchors, check canonical and social tags, and compare the article list against the feed. Indexing and search position are separate from these checks.

```sh
python3 scripts/check_seo.py
python3 scripts/check_seo.py https://www.cerebralabs.dev
python3 scripts/check_seo.py https://cerebralabs.dev
```

## Implementation and verification

The homepage, Approach tabs and research articles are in `src/App.jsx`. The entry in `src/main.jsx` hydrates the production HTML and handles older links. The research gallery is in `src/ResearchIndex.jsx`. Use `/research/<slug>/` for sharing. JavaScript forwards old `/?research=<slug>` links and preserves fragments. `src/researchNavigation.js` carries the selected plate between views and restores the selected entry on Back. Research copy lives in `src/research.js`.

The illustrated edition uses black ink, warm paper, vermilion details, DM Sans and Instrument Serif throughout the site. Shared styles live in `src/styles.css`. The hero in `src/Hero.jsx` fades from monochrome into color, with a subtle cursor light. Reduced motion uses the finished plate immediately. The new cover and social preview, illustrations for all three topics, plan artwork, About and brief form are in `public/art/ink/`. The artwork sources and CAD attribution are documented in `public/art/CREDITS.txt`. Font licenses are in `public/THIRD-PARTY-NOTICES.txt`.

The hero uses the drawn ball as the full stop of the headline. The measurements that place it are the custom properties at the top of `.hero` in `src/styles.css`. Tall and narrow screens show a printed full stop instead.

### Engraved scenes

Two scenes are drawn live in WebGL 2 without a library. `src/catch/engraver.js` renders solid geometry as engraved lines that follow each form and swell in shadow. `src/catch/model.js` builds the arm. `src/catch/stage.js` draws only while something moves, lowers the resolution on slow machines, and loads when a visitor approaches the section.

`src/CatchStudy.jsx` is the ball-catching simulation at `/#catch` and on the unified world models page. The physics and the planner are in `src/catch/world.js`, and the camera and pointer handling are in `src/catch/play.js`. Both modes share an 80 ms camera delay, a 130 ms finger closing time and the same joint limits. Predict keeps 28 guesses about the bounce and drag and meets the ball where they agree. React goes to where the camera last saw it. It is a small illustration and is labeled as separate from the research models. The numbers in its copy come from constants in `world.js`, and this check fails if they drift apart or if Predict stops beating React.

```sh
node scripts/check_catch.mjs
```

The enterprise band uses the same arm in `src/catch/fleet.js`. Without JavaScript, WebGL 2 or a graphics card, both sections show the stills `catch.webp`, `catch-tall.webp`, `fleet.webp` and `fleet-tall.webp` in `public/art/ink/`. After changing a scene, retake them. Turn on reduced motion, hide `.wrap` and capture each canvas in Chrome DevTools with Capture node screenshot. Use a 1440 × 900 window for the wide pair and 390 × 844 at 2x for the tall pair, then convert with `convert in.png -quality 82 out.webp`.

The research index links to the illustrated marble experiment at `/#touch`. The two Hostinger AI illustrations in `public/art/` are conceptual. See `public/art/CREDITS.txt` for the DIGIT and GelSight papers. `src/TouchStudy.jsx` draws the approximate contact arc from circular geometry. One range changes the depth and the other rolls the marble. Dragging the marble does both. The dark square illustrates how printed dots spread and shift in a fingertip camera. It predicts no force and reports no lab measurements. Its responsive layout lives in `src/touch.css`.

Each Research Index film tells its story visually. Unified world models brings a camera view of a cup and a sensed gripper position into one scene for a grasp. Robot manipulation follows a displaced cube through pickup and placement. Scientific discovery shows a beam striking a crystal, a diffraction pattern forming on a detector, and the arrangement of atoms inferred from that pattern. The diffraction study is an illustration. Each film has a description in its poster’s alternative text and a still for reduced motion.

Hover or focus a desktop entry to expand its description and select its film. Moving the pointer away closes the description. Keyboard focus takes precedence over a stationary pointer. On a phone, the thumbnail expands its description and illustration, and the title opens the article. The initial illustration stays still. Previewing an entry loads its film when visible. The drawing returns after the film ends.

Rebuild an original studio poster and its silent H.264 clip with the corresponding command. Each script pins its Blender Python dependencies. FFmpeg with libx264 is required for encoding.

```sh
uv run --script scripts/world_model_scene.py both
uv run --script scripts/manipulation_scene.py both
uv run --script scripts/crystal_study.py both
```

The study images use responsive sources. After changing the original WebPs, refresh the smaller exports with ImageMagick and check the source selection in Chrome.

```sh
convert public/art/marble-grip.webp -resize 108x -quality 85 public/art/small/marble-grip.webp
for file in marble-grip optical-tip; do
  convert "public/art/$file.webp" -resize 540x -quality 86 "public/art/small/$file-540.webp"
done
for file in world-models manipulation discovery; do
  convert "public/art/ink/$file.webp" -resize 540x -quality 86 "public/art/ink/$file-540.webp"
  convert "public/art/ink/$file.webp" -resize 160x -quality 84 "public/art/ink/$file-thumb.webp"
done
for file in watch gears scope; do
  convert "public/art/ink/$file.webp" -resize 200x200 -quality 84 "public/art/ink/$file-thumb.webp"
done
convert public/art/ink/reach.webp -resize 828x -quality 90 public/art/ink/reach-small.webp
```

The Approach tabs rotate every 3.5 seconds while visible. The selected label becomes bold and its explanation opens. The orange underline starts moving its trailing edge 40 ms after its leading edge.

The tabletop grasp in `src/GraspStudy.jsx` plays an eight-second, 24 fps film independently until a visitor selects a tab. The hand reaches for a sphere resting on limestone. The camera moves closer as the thumb and four fingers wrap around the sphere, then widens to show the wrist turning palm-up. The hand sets the sphere down and withdraws into the start of the next grasp.

Clicking or using an arrow key starts a fresh 3.5-second interval. Selecting the movement on screen holds the film in place. Selecting another movement plays forward to its pose, including the set-down and next reach when the target is on the next loop. Subsequent automatic tab changes use the same forward path. The three reference frames are 0 (Reach), 67 (Contact), and 111 (Action). A reduced-motion preference uses the corresponding WebP stills and manual tabs. The film pauses offscreen and in hidden documents.

To rebuild the shot, use the Shadow Hand model revision in `public/art/CREDITS.txt` and run the command below with the path to its `shadow_hand` directory. The generator uses Blender, FFmpeg and the same pinned Python environment as the research films.

```sh
uv run --script scripts/grasp_cycle.py --cad /path/to/mujoco_menagerie/shadow_hand
```

`src/motion.js` connects Lenis wheel scrolling to the GSAP ticker. Touch scrolling stays native. Research entries retain shared-image navigation, focus restoration, and the manipulation article’s static Shadow Hand illustration. Before a jump to a section, the scroller refreshes its position so a just-completed native scroll cannot change the destination.

After rebuilding any original film, run the following conversion from the project root. It reads the four existing MP4s under `public/art/`, preserves frame timing and writes the ink versions and grasp stills to `public/art/ink/`. The optional `--preview` flag writes sample frames to `.qa/` instead.

```sh
uv run --script scripts/ink_films.py
```


### Browser checks

Open the local production preview using the commands above.

The live scenes refuse software renderers such as SwiftShader, so a headless browser or a machine without a graphics card shows the stills. The renderer test is in `createEngraver` in `src/catch/engraver.js`. To exercise the scenes in a headless browser, override `WebGL2RenderingContext.prototype.getParameter` before the page loads so that it returns another renderer name.

1. Watch the fingertip drawing resolve into color. Verify that neither manual rendering controls nor a replay button appear. Follow Inspect the hand from About and use Explore touch sensing to reach the new study.
2. Hover and focus each research entry. Watch the two views merge and the cup lift, the gripper move the displaced cube, and the detector pattern appear before the crystal’s internal structure. Check that each picture is free of text and playback controls. On a phone, expand each thumbnail, open the article, and use Back. Check the restored row, focus and expanded illustration.
3. Navigate to Approach and watch a full loop without touching the tabs. Check the grounded sphere, slower reach, closer view at contact, full-hand grip, palm-up turn, set-down, and release. Check that tab changes every 3.5 seconds leave the film running. During Reach, click Action. Wait for the palm-up pose. Click Reasoning and check that the hand sets the sphere down before reaching Contact on the next grasp. Reselect Reasoning and check that Contact holds. Exercise Left, Right, Home, and End and check focus, underline alignment and the change in pose. Check that the film has no text overlays.
4. Enable reduced motion and reload. Check the illustrated hero, research posters, and manually selected grasp stills. The film files should stay off the network path.
5. Check mobile navigation, footer section links and article refresh. On the homepage and each article, verify that navigation stays on the current origin except for the cited papers. Inspect the homepage at 320, 390, 700, 768, 901, 1024, and 1440 CSS pixels.
6. Click the illustrated marble link immediately after scrolling the research index into view. Check the destination and both images. Drag the marble and both sliders, then use Home, End and the arrow keys. Confirm that a deeper indentation widens the highlighted arc and that the dots follow the roll.
7. Open Journal from the header. Verify the dated articles, primary sources and next links. Change the calculator to 200 jobs, 84 first-try successes and 12 recoveries. Expect 42% and 48%. Confirm that impossible totals show a validation message. Download the CSV, then check that the article text is readable with JavaScript off.
8. Scroll to the ball-catching simulation. Watch one throw run and settle. Drag the ball to throw it, then choose React with the arrow keys and throw again from the keyboard. Expect a first-grab catch in Predict and several grabs in React. With reduced motion on, choosing Throw the ball prints the whole throw as a single exposure.
9. Follow Enterprise in the header, then Start an enterprise brief. Check that the enterprise plan is selected and that the downloaded file holds all four answers. Switch the plan and check that the answers stay.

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

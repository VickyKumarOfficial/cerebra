// Newest first. Use the real publication date and change "updated" only on a substantive revision.
export const posts = [
  {
    slug: 'robot-pick-success-rate',
    share: '/art/ink/robot-pick-success-rate.jpg',
    title: 'How to measure robot pick success rate',
    date: '2026-12-21',
    topic: 'Robot evaluation',
    image: '/art/ink/manipulation.webp',
    alt: 'A robot arm carrying an orange cube to a marked spot.',
    description: 'Calculate first-pass and eventual pick success, account for retries and download a CSV trial log for a robot pick-and-place pilot.',
    intro: 'A robot delivers 96 of 100 parts. The line still misses its hourly target. How many of those parts took a second trip to the bin?',
    study: 'robot-manipulation',
    sections: [
      {
        heading: 'Decide when the job is done',
        paragraphs: [
          'A camera above the bin can confirm that a part left the pile. The receiving fixture can tell you whether the part arrived upright. Those are two different finish lines. Before a trial, write down which event counts as success and which sensor or person will verify it.',
          'For a feeder, a useful rule might be “one part seated in the fixture, within the cycle budget, with no operator help.” A double pick fails that rule even if both parts survive the lift. Decide in advance how many retries are allowed and when the clock stops.',
          'Give every requested part a job ID. Give each attempt within that job its own row. A retry consumes time, but it does not create another customer order.',
        ],
      },
      {
        heading: 'Keep two denominators straight',
        paragraphs: [
          'First-pass success is the number of jobs completed on the first attempt divided by all jobs started. Eventual success counts jobs completed within the retry policy, divided by the same number of jobs. For a per-attempt rate, divide successful attempts by all attempts, including retries.',
          'Consider an illustrative run of 100 jobs. The robot finishes 84 on the first try. It retries the other 16 once and recovers 12. First-pass success is 84%. Eventual success is 96%. Across 116 attempts, 96 succeed, or about 82.8%. Each number answers a different question.',
        ],
        tool: 'calculator',
      },
      {
        heading: 'Count the time spent recovering',
        paragraphs: [
          'Start the timer when the cell accepts the first job and stop it when the last job ends. Include resets and operator intervention during that window. Divide completed jobs by elapsed hours. In the example above, 96 completed jobs in 48 minutes would yield 120 good parts per hour.',
          'Compare that figure with the rate your downstream process actually needs. If a second attempt saves a part but starves the next station, the right change might be a faster recovery path or a different presentation tray.',
        ],
      },
      {
        heading: 'Make the next trial comparable',
        paragraphs: [
          'Repeat the same mix of parts and starting poses for each configuration. Shuffle the order and keep a separate count for each object type. A larger share of easy parts can improve the average even when the robot gets worse on every difficult part.',
          'For a shared set of everyday objects, the Yale–CMU–Berkeley benchmark includes objects with different shapes, textures and rigidity. For a production decision, also include actual parts from your line. Keep the job counts beside each rate so readers can see how much evidence supports it.',
        ],
        tool: 'log',
      },
    ],
    references: [
      ['Calli et al. • The YCB object set and benchmarking protocols', 'https://arxiv.org/abs/1502.03143'],
    ],
  },
  {
    slug: 'tactile-sensing-gripper-slip',
    share: '/art/ink/tactile-sensing-gripper-slip.jpg',
    title: 'How tactile sensors detect slip in a robot gripper',
    date: '2026-12-21',
    topic: 'Tactile sensing',
    image: '/art/optical-tip.webp',
    alt: 'An optical fingertip with its soft pad, lighting assembly and camera separated.',
    description: 'Learn how optical fingertips track contact, why a changing imprint can be misleading and how to test slip detection against an independent view.',
    intro: 'A mug can start sliding while the gripper is still closed. Inside an optical fingertip, the first clue may be a few marks moving at the edge of the contact patch.',
    study: 'robot-manipulation',
    sections: [
      {
        heading: 'What the fingertip camera sees',
        paragraphs: [
          'A soft optical sensor turns touch into an image. A small camera looks at the back of a deformable layer. As an object presses into the layer, the surface bends and the light reflected toward the camera changes. The image can reveal an edge, a ridge or the outline of a contact patch.',
          'The GelSight researchers describe how changes in that surface reveal geometry and how lateral deformation can help estimate forces. The DIGIT team took a compact version of optical sensing into a robotic hand and used tactile images to control a rolling glass marble.',
          'Press the marble into the pad below. The growing arc shows one reason that a larger patch alone cannot prove slip. The marble can make more contact without moving sideways at all.',
        ],
        tool: 'touch',
      },
      {
        heading: 'Look for motion within the patch',
        paragraphs: [
          'Imagine lifting the mug. As its weight transfers to the fingers, the soft skin stretches. A printed marker on the skin can move even if the mug sticks to that exact point. A detector that fires whenever any marker moves will report ordinary loading as slip.',
          'Instead, compare the motion near the rim of the patch with the motion near its center. Part of the surface can begin sliding while another part still sticks. A change in that pattern is a useful candidate signal. Its meaning depends on the pad, the shape of the object and the direction of loading.',
        ],
      },
      {
        heading: 'Give the detector an independent witness',
        paragraphs: [
          'For a controlled evaluation, record the object and the gripper together from the side. Track a feature on each and measure their relative motion. Use a common timestamp so you can compare that view with the fingertip images. A camera that sees only the mug may mistake the movement of the whole arm for slip.',
          'Include clean lifts, deliberate rolls and lifts where the object slides. Mark each event independently of the detector. Report missed slides, false alarms on stable lifts and how much warning the detector gave before visible displacement. State the camera frame rate because it limits the precision of that comparison.',
          'A rolling marble is a useful final challenge. Relative motion is the goal in that task. A controller that tightens its grasp every time it sees motion could prevent the very behavior it was trained to produce.',
        ],
      },
    ],
    references: [
      ['Yuan, Dong and Adelson • GelSight and the measurement of geometry and force', 'https://doi.org/10.3390/s17122762'],
      ['Lambeta et al. • DIGIT and in-hand manipulation', 'https://arxiv.org/abs/2005.14679'],
    ],
  },
  {
    slug: 'world-models-in-robotics',
    share: '/art/ink/world-models-in-robotics.jpg',
    title: 'What is a world model in robotics?',
    date: '2026-12-21',
    topic: 'World models',
    image: '/art/ink/world-models.webp',
    alt: 'A camera watching a gripper approach a striped cup.',
    description: 'A cup hidden behind a gripper illustrates how a robot world model predicts the effects of actions and how to compare it with a simple baseline.',
    intro: 'The last clear camera frame shows a cup on the bench. The next frame shows the back of a gripper. Is the cup still on the bench, in the hand, or falling?',
    study: 'unified-world-models',
    sections: [
      {
        heading: 'A prediction that depends on an action',
        paragraphs: [
          'A robot world model predicts how a scene or the robot’s own state may change when it takes an action. In the cup example, the important difference between two futures might be whether the fingers closed before the wrist rose.',
          'An object detector can locate a visible cup. A world model can use a sequence of observations and commands to predict where the cup might be after the hand blocks the camera. A policy then chooses what to do. A single system can combine all three jobs, but each needs a different test.',
        ],
      },
      {
        heading: 'What to keep from the last clear frame',
        paragraphs: [
          'For this task the model might benefit from the position of the rim, the gap between the fingers and the recent motion of the wrist. It could also use a signal that the fingers met resistance. The color of a logo printed on the cup may matter far less.',
          'Researchers often use a compact internal representation called a latent state. In PlaNet, an agent learns dynamics from images and plans in this smaller space. Dreamer uses imagined sequences in a learned model to train behavior. These are two ways to use predictions, with different work happening during training and action selection.',
          'When contact is ambiguous, a single confident position can be misleading. If the cup might still be on the table, another camera angle may be more valuable than a longer prediction.',
        ],
      },
      {
        heading: 'Test what happens behind the hand',
        paragraphs: [
          'Record the same pickup from two synchronized cameras. Give the model the front view and reserve the side view for scoring. Mark the moment the rim disappears, the moment it becomes visible again and where it actually reappears.',
          'First try two simple rules. One keeps the cup at its last visible position. The other moves it with the gripper. A test made entirely of successful lifts flatters the second rule. Include missed grasps, brief contacts and slips so both rules can be wrong.',
          'Compare position error at reappearance for each outcome. Then measure the decision you care about, such as how often the robot starts a transfer with an empty hand. Better position estimates are useful only if they arrive early enough to affect that decision.',
        ],
      },
    ],
    references: [
      ['Hafner et al. • Learning latent dynamics for planning from pixels', 'https://arxiv.org/abs/1811.04551'],
      ['Hafner et al. • Dream to control', 'https://arxiv.org/abs/1912.01603'],
    ],
  },
  {
    slug: 'sim-to-real-robot-grasping',
    share: '/art/ink/sim-to-real-robot-grasping.jpg',
    title: 'Why robot grasps fail after simulation',
    date: '2026-12-21',
    topic: 'Sim-to-real transfer',
    image: '/art/marble-grip.webp',
    alt: 'A mechanical gripper touching an orange sphere.',
    description: 'Diagnose a sim-to-real gap in robot grasping by comparing camera alignment, command timing and contact behavior at the first point of failure.',
    intro: 'The simulator shows a clean lift. On the bench the fingers close on air. Before changing the policy, find the first moment when the two runs disagree.',
    study: 'robot-manipulation',
    sections: [
      {
        heading: 'Compare the approach before contact',
        paragraphs: [
          'Start with a stationary part at a known position. Compare the estimated center with an independent measurement in the robot’s coordinate frame. Repeat at the corners of the workspace. A fixed offset across the bench suggests a different problem from an error that grows toward the edges.',
          'Use the same reference point in both systems. If the simulator reports the flange position while the real controller reports the midpoint between the fingertips, a change in wrist orientation can look like a changing error in the camera.',
        ],
      },
      {
        heading: 'Put a clock on the moving part',
        paragraphs: [
          'When stationary picks work and moving picks miss, compare the time of image capture with the time the controller uses the estimate. The image can be accurate and already out of date.',
          'For example, a part traveling at 0.25 meters per second moves 20 millimeters during an 80 millisecond delay. That is enough to miss a narrow part even with perfect localization at capture time. This calculation assumes constant speed and no motion compensation.',
          'Repeat the test at a lower speed and compare the direction of the miss. An error that shrinks with speed is evidence worth investigating. Check timestamp alignment before treating it as proof of controller latency.',
        ],
      },
      {
        heading: 'Separate contact from perception',
        paragraphs: [
          'If the fingers arrive together but the part shifts during closure, compare the real and simulated jaw gaps, surface materials and object mass. Record the first point of contact and the first movement of the part. Those two events can reveal an asymmetric grip that a final pass or fail label hides.',
          'Tobin and colleagues varied the appearance of simulated scenes to transfer object localization to real images. Peng and colleagues varied simulated dynamics for a robotic pushing task. Those studies address different sources of mismatch. Use the failure you observed to decide which variation to investigate.',
        ],
      },
      {
        heading: 'Reserve a final set of trials',
        paragraphs: [
          'Keep some objects, poses or speeds out of the tuning process. Once you change the simulator or the policy, repeat the original cases and the reserved cases under the same scoring rules. Report them separately. A fix that works only on the examples used to find it still leaves an open question about transfer.',
        ],
      },
    ],
    references: [
      ['Tobin et al. • Domain randomization for visual transfer', 'https://arxiv.org/abs/1703.06907'],
      ['Peng et al. • Sim-to-real transfer with dynamics randomization', 'https://arxiv.org/abs/1710.06537'],
    ],
  },
]

export const postPath = (post) => '/blog/' + post.slug + '/'

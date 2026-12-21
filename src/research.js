export const research = [
  {
    slug: 'unified-world-models',
    summary: 'How can a robot connect words with sight and touch? Explore how world models represent a changing scene and guide the next action.',
    title: 'Unified world models',
    field: 'Model architecture',
    image: '/art/ink/world-models.webp',
    film: '/art/ink/world-models.mp4',
    filmCaption:
      'The robot combines what its camera sees with the position of its gripper to pick up the cup.',
    alt: 'A camera faces a striped cup as a gripper approaches from above.',
    description:
      'Bringing language, body state, and a changing world into one model.',
    question: 'How can a robot connect what it hears to what it feels?',
    paragraphs: [
      'An instruction like “lift the cup” has a different meaning when the cup is already in the robot’s hand. To choose its next movement, the system needs the instruction, the scene, and the position of its own fingers.',
      'Our research brings these signals into a shared representation. The model takes in language, body state, and a three-dimensional world that changes over time. The same model supports both deliberate reasoning and fast physical responses.',
    ],
    focus:
      'A shared representation for vision, audio, touch, language, and body sensation.',
    caption:
      'To follow “lift the cup,” the robot needs the cup and its own gripper in the same view of the world.',
  },
  {
    slug: 'robot-manipulation',
    summary: 'Explore how robots adapt a grasp when an object moves, how contact changes a pick and which tests reveal whether a learned action transfers.',
    title: 'Robot manipulation',
    field: 'Sensorimotor learning',
    image: '/art/ink/manipulation.webp',
    film: '/art/ink/manipulation.mp4',
    filmCaption:
      'When the cube shifts, the gripper follows it and places it on the target.',
    alt: 'An articulated robot arm holds an orange cube above a landing spot.',
    description:
      'Learning how contact and motion change the world around a robot.',
    question:
      'What happens when a familiar movement meets an unfamiliar object?',
    paragraphs: [
      'Reaching for an object involves more than finding its position. A robot must account for the pose of its own body, how its fingers meet the surface, and where the object moves after contact.',
      'The lab studies manipulation and humanoid motion tracking with a unified model. Evaluations include LIBERO-Plus and LIBERO-PRO, alongside tasks that combine physical manipulation with reasoning about an unfamiliar problem.',
    ],
    focus:
      'How well a learned action transfers when objects, scenes, and instructions change.',
    caption:
      'A pick-and-place trial tests how the arm responds when the cube moves.',
  },
  {
    slug: 'scientific-discovery',
    summary: 'Explore how a robot might choose an experiment, use X-ray diffraction to reason about crystal structure and revise its predictions.',
    title: 'Scientific discovery',
    field: 'Physical reasoning',
    image: '/art/ink/discovery.webp',
    film: '/art/ink/discovery.mp4',
    filmCaption:
      'A crystal scatters X-rays into a pattern that helps reveal how its atoms are arranged.',
    alt: 'A beam strikes a crystal. Scattered rays leave a pattern of dots on a detector.',
    description:
      'Investigating how embodied models reason about physical phenomena.',
    question:
      'Can a model carry its physical intuition into a scientific problem?',
    paragraphs: [
      'The lab explores whether the same model that controls movement can reason about a physical system. One line of work studies X-ray diffraction, where measured patterns offer clues about the structure of a material.',
      'This raises a broader question about discovery. Can a model propose a useful explanation, choose an experiment, and revise its reasoning in light of what it observes? Evaluating that kind of creativity is a continuing research goal.',
    ],
    focus:
      'Reasoning across materials, experimental observations, and physical interaction.',
    caption:
      'Illustration of X-ray diffraction. The spots on the detector carry clues about the spacing and arrangement of atoms.',
  },
]

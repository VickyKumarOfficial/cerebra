export const labLinks = {
  contact: 'https://www.nutationresearch.com/contact.html',
  profile: 'https://www.ycombinator.com/companies/nutation-research',
  founder: 'https://www.ycombinator.com/founders/3982901-shiva-mudide',
  linkedIn: 'https://www.linkedin.com/company/nutation-research/',
  essay: 'https://www.nutationresearch.com/blog-flailing-fish.html',
}

export const research = [
  {
    slug: 'unified-world-models',
    title: 'Unified world models',
    field: 'Model architecture',
    image: '/art/world-models.webp',
    film: '/art/world-models.mp4',
    filmCaption:
      'The camera locates the cup. Joint sensors locate the gripper. A world model combines both to guide the lift.',
    alt: 'A robotic gripper holds a ceramic cup just above the table.',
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
    title: 'Robot manipulation',
    field: 'Sensorimotor learning',
    image: '/art/manipulation.webp',
    film: '/art/manipulation.mp4',
    filmCaption:
      'The cube moves and turns. Each outline marks an earlier pose.',
    alt: 'Successive poses of an orange cube trace a curved path through space.',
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
      'A sequence of object poses illustrates translation and rotation during manipulation.',
  },
  {
    slug: 'scientific-discovery',
    title: 'Scientific discovery',
    field: 'Physical reasoning',
    image: '/art/discovery.webp',
    film: '/art/discovery.mp4',
    filmCaption:
      'A scan reveals peaks. Taller peaks indicate stronger signals in this illustrative field.',
    alt: 'A green, finely meshed surface rises into a cluster of peaks.',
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
      'Illustrative intensity peaks. This graphic is a conceptual study, not experimental data.',
  },
]

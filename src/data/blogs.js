// Temporary mock data for Phase 01 (frontend-only).
// Shape follows spec §5: { id, title, slug, excerpt, content, category,
// author: { id, name }, createdAt, updatedAt } plus display-only
// extras (cover, tags). Replaced by API responses in Phase 07.
export const categories = ['All', 'Technology', 'Design', 'Development', 'Lifestyle', 'Productivity'];

export const seedBlogs = [
  {
    id: 'blog-quiet-art-of-building-software',
    title: 'The Quiet Art of Building Software That Lasts',
    slug: 'the-quiet-art-of-building-software-that-lasts',
    excerpt:
      'Great products are not built in a rush. They are shaped slowly, through small honest decisions repeated every day.',
    content: `Software that lasts is rarely the software that shipped fastest. It is the software that was cared for — renamed kindly, refactored patiently, and tested honestly when nobody was watching.

Most teams do not fail because they lacked talent. They fail because they treated every deadline as an emergency and every shortcut as permanent. The codebase remembers. So do the users.

Start smaller than you think. Ship one thing that works end to end. Then improve the worst edge, not the shiniest feature. Maintenance is not the tax you pay after building; maintenance is the building.

The tools will change. React today, something else tomorrow. What does not change is the discipline of making the next change easy. Name things after what they mean. Delete code you no longer believe in. Write the test you wish someone had written for you.

Longevity is not glamorous, which is exactly why it works.`,
    author: { id: 'seed-aarav-mehta', name: 'Aarav Mehta' },
    category: 'Development',
    cover: 'https://picsum.photos/seed/blogspace-code/1200/800',
    createdAt: '2026-11-28T09:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
    tags: ['craft', 'engineering', 'teams'],
  },
  {
    id: 'blog-design-is-a-conversation',
    title: 'Design Is a Conversation, Not a Decoration',
    slug: 'design-is-a-conversation-not-a-decoration',
    excerpt:
      'When a layout stops telling you what to do next, it is not minimal — it is silent. Good design keeps talking, gently.',
    content: `People often describe good design as "clean". But clean only means nothing is in the way. Great design goes one step further: it guides you.

Hierarchy is a conversation. The headline speaks first, the supporting text answers, and the button asks the question. When everything shouts at the same volume, nobody is heard.

Whitespace is not empty. It is the pause between sentences. Remove the pauses and the reader runs out of breath; remove the sentences and there is nothing worth pausing for.

Before reaching for a new font or a trendy gradient, ask a plainer question: what should the reader notice first, and what should happen next? Nine times out of ten, the design fixes itself once the answer is clear.`,
    author: { id: 'seed-sara-khan', name: 'Sara Khan' },
    category: 'Design',
    cover: 'https://picsum.photos/seed/blogspace-design/1200/800',
    createdAt: '2026-11-20T09:00:00.000Z',
    updatedAt: '2026-11-20T09:00:00.000Z',
    tags: ['ui', 'ux', 'typography'],
  },
  {
    id: 'blog-ai-tools-changed-my-workflow',
    title: 'AI Tools Changed My Workflow. Here Is What Actually Stuck.',
    slug: 'ai-tools-changed-my-workflow-here-is-what-actually-stuck',
    excerpt:
      'After six months of experimenting with every AI tool that launched on a Tuesday, three habits survived. The rest was noise.',
    content: `I have tried the agents, the copilots, the summarizers, and the tools that promise to write the whole app while you make coffee. Most of it was theatre.

What stuck was boring, which is how you know it matters. First: using AI to draft the boring first version of anything — an email, a test case, a README outline. Second: asking it to explain code I inherited instead of pretending I understood it. Third: letting it argue with my plan before I write a single line.

What did not stick: generating final answers and shipping them unverified. The gap between "sounds right" and "is right" is where your users live.

The tool did not make me faster at thinking. It made me faster at starting. And starting, it turns out, was most of the battle all along.`,
    author: { id: 'seed-dev-patel', name: 'Dev Patel' },
    category: 'Technology',
    cover: 'https://picsum.photos/seed/blogspace-ai/1200/800',
    createdAt: '2026-11-12T09:00:00.000Z',
    updatedAt: '2026-11-12T09:00:00.000Z',
    tags: ['ai', 'workflow', 'tools'],
  },
  {
    id: 'blog-morning-routine',
    title: 'A Morning Routine for People Who Hate Morning Routines',
    slug: 'a-morning-routine-for-people-who-hate-morning-routines',
    excerpt:
      'No ice baths. No 4 a.m. alarms. Just three small anchors that make the rest of the day noticeably easier.',
    content: `Every productivity guru wants you awake before the sun, journaling by candlelight. If that works for them, wonderful. For the rest of us, there is a smaller door.

Anchor one: light before phone. Open the curtains before you open a single app. Anchor two: write three lines — not pages, lines — about what today is actually for. Anchor three: move for five minutes. Walk, stretch, make tea slowly. The body votes early; listen to it.

None of this is impressive. That is the point. A routine you actually keep beats a heroic routine you abandon by Thursday.

The goal was never a perfect morning. It is a morning with fewer decisions in it, so your willpower is still fresh when the real day begins.`,
    author: { id: 'seed-mia-chen', name: 'Mia Chen' },
    category: 'Lifestyle',
    cover: 'https://picsum.photos/seed/blogspace-morning/1200/800',
    createdAt: '2026-11-04T09:00:00.000Z',
    updatedAt: '2026-11-04T09:00:00.000Z',
    tags: ['habits', 'morning', 'focus'],
  },
  {
    id: 'blog-deep-work-open-office',
    title: 'Deep Work in an Open Office: A Field Guide',
    slug: 'deep-work-in-an-open-office-a-field-guide',
    excerpt:
      'You cannot control the noise, but you can control the signals. Here is the system I use to protect two uninterrupted hours a day.',
    content: `An open office is a wonderful place to collaborate and a terrible place to think. Both things are true, and pretending otherwise wastes everyone's time.

My system has three parts. First, the visible signal: headphones on, calendar blocked, and a short message in chat saying when I will resurface. People respect a stated return time far more than a closed door.

Second, the soft start: I keep a running list of "next small step" for whatever I am building, so re-entry after an interruption takes thirty seconds instead of thirty minutes.

Third, the hard stop. Focus borrowed from the evening is focus stolen from tomorrow. I stop at a fixed time whether the work feels finished or not.

Deep work is not about silence. It is about agreements — with your team, and with yourself.`,
    author: { id: 'seed-jonas-weber', name: 'Jonas Weber' },
    category: 'Productivity',
    cover: 'https://picsum.photos/seed/blogspace-focus/1200/800',
    createdAt: '2026-10-26T09:00:00.000Z',
    updatedAt: '2026-10-26T09:00:00.000Z',
    tags: ['focus', 'work', 'deep-work'],
  },
  {
    id: 'blog-react-in-2026',
    title: 'React in 2026: What I Wish I Knew Before My First Real Project',
    slug: 'react-in-2026-what-i-wish-i-knew-before-my-first-real-project',
    excerpt:
      'Components are easy. Knowing where state lives, when to fetch, and what to delete — that is the real curriculum.',
    content: `Every tutorial makes React look like Lego: snap the components together and ship. Then a real project arrives, with real data, real deadlines, and state living in seventeen places at once.

Here is what I wish someone had told me. One: keep state as close to where it is used as possible, and lift it only when two siblings truly need it. Two: fetch data at the route or page level, not inside leaf components that render forty times. Three: a component longer than a screen is probably two components wearing a trench coat.

Four, and most important: delete early. Every abstraction you keep "just in case" is a tax you pay on every future change.

The framework is the easy part. The craft is judgment — and judgment only comes from shipping, breaking, and carefully fixing real things.`,
    author: { id: 'seed-priya-nair', name: 'Priya Nair' },
    category: 'Technology',
    cover: 'https://picsum.photos/seed/blogspace-react/1200/800',
    createdAt: '2026-10-18T09:00:00.000Z',
    updatedAt: '2026-10-18T09:00:00.000Z',
    tags: ['react', 'frontend', 'lessons'],
  },
];

// Fixture content for the prototype. Each topic carries the feedback that would
// otherwise come back from transcription plus an LLM, so the design can be
// judged without any API calls.

export const TOPICS = [
  {
    id: 'day-off',
    category: 'Everyday',
    difficulty: 'Comfortable',
    question: 'What does your ideal day off look like?',
    feedback: {
      strengths: [
        'You clearly explained your weekend plans.',
        'You used sequencing words like first, then, finally.',
      ],
      improvements: [
        { said: 'I am agree with this.', natural: 'I agree with this.' },
        {
          said: 'Yesterday I go to the beach.',
          natural: 'Yesterday I went to the beach.',
        },
        {
          said: 'I am very like to sleep late.',
          natural: 'I really like sleeping in.',
        },
      ],
      vocabulary: ['unwind', 'catch up with friends', 'make the most of the day'],
      modelAnswer:
        "A good day off starts slowly. I'll unwind with a coffee, then catch up with friends at the beach. Nothing too planned, I just like to make the most of the day.",
    },
  },
  {
    id: 'weekend',
    category: 'Everyday',
    difficulty: 'Comfortable',
    question: 'What did you get up to on the weekend?',
    feedback: {
      strengths: [
        'You answered in a relaxed, conversational way.',
        'You gave a specific example instead of a one-word answer.',
      ],
      improvements: [
        {
          said: 'I was very tired for the long week.',
          natural: 'I was pretty knackered after a long week.',
        },
        {
          said: 'We did a barbecue in the park.',
          natural: 'We had a barbie in the park.',
        },
        {
          said: 'The weather was so much hot.',
          natural: 'The weather was really hot.',
        },
      ],
      vocabulary: ['have a barbie', 'take it easy', 'flat out'],
      modelAnswer:
        "Not much, honestly. I was flat out at work all week, so I took it easy. We had a barbie in the park on Sunday, which was lovely.",
    },
  },
  {
    id: 'tv-shows',
    category: 'Entertainment',
    difficulty: 'Comfortable',
    question: 'What are your top three TV shows right now?',
    feedback: {
      strengths: [
        'You gave a reason for each choice, not just a list.',
        'Your pacing stayed steady the whole way through.',
      ],
      improvements: [
        {
          said: 'This show is very interesting for me.',
          natural: 'I find this show really interesting.',
        },
        {
          said: 'I am watching it since two months.',
          natural: "I've been watching it for two months.",
        },
      ],
      vocabulary: ['binge-watch', 'hooked on', 'a bit of a slow burn'],
      modelAnswer:
        "I'm hooked on a crime series at the moment. It's a bit of a slow burn, but I ended up binge-watching the whole season in a weekend.",
    },
  },
  {
    id: 'new-city',
    category: 'Travel',
    difficulty: 'Stretch',
    question: 'How do you settle into a new city?',
    feedback: {
      strengths: [
        'You organised your answer into clear stages.',
        'You used a personal story to make the point land.',
      ],
      improvements: [
        {
          said: 'I must to find the local shops first.',
          natural: 'I have to find the local shops first.',
        },
        {
          said: 'It was difficult for making friends.',
          natural: 'It was hard to make friends.',
        },
      ],
      vocabulary: ['find your feet', 'get your bearings', 'a local haunt'],
      modelAnswer:
        "I give myself a couple of weeks to get my bearings. Once I've found a local haunt for coffee, I start to find my feet pretty quickly.",
    },
  },
  {
    id: 'work-week',
    category: 'Work',
    difficulty: 'Comfortable',
    question: 'How has your week at work been going?',
    feedback: {
      strengths: [
        'You kept the tone friendly and professional.',
        'You avoided long pauses between ideas.',
      ],
      improvements: [
        {
          said: 'I have much works this week.',
          natural: "I've got a lot on this week.",
        },
        {
          said: 'We will discuss about the project.',
          natural: "We'll discuss the project.",
        },
      ],
      vocabulary: ['have a lot on', 'touch base', 'wrap up'],
      modelAnswer:
        "Busy, but good. I've got a lot on before Friday, so I'm hoping to wrap up the report and touch base with the team early next week.",
    },
  },
  {
    id: 'perfect-meal',
    category: 'Hypothetical',
    difficulty: 'Stretch',
    question: 'If you could only eat one meal for a month, what would it be?',
    feedback: {
      strengths: [
        'You committed to an opinion straight away.',
        'You added humour, which keeps small talk flowing.',
      ],
      improvements: [
        {
          said: 'I will choose the pasta because is delicious.',
          natural: "I'd choose pasta because it's delicious.",
        },
        {
          said: 'I am liking spicy food very much.',
          natural: 'I really like spicy food.',
        },
      ],
      vocabulary: ['I reckon', 'go-to meal', 'never get sick of it'],
      modelAnswer:
        "I reckon it'd have to be a good laksa. That's my go-to meal, and honestly I never get sick of it.",
    },
  },
]

export const ALL_TOPICS = 'All topics'

export const CATEGORIES = [...new Set(TOPICS.map((t) => t.category))].sort()

export function topicsForCategory(category) {
  if (category === ALL_TOPICS) return TOPICS
  return TOPICS.filter((t) => t.category === category)
}

export function pickTopic(category, { excludeId, sequentialIndex = 0 } = {}) {
  const pool = topicsForCategory(category)
  if (category === ALL_TOPICS) {
    const idx = sequentialIndex % pool.length
    return { topic: pool[idx], nextIndex: idx + 1 }
  }
  const candidates = excludeId ? pool.filter((t) => t.id !== excludeId) : pool
  const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0]
  return { topic: pick }
}

export const REPORTS_SUMMARY = {
  sessionsThisWeek: 3,
  streak: 5,
  minutes: 12,
}

export const RECENT_SESSIONS = [
  {
    topicId: 'work-week',
    question: 'How has your week at work been going?',
    category: 'Work',
    when: 'Today',
  },
  {
    topicId: 'weekend',
    question: 'What did you get up to on the weekend?',
    category: 'Everyday',
    when: 'Yesterday',
  },
  {
    topicId: 'tv-shows',
    question: 'What are your top three TV shows right now?',
    category: 'Entertainment',
    when: '3 days ago',
  },
  {
    topicId: 'day-off',
    question: 'What does your ideal day off look like?',
    category: 'Everyday',
    when: 'Last week',
  },
]

export const PROFILE = {
  name: 'Fernanda Miranda',
  initials: 'FM',
  goal: 'Practising for work meetings',
}

export const PROFILE_SETTINGS = [
  { id: 'notifications', label: 'Practice reminders', note: 'Coming soon' },
  { id: 'accent', label: 'Accent preference', note: 'Australian English' },
  { id: 'account', label: 'Account & sign-in', note: 'Coming soon' },
]

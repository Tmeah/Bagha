// Learning path. Each unit ends with a conversation that uses phrases just learned.
// In a conversation, 'them' lines are heard, 'you' lines are answered by picking the right reply.
// Do not invent new phrases here — only rearrange ids that already exist in phrases.js.

const chat = (t, who, lines) => ({
  t,
  kind: 'chat',
  who,
  lines,
  ids: [...new Set(lines.map((l) => l[1]))],
});

export const UNITS = {
  kids: [
    {
      t: 'Hello!',
      items: [
        { t: 'Saying hello', ids: ['k1', 'k2', 'k3', 'k4'] },
        { t: 'Little chats', ids: ['k5', 'k6', 'k7', 'k8'] },
        chat('Say hello to Nani', 'Nani', [
          ['them', 'k1'],
          ['you', 'k2'],
          ['them', 'k5'],
          ['you', 'k6'],
          ['you', 'k3'],
          ['them', 'k4'],
          ['you', 'k7'],
        ]),
      ],
    },
    {
      t: 'My family',
      items: [
        { t: 'My family', ids: ['k9', 'k10', 'k11', 'k12'] },
        { t: 'Dinner time', ids: ['k13', 'k14', 'k15', 'k16'] },
        chat('Dinner at Nani’s', 'Nani', [
          ['them', 'k19'],
          ['you', 'k8'],
          ['them', 'k20'],
          ['you', 'k15'],
          ['them', 'k13'],
          ['you', 'k16'],
          ['you', 'k14'],
        ]),
      ],
    },
    {
      t: 'Home',
      items: [
        { t: 'Bedtime', ids: ['k17', 'k18', 'k19', 'k20'] },
        chat('Goodnight, Nani', 'Nani', [
          ['them', 'k1'],
          ['you', 'k17'],
          ['them', 'k18'],
          ['you', 'k18'],
          ['you', 'k7'],
        ]),
      ],
    },
  ],
  adults: [
    {
      t: 'Meeting the family',
      items: [
        { t: 'Meeting the in-laws', ids: ['a1', 'a2', 'a4', 'a5'] },
        { t: 'Keeping up on the phone', ids: ['a6', 'a7', 'a8', 'a14'] },
        chat('Nani on the phone', 'Nani', [
          ['them', 'a1'],
          ['you', 'k4'],
          ['them', 'a2'],
          ['you', 'k6'],
          ['you', 'a8'],
          ['you', 'a7'],
          ['you', 'k7'],
        ]),
      ],
    },
    {
      t: 'Food and family',
      items: [
        { t: 'At the dinner table', ids: ['a9', 'a10', 'a11', 'a12'] },
        { t: 'Chatting with family', ids: ['a15', 'a16', 'a17', 'a19'] },
        chat('Dinner with the in-laws', 'Aunty', [
          ['them', 'a9'],
          ['you', 'a10'],
          ['you', 'a11'],
          ['them', 'k13'],
          ['you', 'a12'],
          ['you', 'a15'],
          ['you', 'k7'],
        ]),
      ],
    },
  ],
};

export const LESSONS = {};
for (const tr of Object.keys(UNITS)) {
  LESSONS[tr] = UNITS[tr].flatMap((u, ui) => u.items.map((it) => Object.assign({ unit: ui }, it)));
}

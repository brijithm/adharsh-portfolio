// Placeholder identity content. Do not treat as real.
export const editor = {
  name: 'Editor Name',
  role: 'Creative role',
  statement: 'One-line identity statement.',
  // Rows shown inside the identity card (label / value)
  details: [
    { label: 'Field 01', value: 'Value' },
    { label: 'Field 02', value: 'Value' },
    { label: 'Field 03', value: 'Value' },
  ],
  // Hero "opening details"
  hero: {
    eyebrow: 'Video Editor',
    headline: 'Headline goes here.',
    intro:
      'Placeholder introduction. Replace with the editor’s opening details when they are confirmed.',
    facts: [
      { label: 'Label 01', value: 'Value' },
      { label: 'Label 02', value: 'Value' },
      { label: 'Label 03', value: 'Value' },
    ],
  },
  // Biography blocks (the panel is tall on purpose so the card can stick)
  biography: [1, 2, 3, 4, 5, 6].map((n) => ({
    heading: `Biography heading ${n}`,
    body:
      'Placeholder biography text. This panel is intentionally tall so the identity card stays sticky while it scrolls. Replace with the real biography later.',
  })),
};

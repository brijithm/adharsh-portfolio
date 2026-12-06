// ---------------------------------------------------------------------------
// Contact links configuration — update with real handles when ready to publish
// ---------------------------------------------------------------------------
export const INSTAGRAM_PROFILE_URL = '';
export const CONTACT_GMAIL_ADDRESS = '';

// Service options grounded strictly in existing portfolio skills and highlights
export const BRIEF_SERVICES = [
  { id: 'video-editing', label: 'Video Editing', phrase: 'video editing' },
  { id: 'reels-short-form', label: 'Reels & Short-form Content', phrase: 'reels and short-form content' },
  { id: 'motion-graphics', label: 'Motion Graphics', phrase: 'motion graphics' },
  { id: 'commercial-promo', label: 'Commercial / Promotional Videos', phrase: 'a commercial or promotional video' },
  { id: 'creative-content', label: 'Creative Content', phrase: 'creative content' },
  { id: 'something-else', label: 'Something Else', phrase: 'a custom video project' },
];

export const BRIEF_TIMELINES = [
  { id: 'this-week', label: 'This week', phrase: 'this week' },
  { id: 'this-month', label: 'This month', phrase: 'this month' },
  { id: 'flexible', label: 'Flexible', phrase: 'on a flexible timeline' },
];

export const contact = {
  heading: "LET'S TRIM, SHALL WE?",
  supportingLine: "Got a story worth telling? Let's bring it to life.",
  ideaPlaceholder: 'Tell me about your footage, vision, references, preferred style, and what you have in mind...',
  email: CONTACT_GMAIL_ADDRESS || null,
  instagramUrl: INSTAGRAM_PROFILE_URL || null,
  socials: [
    { label: 'Instagram', url: INSTAGRAM_PROFILE_URL || null },
    { label: 'Gmail', url: CONTACT_GMAIL_ADDRESS ? `mailto:${CONTACT_GMAIL_ADDRESS}` : null, display: CONTACT_GMAIL_ADDRESS || null },
  ],
};

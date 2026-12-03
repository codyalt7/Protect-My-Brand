// Ad angles for the individuals lander (/lp/page-one). One page per problem a
// person searches for, so each ad group lands on a headline that names that
// problem (message match). Competitor research, 2 Dec 2026: the advertisers that
// spend most (Reputation911, Reputation Pros, Undoxxed) split their ads and pages
// by problem: court records, news articles, professions.
//
// Only the top of the page and the order of a few items change; the body,
// claims and prices are shared (src/components/PageOneLander.astro). Every line
// here must stay true for that problem: court and government records are pushed
// down, not deleted; publishers decide on news; nothing promises a removal.

export type IdentifyKey = 'meeting' | 'mugshot' | 'news' | 'anonymous' | 'namesake' | 'lawsuit' | 'investors' | 'practice';

export interface Angle {
  /** URL: /lp/page-one for the default, /lp/page-one/<slug> for the others. */
  slug: string;
  eyebrow: string;
  h1: string;
  lede: string;
  metaTitle: string;
  metaDescription: string;
  /** Moments listed under "You already know which result it is.", in order. */
  identify: IdentifyKey[];
  /** FAQ question shown first. */
  faqFirst?: string;
  /** Closing call to action. */
  closing: string;
}

const NO_CALL = 'Free, usually in under 10 minutes. No sales call.';

export const DEFAULT_ANGLE: Angle = {
  slug: '',
  eyebrow: 'Free audit for individuals',
  h1: 'One bad result on page one. Now AI repeats it.',
  lede: 'AI answers about people are written from page one. See what Google and ChatGPT say about you, which results are really yours, and which can come down. Free, by email, usually in under 10 minutes.',
  metaTitle: 'What Page One and AI Say About You | Protect My Brand',
  metaDescription: 'AI assistants now describe people from page one. See what Google and AI say about your name, what is really yours, and what can come down. Free audit.',
  identify: ['meeting', 'mugshot', 'news', 'anonymous', 'namesake'],
  closing: 'See what page one, and AI, say about you.',
};

export const ANGLES: Angle[] = [
  {
    slug: 'lawsuit',
    eyebrow: 'Free audit: lawsuits and court records',
    h1: 'A lawsuit shows up when people search your name. See what can be done.',
    lede: `Most court records can’t be deleted, but they can be pushed off page one. See which results can come down, and what ChatGPT says about you. ${NO_CALL}`,
    metaTitle: 'Lawsuit or Court Record on Google? | Protect My Brand',
    metaDescription: 'A lawsuit or court record shows up for your name. See what can be removed, what can only be pushed down, and what AI says about it. Free private audit.',
    identify: ['lawsuit', 'meeting', 'news', 'namesake', 'anonymous'],
    faqFirst: 'Can you actually remove it?',
    closing: 'See what a search for your name shows, and what can be done.',
  },
  {
    slug: 'news',
    eyebrow: 'Free audit: news articles',
    h1: 'An old news story still sits under your name. See what can be done.',
    lede: `Some publishers update or take down old stories; the rest have to be outranked. See which kind yours is, and what ChatGPT repeats from it. ${NO_CALL}`,
    metaTitle: 'Old News Article Under Your Name? | Protect My Brand',
    metaDescription: 'An old news story still ranks for your name. See whether it can be updated or removed, or has to be pushed down, and what AI repeats from it. Free audit.',
    identify: ['news', 'meeting', 'lawsuit', 'namesake', 'anonymous'],
    faqFirst: 'Can a news article be removed for good, not just hidden?',
    closing: 'See what your name shows today, and what can be done.',
  },
  {
    slug: 'mugshot',
    eyebrow: 'Free audit: mugshots and arrest records',
    h1: 'Charges dropped. Mugshot still first. See what can come down.',
    lede: `Many mugshot sites remove a photo on request, and in Florida and California they can’t charge you for it. See what can come down. ${NO_CALL}`,
    metaTitle: 'Mugshot Still Showing on Google? | Protect My Brand',
    metaDescription: 'Charges dropped but the mugshot is still first for your name? See which results can come down, which have to be pushed down, and what AI says. Free audit.',
    identify: ['mugshot', 'meeting', 'news', 'namesake', 'anonymous'],
    faqFirst: 'My charges were dismissed. Why is the mugshot still up?',
    closing: 'See what can come down, free and private.',
  },
  {
    slug: 'executive',
    eyebrow: 'Free audit: founders and executives',
    h1: 'Investors and partners search your name first. See what they find.',
    lede: `Before a deal or a hire, people search your name and ask AI about you. See exactly what they find, and what can come down. ${NO_CALL}`,
    metaTitle: 'What Investors Find When They Search You | Protect My Brand',
    metaDescription: 'Investors, partners and hires search your name and ask AI about you. See exactly what they find, what is really yours, and what can come down. Free audit.',
    identify: ['investors', 'lawsuit', 'news', 'namesake', 'anonymous'],
    faqFirst: 'Can you fix what ChatGPT or Google’s AI says about me?',
    closing: 'See what they see before your next meeting.',
  },
  {
    slug: 'professional',
    eyebrow: 'Free audit: doctors, lawyers and advisors',
    h1: 'Clients search your name before they call. See what they find.',
    lede: `One complaint or bad review can sit beside your practice on page one, and AI answers repeat it. See what clients see, and what can come down. ${NO_CALL}`,
    metaTitle: 'What Clients Find When They Search You | Protect My Brand',
    metaDescription: 'Patients and clients search your name before they call. See what Google and AI show them, what is really yours, and what can come down. Free private audit.',
    identify: ['practice', 'anonymous', 'news', 'lawsuit', 'namesake'],
    faqFirst: 'Will contacting you make it more visible?',
    closing: 'See what clients see, free and private.',
  },
];

export const IDENTIFY: Record<IdentifyKey, string> = {
  meeting: 'Before an interview or a client meeting, wondering if they have already seen it.',
  mugshot: 'When the charges were dismissed, but the mugshot is still the first thing that comes up.',
  news: 'When a news story from years ago still sits under your name.',
  anonymous: 'When something untrue was posted anonymously, and the site will not take it down.',
  namesake: 'When it is not even you: someone else with your name, and people ask anyway.',
  lawsuit: 'When a lawsuit, even one you won or settled, is the first thing people find.',
  investors: 'Before a raise, a deal or a board seat, when you know they will search you.',
  practice: 'When a complaint post or one bad review sits next to your practice on page one.',
};

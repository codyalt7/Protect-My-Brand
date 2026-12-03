// Ad angles for the individuals lander (/lp/page-one). One page per problem a
// person searches for, so each ad group lands on a headline that names that
// problem (message match). Competitor research, 2 Dec 2026: the advertisers that
// spend most (Reputation911, Reputation Pros, Undoxxed) split their ads and pages
// by problem: court records, news articles, professions.
//
// Message match (Cody, 3 Dec 2026): each headline repeats the ad group's first two
// headlines, pinned in Google Ads (positions 1 and 2), so the ad and the page say
// the same thing. Change both together.
//
// Only the top of the page and the order of a few items change; the body,
// claims and prices are shared (src/components/PageOneLander.astro). Every line
// here must stay true for that problem: court and government records are pushed
// down, not deleted; publishers decide on news; nothing promises a removal.

export type IdentifyKey = 'meeting' | 'mugshot' | 'news' | 'anonymous' | 'namesake' | 'lawsuit' | 'investors' | 'practice';

export interface Cause { h: string; p: string }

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
  /** Questions only this version asks, shown before the shared ones. */
  faqs?: { q: string; a: string }[];
  /** "Why it is still there", in this problem's terms (problem mechanism). */
  why?: { title: string; text: string; causes: [Cause, Cause, Cause] };
  /** Closing call to action. */
  closing: string;
}

const NO_CALL = 'Free, usually in under 10 minutes. No sales call.';
const AI_CAUSE: Cause = { h: 'AI now repeats it.', p: 'Google’s AI Overview and assistants like ChatGPT answer “who is this?” from the top results. One result stops being one link of ten. It becomes the summary of you.' };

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
    h1: 'Lawsuit showing on Google? See what can be removed.',
    lede: `Most court records can’t be deleted, but they can be pushed off page one. See which results can come down, and what ChatGPT says about you. ${NO_CALL}`,
    metaTitle: 'Lawsuit Showing on Google? See What Can Be Removed',
    metaDescription: 'A lawsuit or court record shows up for your name. See what can be removed, what can only be pushed down, and what AI says about it. Free private audit.',
    identify: ['lawsuit', 'meeting', 'news', 'namesake', 'anonymous'],
    faqFirst: 'Can you actually remove it?',
    why: {
      title: 'Why the lawsuit is still the first thing people see.',
      text: 'Court records are public, and many sites copy them. A case page, a legal write-up and a court-records site can all rank for your name. When few strong pages about you exist, they take page one by default, win or lose.',
      causes: [
        { h: 'One case, many copies.', p: 'Court sites, case-law archives and record aggregators each publish their own copy, so one case can fill several results.' },
        AI_CAUSE,
        { h: 'Some cases are not yours.', p: 'Same-name parties get mixed in. People rarely check which person a case is about, and neither do AI answers.' },
      ],
    },
    faqs: [
      { q: 'Can a court record be removed from Google?', a: 'Records on court and government sites are public and usually stay, so they are pushed down with accurate pages about you. Copies on other sites sometimes come down under that site’s own policy, especially when a case was sealed or expunged. Your audit shows which copy is which before you pay.' },
    ],
    closing: 'See what a search for your name shows, and what can be done.',
  },
  {
    slug: 'news',
    eyebrow: 'Free audit: news articles',
    h1: 'Old news under your name? See what can be done.',
    lede: `Some publishers update or take down old stories; the rest have to be outranked. See which kind yours is, and what ChatGPT repeats from it. ${NO_CALL}`,
    metaTitle: 'Old News Under Your Name? See What Can Be Done',
    metaDescription: 'An old news story still ranks for your name. See whether it can be updated or removed, or has to be pushed down, and what AI repeats from it. Free audit.',
    identify: ['news', 'meeting', 'lawsuit', 'namesake', 'anonymous'],
    faqFirst: 'Can a news article be removed for good, not just hidden?',
    why: {
      title: 'Why an old story still ranks for your name.',
      text: 'News sites are strong pages, and old stories keep that strength for years. When few strong pages about you exist, the story wins page one by default and stays there.',
      causes: [
        { h: 'News sites rank for years.', p: 'A newspaper’s page about you can outrank almost anything you publish yourself, long after the story ran.' },
        AI_CAUSE,
        { h: 'Copies spread.', p: 'Aggregators, forums and other outlets repost stories, so one article can show up several times for your name.' },
      ],
    },
    closing: 'See what your name shows today, and what can be done.',
  },
  {
    slug: 'mugshot',
    eyebrow: 'Free audit: mugshots and arrest records',
    h1: 'Mugshot still showing? See what can come down.',
    lede: `Charges dropped, photo still up? Many mugshot sites remove a photo on request, and in Florida and California they can’t charge you for it. ${NO_CALL}`,
    metaTitle: 'Mugshot Still Showing? See What Can Come Down',
    metaDescription: 'Charges dropped but the mugshot is still first for your name? See which results can come down, which have to be pushed down, and what AI says. Free audit.',
    identify: ['mugshot', 'meeting', 'news', 'namesake', 'anonymous'],
    faqFirst: 'My charges were dismissed. Why is the mugshot still up?',
    why: {
      title: 'Why the mugshot is still there after the case ended.',
      text: 'Mugshot sites copy booking photos from public records and rarely update them when a case is dismissed. Their pages are built to rank for names, so the photo stays on page one until it is removed or outranked.',
      causes: [
        { h: 'One photo, many sites.', p: 'Several sites can publish the same booking photo, so one arrest can fill several results.' },
        { h: 'A dismissal changes nothing on its own.', p: 'The sites keep the photo up unless someone asks, with proof of how the case ended.' },
        AI_CAUSE,
      ],
    },
    closing: 'See what can come down, free and private.',
  },
  {
    slug: 'executive',
    eyebrow: 'Free audit: founders and executives',
    h1: 'See what investors find when they search your name.',
    lede: `Before a deal or a hire, investors and partners search your name and ask AI about you. See exactly what they find, and what can come down. ${NO_CALL}`,
    metaTitle: 'What Investors Find When They Search You | PMB',
    metaDescription: 'Investors, partners and hires search your name and ask AI about you. See exactly what they find, what is really yours, and what can come down. Free audit.',
    identify: ['investors', 'lawsuit', 'news', 'namesake', 'anonymous'],
    faqFirst: 'Can you fix what ChatGPT or Google’s AI says about me?',
    why: {
      title: 'Why page one decides the meeting before you walk in.',
      text: 'Investors, partners and candidates search your name and ask AI about you before they reply. Page one fills with the strongest pages that exist for your name. If your own are not among them, someone else’s story about you is.',
      causes: [
        { h: 'A thin search leaves room.', p: 'One lawsuit, old article or complaint takes page one when few strong pages about you exist, and keeps it.' },
        AI_CAUSE,
        { h: 'Same-name confusion.', p: 'Another person with your name, or an old company you were part of, can be read as you.' },
      ],
    },
    closing: 'See what they see before your next meeting.',
  },
  {
    slug: 'professional',
    eyebrow: 'Free audit: doctors, lawyers and advisors',
    h1: 'See what clients find when they search your name.',
    lede: `One complaint or bad review can sit beside your practice on page one, and AI answers repeat it. See what clients see, and what can come down. ${NO_CALL}`,
    metaTitle: 'What Clients Find When They Search You | PMB',
    metaDescription: 'Patients and clients search your name before they call. See what Google and AI show them, what is really yours, and what can come down. Free private audit.',
    identify: ['practice', 'anonymous', 'news', 'lawsuit', 'namesake'],
    faqFirst: 'Will contacting you make it more visible?',
    why: {
      title: 'Why one complaint can sit next to your practice.',
      text: 'Review sites, complaint boards and directories are built to rank for names. When few strong pages about you and your practice exist, one complaint or bad review takes page one by default.',
      causes: [
        { h: 'Review and complaint sites rank well.', p: 'They are built to rank for names, so one post can outrank your own site and profiles.' },
        AI_CAUSE,
        { h: 'Some of it is not you.', p: 'Same-name professionals in other cities get mixed in, and patients and clients rarely check.' },
      ],
    },
    faqs: [
      { q: 'Can a bad review be removed?', a: 'When it breaks the platform’s own rules (fake, off-topic, a conflict of interest, private information), it can be reported for removal, and we tell you which ones qualify. Genuine reviews stay: they are answered well and outweighed by accurate pages and new reviews from real clients. We never post fake reviews.' },
    ],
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

// Guides: plain-answer articles in src/content/guides/*.md (front matter: title,
// description, audience, published, updated, draft, faqs[], sources[]).
// Drafts never build on the live site. To review drafts locally, build with
// PMB_SHOW_DRAFTS=1 (they are then noindex and left out of the sitemap).

export type Guide = {
  slug: string;
  title: string;
  description: string;
  audience: 'personal' | 'business' | 'both';
  published: string;
  updated: string;
  draft: boolean;
  faqs: { q: string; a: string }[];
  sources: { title: string; url: string }[];
  Content: any;
};

const modules = import.meta.glob('../content/guides/*.md', { eager: true }) as Record<string, any>;
// Front matter dates can arrive as Date objects or ISO strings; keep YYYY-MM-DD.
const iso = (d: unknown) => { const s = d instanceof Date ? d.toISOString() : String(d ?? ''); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : ''; };

const ALL: Guide[] = Object.entries(modules).map(([file, m]) => {
  const f = m.frontmatter ?? {};
  return {
    slug: file.split('/').pop()!.replace(/\.md$/, ''),
    title: String(f.title ?? ''),
    description: String(f.description ?? ''),
    audience: f.audience ?? 'both',
    published: iso(f.published),
    updated: iso(f.updated ?? f.published),
    draft: f.draft !== false,
    faqs: Array.isArray(f.faqs) ? f.faqs : [],
    sources: Array.isArray(f.sources) ? f.sources : [],
    Content: m.Content,
  };
}).sort((a, b) => (a.updated < b.updated ? 1 : a.updated > b.updated ? -1 : a.title.localeCompare(b.title)));

export const showDrafts = () => process.env.PMB_SHOW_DRAFTS === '1';
/** Guides that build: published ones, plus drafts when PMB_SHOW_DRAFTS=1. */
export const guides = (): Guide[] => ALL.filter((g) => !g.draft || showDrafts());
/** Published guides only: these go in the sitemap, navigation and llms-full.txt. */
export const publishedGuides = (): Guide[] => ALL.filter((g) => !g.draft);

export const dateLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

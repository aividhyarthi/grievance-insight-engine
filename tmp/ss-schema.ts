// Centralised JSON-LD structured-data helpers for Her Midlife.
// Every builder returns a plain schema.org node (no @context). The Layout
// collects the global nodes + any page-specific nodes into a single @graph.

export const SITE_URL = 'https://www.thesecondspring.org';
export const SITE_NAME = 'Her Midlife';
export const SITE_LOGO = `${SITE_URL}/favicon.svg`;
export const ORG_ID = `${SITE_URL}/#organization`;
export const SITE_ID = `${SITE_URL}/#website`;

/** Turn a path or absolute URL into an absolute URL on the canonical domain. */
export function abs(pathOrUrl: string): string {
  if (!pathOrUrl) return SITE_URL;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

/** Strip HTML tags and collapse whitespace — for use inside JSON-LD text fields. */
export function plain(html: string): string {
  return (html || '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Umbrella publisher behind the three journals (Her Midlife, His Midlife, Life Begins After 40). */
export const PUBLISHER_NAME = 'The Second Spring';

const GENERIC_BYLINES = new Set([
  'Journal Desk',
  'Her Midlife',
  'His Midlife',
  'Life Begins After 40',
  PUBLISHER_NAME,
]);

/** True when the byline is a real contributor name rather than a generic desk/brand byline. */
export function isNamedAuthor(name?: string | null): name is string {
  return !!name && !GENERIC_BYLINES.has(name);
}

export function authorSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function authorUrl(name: string): string {
  return `/authors/${authorSlug(name)}`;
}

export function countWords(text: string): number {
  const t = (text || '').replace(/<[^>]*>/g, ' ').replace(/[#*_>`|\-]+/g, ' ').trim();
  return t ? t.split(/\s+/).length : 0;
}

/** "8 min read" -> "PT8M" (ISO 8601 duration for schema.org timeRequired). */
export function readTimeToIso(readTime?: string): string | undefined {
  const m = /(\d+)\s*min/i.exec(readTime || '');
  return m ? `PT${m[1]}M` : undefined;
}

export function organizationSchema() {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE_NAME,
    alternateName: PUBLISHER_NAME,
    url: SITE_URL,
    logo: { '@type': 'ImageObject', url: SITE_LOGO },
    description:
      "India's first private companion for women navigating perimenopause — honest, science-backed support for Indian women.",
    email: 'thesecondspringofficial@gmail.com',
    areaServed: 'IN',
    knowsAbout: [
      'Perimenopause',
      'Menopause',
      'Andropause',
      "Men's midlife health",
      'Longevity',
      'Ayurveda',
      'Indian diet and nutrition',
    ],
  };
}

/**
 * Contributor entity. Deliberately makes no credential claims: the job title is
 * generic and the description states the educational (non-medical-advice) scope.
 */
export function personSchema(name: string, topics: string[] = []) {
  return {
    '@type': 'Person',
    '@id': `${abs(authorUrl(name))}#person`,
    name,
    url: abs(authorUrl(name)),
    jobTitle: 'Contributing writer',
    worksFor: { '@id': ORG_ID },
    description: `${name} writes for ${PUBLISHER_NAME} on midlife health in India. Articles are general educational information and not personal medical advice.`,
    ...(topics.length ? { knowsAbout: topics } : {}),
  };
}

export function profilePageSchema(name: string, topics: string[] = []) {
  return {
    '@type': 'ProfilePage',
    '@id': `${abs(authorUrl(name))}#profilepage`,
    url: abs(authorUrl(name)),
    name: `${name} | ${PUBLISHER_NAME}`,
    mainEntity: personSchema(name, topics),
    isPartOf: { '@id': SITE_ID },
    inLanguage: 'en-IN',
  };
}

export function websiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': SITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    inLanguage: 'en-IN',
    publisher: { '@id': ORG_ID },
  };
}

export interface Crumb {
  name: string;
  url: string;
}

export function breadcrumbSchema(items: Crumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: abs(it.url),
    })),
  };
}

export interface ArticleInput {
  title: string;
  description: string;
  url: string;
  image?: string;
  datePublished: string;
  dateModified?: string;
  authorName?: string;
  section?: string;
  keywords?: string[];
  /** Words in the article body (use countWords). */
  wordCount?: number;
  /** e.g. "8 min read". Converted to an ISO 8601 timeRequired. */
  readTime?: string;
  /** Absolute or site-relative URL of the plain-Markdown twin of this article. */
  markdownUrl?: string;
  /** Override for journals whose Organization/WebSite nodes use their own @ids. */
  publisherId?: string;
  siteId?: string;
  /** Fallback byline when there is no named contributor. */
  fallbackAuthor?: { name: string; url: string };
}

export function articleSchema(a: ArticleInput) {
  const named = isNamedAuthor(a.authorName);
  const fallback = a.fallbackAuthor ?? { name: SITE_NAME, url: SITE_URL };
  const timeRequired = readTimeToIso(a.readTime);
  return {
    '@type': 'BlogPosting',
    '@id': `${abs(a.url)}#article`,
    url: abs(a.url),
    headline: a.title,
    name: a.title,
    description: a.description,
    abstract: a.description,
    ...(a.image ? { image: [abs(a.image)], thumbnailUrl: abs(a.image) } : {}),
    datePublished: a.datePublished,
    dateModified: a.dateModified || a.datePublished,
    author: named
      ? {
          '@type': 'Person',
          '@id': `${abs(authorUrl(a.authorName as string))}#person`,
          name: a.authorName,
          url: abs(authorUrl(a.authorName as string)),
        }
      : { '@type': 'Organization', name: fallback.name, url: fallback.url },
    publisher: { '@id': a.publisherId || ORG_ID },
    mainEntityOfPage: { '@type': 'WebPage', '@id': abs(a.url) },
    ...(a.section ? { articleSection: a.section } : {}),
    ...(a.keywords && a.keywords.length
      ? {
          keywords: a.keywords.join(', '),
          about: a.keywords.slice(0, 3).map((k) => ({ '@type': 'Thing', name: k })),
        }
      : {}),
    ...(a.wordCount ? { wordCount: a.wordCount } : {}),
    ...(timeRequired ? { timeRequired } : {}),
    ...(a.markdownUrl
      ? {
          encoding: {
            '@type': 'MediaObject',
            contentUrl: abs(a.markdownUrl),
            encodingFormat: 'text/markdown',
          },
        }
      : {}),
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.post-title', '.post-desc'],
    },
    isAccessibleForFree: true,
    isPartOf: { '@id': a.siteId || SITE_ID },
    inLanguage: 'en-IN',
  };
}

export interface QA {
  question: string;
  answer: string;
}

export function faqSchema(faqs: QA[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: plain(f.question),
      acceptedAnswer: { '@type': 'Answer', text: plain(f.answer) },
    })),
  };
}

/**
 * Extract Q&A pairs from a post's raw markdown body, for FAQPage structured
 * data. House style puts a "## Frequently Asked Questions" heading before
 * the Q&A blocks, but the Q&A formatting itself has varied across the site's
 * history: a bold question followed by its answer on the next line, a bold
 * question followed by its answer after a blank line, a bold question with
 * the answer inline on the same line, or a "###" heading used as the
 * question. This parser accepts all four. A trailing, non-bold wrap-up
 * paragraph (common after the last Q&A pair, before the --- disclaimer
 * rule) is skipped naturally since it matches none of the question shapes.
 */
export function parseFaqFromBody(body: string): QA[] {
  if (!body) return [];
  const headingMatch = body.match(/##\s*Frequently Asked Questions\s*\n([\s\S]*?)(?:\n---|\n##\s|$)/i);
  if (!headingMatch) return [];
  const blocks = headingMatch[1].split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const faqs: QA[] = [];
  let pendingQuestion: string | null = null;
  const clean = (q: string) => q.trim().replace(/^Q[:.]?\s*/i, '');
  for (const block of blocks) {
    const inline = block.match(/^\*\*(.+?)\*\*\s*(\S[\s\S]*)$/);
    if (inline && inline[1].trim().endsWith('?')) {
      faqs.push({ question: clean(inline[1]), answer: inline[2].trim() });
      pendingQuestion = null;
      continue;
    }
    const boldOnly = block.match(/^\*\*(.+?)\*\*\s*$/);
    if (boldOnly && boldOnly[1].trim().endsWith('?')) {
      pendingQuestion = clean(boldOnly[1]);
      continue;
    }
    const headingOnly = block.match(/^#{2,4}\s*(.+?)\s*$/);
    if (headingOnly && headingOnly[1].trim().endsWith('?')) {
      pendingQuestion = clean(headingOnly[1]);
      continue;
    }
    if (pendingQuestion) {
      faqs.push({ question: pendingQuestion, answer: block.trim() });
      pendingQuestion = null;
    }
  }
  return faqs;
}

export interface ListItemInput {
  name: string;
  url: string;
}

export function itemListSchema(items: ListItemInput[]) {
  return {
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      url: abs(it.url),
    })),
  };
}

export interface CollectionPageInput {
  name: string;
  description: string;
  url: string;
  items?: ListItemInput[];
}

export function collectionPageSchema(c: CollectionPageInput) {
  return {
    '@type': 'CollectionPage',
    '@id': `${abs(c.url)}#webpage`,
    name: c.name,
    description: c.description,
    url: abs(c.url),
    isPartOf: { '@id': SITE_ID },
    inLanguage: 'en-IN',
    ...(c.items && c.items.length
      ? { mainEntity: itemListSchema(c.items) }
      : {}),
  };
}

export interface WebPageInput {
  name: string;
  description: string;
  url: string;
}

export function webPageSchema(p: WebPageInput) {
  return {
    '@type': 'WebPage',
    '@id': `${abs(p.url)}#webpage`,
    name: p.name,
    description: p.description,
    url: abs(p.url),
    isPartOf: { '@id': SITE_ID },
    inLanguage: 'en-IN',
  };
}

/** A community question/answer thread → DiscussionForumPosting. */
export interface DiscussionInput {
  question: string;
  description: string;
  url: string;
  authorName: string;
  datePublished: string;
  answerText?: string;
  answeredBy?: string;
  replyCount?: number;
}

export function discussionSchema(d: DiscussionInput) {
  return {
    '@type': 'DiscussionForumPosting',
    '@id': `${abs(d.url)}#discussion`,
    headline: plain(d.question),
    text: plain(d.description),
    url: abs(d.url),
    datePublished: d.datePublished,
    author: { '@type': 'Person', name: d.authorName },
    publisher: { '@id': ORG_ID },
    mainEntityOfPage: { '@type': 'WebPage', '@id': abs(d.url) },
    isPartOf: { '@id': SITE_ID },
    inLanguage: 'en-IN',
    ...(typeof d.replyCount === 'number'
      ? { commentCount: d.replyCount }
      : {}),
    ...(d.answerText
      ? {
          comment: [
            {
              '@type': 'Comment',
              text: plain(d.answerText),
              author: { '@type': 'Organization', name: d.answeredBy || SITE_NAME },
            },
          ],
        }
      : {}),
  };
}

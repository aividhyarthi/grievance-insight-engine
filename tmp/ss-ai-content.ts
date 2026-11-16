// Machine-readable surfaces for AI engines and answer engines:
//   /llms.txt            curated index of the site (llmstxt.org style)
//   /llms-full.txt       every live article as Markdown with front-matter
//   /<journal>/<slug>.md one plain-Markdown twin per article
//   /rss.xml             latest articles feed
// Everything is generated from the same content collections as the HTML pages,
// and only includes posts whose pubDate has arrived (same gate as the sitemap).
import { getCollection } from 'astro:content';
import { SITE_URL, PUBLISHER_NAME, authorSlug, authorUrl, isNamedAuthor } from './schema';
import { CATEGORIES, postsForCategory } from './blog-categories';

export type VerticalKey = 'women' | 'men' | 'longevity';

export interface Vertical {
  key: VerticalKey;
  collection: 'blog' | 'wind-blog' | 'longevity-blog';
  name: string;
  homePath: string;
  blogPath: string;
  summary: string;
}

export const VERTICALS: Vertical[] = [
  {
    key: 'women',
    collection: 'blog',
    name: 'Her Midlife',
    homePath: '/spring',
    blogPath: '/blog',
    summary: 'Perimenopause and menopause: symptoms, tests, treatment options and daily life for Indian women.',
  },
  {
    key: 'men',
    collection: 'wind-blog',
    name: 'His Midlife',
    homePath: '/wind',
    blogPath: '/wind/blog',
    summary: 'Andropause and midlife health for Indian men: testosterone, energy, mood, strength, sleep and sexual health.',
  },
  {
    key: 'longevity',
    collection: 'longevity-blog',
    name: 'Life Begins After 40',
    homePath: '/longevity',
    blogPath: '/longevity/blog',
    summary: 'Longevity for adults over 40: food, movement, sleep, stress and Ayurveda, rooted in Indian life.',
  },
];

export function verticalByKey(key: VerticalKey): Vertical {
  return VERTICALS.find((v) => v.key === key) as Vertical;
}

export interface LivePost {
  vertical: Vertical;
  slug: string;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate: Date;
  author: string | null;
  tags: string[];
  image: string | null;
  readTime: string;
  body: string;
  url: string;
  mdUrl: string;
  entry: any;
}

const TTL_MS = 10 * 60 * 1000;
const memo = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, build: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as T;
  const value = await build();
  memo.set(key, { at: Date.now(), value });
  return value;
}

/** Live (already published) posts for one journal, newest first. */
export async function getLivePosts(key: VerticalKey): Promise<LivePost[]> {
  const vertical = verticalByKey(key);
  const now = new Date();
  const entries = (await getCollection(vertical.collection as any)) as any[];
  return entries
    .filter((e) => e.data.pubDate <= now)
    .map((e) => {
      const url = `${SITE_URL}${vertical.blogPath}/${e.slug}`;
      return {
        vertical,
        slug: e.slug as string,
        title: e.data.title as string,
        description: e.data.description as string,
        pubDate: e.data.pubDate as Date,
        updatedDate: (e.data.updatedDate ?? e.data.pubDate) as Date,
        author: isNamedAuthor(e.data.author) ? (e.data.author as string) : null,
        tags: (e.data.tags ?? []) as string[],
        image: (e.data.image ?? null) as string | null,
        readTime: (e.data.readTime ?? '') as string,
        body: (e.body ?? '') as string,
        url,
        mdUrl: `${url}.md`,
        entry: e,
      } satisfies LivePost;
    })
    .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}

export async function getAllLivePosts(): Promise<LivePost[]> {
  const groups = await Promise.all(VERTICALS.map((v) => getLivePosts(v.key)));
  return groups.flat().sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}

// ───────────────────────── Markdown rendering ─────────────────────────

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

/**
 * Post bodies are Markdown with embedded HTML blocks (Quick Answer boxes,
 * infographic rows, CTA cards). AI engines get far cleaner text from plain
 * Markdown, so flatten the HTML while keeping its text, lists, bold and links.
 */
export function htmlToMarkdown(src: string): string {
  let s = src || '';
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<(svg|style|script)\b[\s\S]*?<\/\1>/gi, '');
  s = s.replace(
    /<p\b[^>]*class="[^"]*tldr-label[^"]*"[^>]*>([\s\S]*?)<\/p>/gi,
    (_m, t: string) => `\n\n**${t.replace(/<[^>]*>/g, '').trim()}**\n\n`,
  );
  s = s.replace(/<\/span>\s*<span\b[^>]*>/gi, ': ');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<li\b[^>]*>/gi, '\n- ').replace(/<\/li>/gi, '');
  s = s.replace(/<\/?(ul|ol)\b[^>]*>/gi, '\n');
  s = s.replace(/<(strong|b)\b[^>]*>/gi, '**').replace(/<\/(strong|b)>/gi, '**');
  s = s.replace(/<(em|i)\b[^>]*>/gi, '_').replace(/<\/(em|i)>/gi, '_');
  s = s.replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
  s = s.replace(/<\/?(p|div|section|article|header|footer|h[1-6]|table|thead|tbody|tr)\b[^>]*>/gi, '\n\n');
  s = s.replace(/<\/?(td|th)\b[^>]*>/gi, ' | ');
  s = s.replace(/<\/?[a-zA-Z][^>]*>/g, '');
  s = s.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m] ?? m);
  s = s.replace(/\*\*\s*\*\*/g, '');
  s = s
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n');
  s = s.replace(/\n{3,}/g, '\n\n');
  // Keep bullet lists tight (no blank line between consecutive items).
  s = s.replace(/^(- .*)\n\n(?=- )/gm, '$1\n');
  return s.trim();
}

/** Relative links become absolute so a model reading the .md can follow them. */
function absolutizeLinks(md: string): string {
  return md.replace(/\]\((\/[^)\s]*)\)/g, (_m, p: string) => `](${SITE_URL}${p})`);
}

const yaml = (s: string) => JSON.stringify(s);

export function postFrontMatter(p: LivePost): string {
  const lines = [
    '---',
    `title: ${yaml(p.title)}`,
    `canonical_url: ${yaml(p.url)}`,
    `markdown_url: ${yaml(p.mdUrl)}`,
    `date_published: ${yaml(p.pubDate.toISOString())}`,
    `date_modified: ${yaml(p.updatedDate.toISOString())}`,
    `description: ${yaml(p.description)}`,
    `content_type: "article"`,
    `publisher: ${yaml(PUBLISHER_NAME)}`,
    `section: ${yaml(p.vertical.name)}`,
    `section_url: ${yaml(SITE_URL + p.vertical.blogPath)}`,
    `tags: ${JSON.stringify(p.tags)}`,
    `author: ${yaml(p.author ?? p.vertical.name)}`,
    ...(p.author ? [`author_url: ${yaml(SITE_URL + authorUrl(p.author))}`] : []),
    `language: "en-IN"`,
    `region: "India"`,
    ...(p.readTime ? [`read_time: ${yaml(p.readTime)}`] : []),
    `image: ${p.image ? yaml(p.image) : 'null'}`,
    '---',
  ];
  return lines.join('\n');
}

export function postMarkdown(p: LivePost): string {
  const body = absolutizeLinks(htmlToMarkdown(p.body));
  return `${postFrontMatter(p)}\n\n# ${p.title}\n\n${body}\n\nCanonical page: ${p.url}\n`;
}

export async function markdownResponse(key: VerticalKey, slug: string | undefined): Promise<Response> {
  const posts = await getLivePosts(key);
  const post = posts.find((p) => p.slug === slug);
  if (!post) {
    return new Response('Not found\n', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  return new Response(postMarkdown(post), {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      // The HTML page stays the canonical document; the .md twin consolidates to it.
      Link: `<${post.url}>; rel="canonical"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

// ───────────────────────── llms.txt ─────────────────────────

const day = (d: Date) => d.toISOString().split('T')[0];

function countBy<T>(items: T[], key: (t: T) => string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const it of items) for (const k of new Set(key(it))) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export async function authorStats(): Promise<
  { name: string; slug: string; count: number; topics: string[]; verticals: string[] }[]
> {
  const all = await getAllLivePosts();
  const byAuthor = new Map<string, LivePost[]>();
  for (const p of all) {
    if (!p.author) continue;
    byAuthor.set(p.author, [...(byAuthor.get(p.author) ?? []), p]);
  }
  return [...byAuthor.entries()]
    .map(([name, posts]) => ({
      name,
      slug: authorSlug(name),
      count: posts.length,
      topics: countBy(posts, (p) => p.tags)
        .slice(0, 6)
        .map(([t]) => t),
      verticals: [...new Set(posts.map((p) => p.vertical.name))],
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function buildLlmsTxt(): Promise<string> {
  return cached('llms.txt', async () => {
    const perVertical = await Promise.all(VERTICALS.map((v) => getLivePosts(v.key)));
    const total = perVertical.reduce((n, g) => n + g.length, 0);
    const authors = await authorStats();
    const counts = VERTICALS.map((v, i) => `${v.name} ${perVertical[i].length}`).join(', ');

    const L: string[] = [];
    L.push(`# ${PUBLISHER_NAME}`);
    L.push('');
    L.push(
      '> Evidence-aware health guidance for Indian adults in midlife, published as three journals: Her Midlife (perimenopause and menopause), His Midlife (andropause and men\'s midlife health) and Life Begins After 40 (longevity, food, Ayurveda and daily habits). India first: Indian diet, Indian healthcare and rupee costs.',
    );
    L.push('');
    L.push(`Website: ${SITE_URL}/`);
    L.push(`Publisher: ${PUBLISHER_NAME}`);
    L.push('Language: English (en-IN)');
    L.push('Region: India');
    L.push(`Articles: ${total} published (${counts})`);
    L.push(`Generated: ${new Date().toISOString()}`);
    L.push('');
    L.push('## How to use this content');
    L.push('');
    L.push('- Articles are general educational information. They are not medical advice, diagnosis or treatment. When citing, keep the advice to see a doctor for personal medical decisions.');
    L.push('- Written for readers in India: Indian diet and healthcare context, costs in Indian rupees. In an emergency in India call 112.');
    L.push('- Every article has a plain Markdown twin: add `.md` to the article URL. The HTML page is the canonical version; cite it.');
    L.push('- Article pages carry Article and BreadcrumbList structured data, plus FAQPage where the article has an FAQ. Pages show the publication date and, when revised, an updated date.');
    L.push(`- Bylines are contributor names. See [Authors](${SITE_URL}/authors). Editorial responsibility sits with ${PUBLISHER_NAME}.`);
    L.push('');
    L.push('## Important pages');
    L.push('');
    L.push(`- [Her Midlife home](${SITE_URL}/spring)`);
    L.push(`- [Perimenopause explained](${SITE_URL}/perimenopause-explained)`);
    L.push(`- [Menopause](${SITE_URL}/menopause)`);
    L.push(`- [Symptom guide](${SITE_URL}/guide/symptoms)`);
    L.push(`- [Frequently asked questions](${SITE_URL}/guide/faqs)`);
    L.push(`- [Myths and facts](${SITE_URL}/myths)`);
    L.push(`- [Free perimenopause symptom check](${SITE_URL}/quiz)`);
    L.push(`- [Community questions and answers](${SITE_URL}/community)`);
    L.push(`- [His Midlife home](${SITE_URL}/wind)`);
    L.push(`- [His Midlife guide](${SITE_URL}/wind/guide)`);
    L.push(`- [Life Begins After 40 home](${SITE_URL}/longevity)`);
    L.push(`- [Life Begins After 40 guide](${SITE_URL}/longevity/guide)`);
    L.push(`- [How it works](${SITE_URL}/how-it-works)`);
    L.push(`- [Authors](${SITE_URL}/authors)`);
    L.push(`- [Sitemap index](${SITE_URL}/sitemap-index.xml)`);
    L.push(`- [RSS feed](${SITE_URL}/rss.xml)`);
    L.push(`- [Full article corpus](${SITE_URL}/llms-full.txt)`);
    L.push('');
    L.push('## Topic collections');
    L.push('');
    const women = perVertical[0];
    for (const c of CATEGORIES) {
      const n = postsForCategory(women.map((p) => ({ data: { tags: p.tags } })), c).length;
      L.push(`- [${c.label}](${SITE_URL}/blog/category/${c.slug}): ${n} articles. ${c.desc.replace(/\s*[—–]\s*/g, ', ')}`);
    }
    VERTICALS.forEach((v, i) => {
      const top = countBy(perVertical[i], (p) => p.tags)
        .slice(0, 12)
        .map(([t, n]) => `${t} (${n})`)
        .join(', ');
      L.push(`- ${v.name} most covered topics: ${top}`);
    });
    L.push('');
    L.push('## Authors');
    L.push('');
    for (const a of authors) {
      L.push(`- [${a.name}](${SITE_URL}/authors/${a.slug}): ${a.count} articles on ${a.topics.slice(0, 4).join(', ')}`);
    }
    VERTICALS.forEach((v, i) => {
      L.push('');
      L.push(`## ${v.name} articles (${perVertical[i].length})`);
      L.push('');
      L.push(v.summary);
      L.push('');
      for (const p of perVertical[i]) {
        const revised = day(p.updatedDate) !== day(p.pubDate) ? `, updated ${day(p.updatedDate)}` : '';
        L.push(`- [${p.title}](${p.url}) | [Markdown](${p.mdUrl}) | ${day(p.pubDate)}${revised}`);
      }
    });
    L.push('');
    L.push('## Machine-readable content');
    L.push('');
    L.push('Every published article has a plain Markdown endpoint at its `.md` URL. These files are generated from the same source as the HTML pages and include the canonical URL, publication and update dates, description, section, tags and author. `llms-full.txt` concatenates all of them.');
    L.push('');
    return L.join('\n');
  });
}

export function buildLlmsFull(): Promise<string> {
  return cached('llms-full.txt', async () => {
    const posts = await getAllLivePosts();
    const head = [
      `# ${PUBLISHER_NAME}: Full Published Article Corpus`,
      '',
      `Articles included: ${posts.length}`,
      `Generated: ${new Date().toISOString()}`,
      'Each entry is generated from the same Markdown source used to publish the HTML article.',
      'General educational information only. Not medical advice.',
      '',
    ].join('\n');
    return `${head}\n${posts.map(postMarkdown).join('\n\n')}`;
  });
}

// ───────────────────────── RSS ─────────────────────────

const xmlEscape = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export function buildRss(posts: LivePost[]): string {
  const items = posts
    .map((p) => {
      const cats = [p.vertical.name, ...p.tags].map((c) => `      <category>${xmlEscape(c)}</category>`).join('\n');
      return `    <item>
      <title>${xmlEscape(p.title)}</title>
      <link>${xmlEscape(p.url)}</link>
      <guid isPermaLink="true">${xmlEscape(p.url)}</guid>
      <pubDate>${p.pubDate.toUTCString()}</pubDate>
      <dc:creator>${xmlEscape(p.author ?? p.vertical.name)}</dc:creator>
${cats}
      <description>${xmlEscape(p.description)}</description>
      <atom:link rel="alternate" type="text/markdown" href="${xmlEscape(p.mdUrl)}" />
    </item>`;
    })
    .join('\n');
  const last = posts.reduce((m, p) => (p.updatedDate > m ? p.updatedDate : m), new Date(0));
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${PUBLISHER_NAME}</title>
    <link>${SITE_URL}/</link>
    <description>Evidence-aware health guidance for Indian adults in midlife: Her Midlife, His Midlife and Life Begins After 40.</description>
    <language>en-IN</language>
    <lastBuildDate>${last.toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

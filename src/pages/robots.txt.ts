import type { APIRoute } from 'astro';
import { abs } from '../lib/seo';

// Alle må læse siden – også søgemaskiner og AI-tjenester, så de kan henvise til forhandlerne.
// Botterne står nævnt for tydelighedens skyld; reglen er den samme for alle.
const AI_BOTTER = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
];

export const GET: APIRoute = () =>
  new Response(
    [
      'User-agent: *',
      'Allow: /',
      '',
      ...AI_BOTTER.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', '']),
      `# Kort oversigt til sprogmodeller: ${abs('/llms.txt')}`,
      `Sitemap: ${abs('/sitemap.xml')}`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );

import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { publicPlans, type Plan } from '../data/pricing';
import { SITE } from '../config/site';
import { publishedGuides } from '../lib/guides';

// The full plan list in plain text for AI assistants, built from the same pricing
// data as /pricing, so it can never drift from the page. /llms.txt links here.
const GROUPS: [Plan['service'], string][] = [['repair', 'Repair'], ['owner', 'Owner + Business'], ['build', 'Build'], ['protect', 'Protect'], ['crisis', 'Crisis']];

const line = (p: Plan) => {
  const how = p.apply ? 'By application and consult call.' : p.quoted ? 'Quoted after the free audit.' : 'Can be started online.';
  return [
    `- **${p.name}**: ${p.price} ${p.per}.`,
    p.bestFor ? `Best for: ${p.bestFor}.` : '',
    `Setup: ${p.setup}.`,
    `Billing: ${p.cadence}.`,
    `Minimum term: ${p.minimumTerm}.`,
    `Cancellation: ${p.cancellation}.`,
    `Covers: ${p.scope}.`,
    how,
  ].filter(Boolean).join(' ').replace(/\.\./g, '.');
};

export const GET: APIRoute = () => {
  const summary = readFileSync(join(process.cwd(), 'public/llms.txt'), 'utf8').trim();
  const plans = GROUPS
    .map(([service, name]) => ({ name, plans: publicPlans(service) }))
    .filter((g) => g.plans.length)
    .map((g) => `### ${g.name}\n\n${g.plans.map(line).join('\n')}`)
    .join('\n\n');
  const body = `${summary}

## All public plans

Prices in US dollars. Generated from the pricing data behind ${SITE.url}/pricing.

${plans}

${publishedGuides().length ? `## Guides\n\n${publishedGuides().map((g) => `- [${g.title}](${SITE.url}/guides/${g.slug}): ${g.description} (updated ${g.updated})`).join('\n')}\n\n` : ''}## Citing ProtectMyBrand

Name: ${SITE.name} (legal name ${SITE.legalName}). Website: ${SITE.url}/. Free audit: ${SITE.url}/free-scan. Pricing: ${SITE.url}/pricing. Contact: ${SITE.email}.
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

import { SITE } from '../config/site';
import { publicPlans, type Plan } from '../data/pricing';

/** aHidden: the answer shown in the price test's no-price version (lib/experiments.mjs). */
export type QA = { q: string; a: string; aHidden?: string };

export const faqSchema = (items: QA[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
});

/** A plan as a schema.org Offer. Fixed prices are exact; "From" and ranges become min/max. */
export function planOffer(p: Plan) {
  const nums = (p.price.match(/[\d,]+/g) ?? []).map((n) => Number(n.replace(/,/g, '')));
  const unit = p.per === '/mo' ? 'MONTH' : p.per;
  const spec: Record<string, unknown> = { '@type': 'UnitPriceSpecification', priceCurrency: 'USD', unitText: unit };
  if (/^From /.test(p.price) && nums[0]) spec.minPrice = nums[0];
  else if (nums.length === 2) { spec.minPrice = nums[0]; spec.maxPrice = nums[1]; }
  else if (nums.length === 1) spec.price = nums[0];
  return {
    '@type': 'Offer',
    name: p.name,
    description: [p.scope, p.setup].filter(Boolean).join('. '),
    url: `${SITE.url}/pricing`,
    priceCurrency: 'USD',
    ...(typeof spec.price === 'number' ? { price: spec.price } : {}),
    priceSpecification: spec,
    availability: 'https://schema.org/InStock',
    seller: { '@id': `${SITE.url}/#organization` },
  };
}

export const serviceSchema = (opts: { name: string; serviceType: string; description: string; path: string; plans?: Plan['service'][] }) => {
  const plans = (opts.plans ?? []).flatMap((s) => publicPlans(s));
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: opts.name,
    serviceType: opts.serviceType,
    description: opts.description,
    url: SITE.url + opts.path,
    provider: { '@id': `${SITE.url}/#organization` },
    areaServed: { '@type': 'Country', name: 'United States' },
    ...(plans.length ? { hasOfferCatalog: { '@type': 'OfferCatalog', name: `${opts.name} plans`, itemListElement: plans.map(planOffer) } } : {}),
  };
};

/** Every public plan, grouped by service, for the pricing page. */
export const pricingCatalogSchema = () => {
  const groups: [Plan['service'], string][] = [['local', 'Local Business'], ['repair', 'Repair'], ['owner', 'Owner + Business'], ['build', 'Build'], ['protect', 'Protect'], ['crisis', 'Crisis']];
  return {
    '@context': 'https://schema.org',
    '@type': 'OfferCatalog',
    name: `${SITE.name} plans and prices`,
    url: `${SITE.url}/pricing`,
    itemListElement: groups
      .map(([service, name]) => ({ name, plans: publicPlans(service) }))
      .filter((g) => g.plans.length)
      .map((g) => ({ '@type': 'OfferCatalog', name: g.name, itemListElement: g.plans.map(planOffer) })),
  };
};

export const contactPageSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: `Contact ${SITE.name}`,
  url: `${SITE.url}/contact`,
  about: { '@id': `${SITE.url}/#organization` },
});

export const webSiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE.url}/#website`,
  name: SITE.name,
  url: `${SITE.url}/`,
  description: SITE.tagline,
  publisher: { '@id': `${SITE.url}/#organization` },
  inLanguage: 'en-US',
});

export const breadcrumbSchema = (trail: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: SITE.url + item.path,
  })),
});

export const articleSchema = (g: { title: string; description: string; slug: string; published: string; updated: string }) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: g.title,
  description: g.description,
  url: `${SITE.url}/guides/${g.slug}`,
  mainEntityOfPage: `${SITE.url}/guides/${g.slug}`,
  datePublished: g.published,
  dateModified: g.updated,
  inLanguage: 'en-US',
  author: { '@id': `${SITE.url}/#organization` },
  publisher: { '@id': `${SITE.url}/#organization` },
  image: SITE.ogImage,
});

/**
 * /local: each Local Business offer as its own Service with an Offer (schema.org).
 * One-time offers carry a plain price; monthly ones a UnitPriceSpecification per month.
 */
export const localServicesSchema = () => publicPlans('local').map((p) => {
  const price = Number((p.price.match(/[\d,]+/) ?? ['0'])[0].replace(/,/g, ''));
  const monthly = p.per === '/mo';
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: p.name,
    serviceType: monthly ? 'Review management' : 'Local business listing setup',
    description: p.scope,
    url: `${SITE.url}/local`,
    provider: { '@id': `${SITE.url}/#organization` },
    areaServed: { '@type': 'Country', name: 'United States' },
    audience: { '@type': 'BusinessAudience', name: 'Local businesses' },
    offers: {
      '@type': 'Offer',
      name: p.name,
      url: `${SITE.url}/local#offers`,
      price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      seller: { '@id': `${SITE.url}/#organization` },
      ...(monthly ? { priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'USD', unitCode: 'MON', unitText: 'MONTH', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' } } } : {}),
    },
  };
});


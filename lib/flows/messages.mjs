// Copy for every flow email. Hard-hitting is fine; false is not:
// no fake deadlines, no removal promises, no guarantees (report-kit/render.mjs BANNED).

const hi = (first) => (first ? `Hi ${first},` : 'Hi,');

/** "Book a call" button when a booking link exists, otherwise "reply". */
function talkBlock(s, label = `Book a free call with ${s.advisor.split(' ')[0]}`) {
  return s.bookingUrl ? { button: { label, url: s.bookingUrl } } : { p: 'Questions? Reply to this email. A person reads every reply.' };
}

const leadReason = (s) => `You're receiving this because a free audit was requested with this email address at ${s.siteHost}.`;

// ---------- Audit requested (lead) ----------

export function leadDay1({ first, subject, auditType }, s) {
  const biz = auditType === 'business';
  return {
    kind: 'lead_d1', label: 'Your free audit', reason: leadReason(s),
    subject: `Your audit for ${subject}: what to look at first`,
    preheader: 'Three things to check first, and what to do if something worries you.',
    blocks: [
      { p: hi(first) },
      { h: 'What to look at first in your audit.' },
      { p: `You asked us to check what ${biz ? 'customers' : 'people'} find when they search **${subject}**. Your private report goes to this address. If it isn't in your inbox, check spam or promotions, or reply to this email and we'll look into it.` },
      { p: 'When you open it, start with these three things:' },
      { list: [
        `**The bottom line** at the top of page one. It sums up what a stranger sees when they search ${subject}.`,
        `**Anything marked negative on the first page of Google.** Most searchers stop at page one, so that is where ${biz ? 'a customer' : 'someone'} forms a first impression.`,
        `**What AI answers say.** More people now ask ChatGPT or Google's AI about ${biz ? 'a business before they call or book' : 'a person before they hire, date or do business with them'}.`,
      ] },
      { p: "If something in the report worries you, you don't have to work out the next step on your own." },
      talkBlock(s),
    ],
  };
}

export function leadDay3({ first, subject, auditType }, s) {
  if (auditType === 'business') {
    return {
      kind: 'lead_d3', label: 'Your free audit', reason: leadReason(s),
      subject: 'What customers see before they call you',
      preheader: 'The first page of Google, your reviews and AI answers decide who gets the call.',
      blocks: [
        { p: hi(first) },
        { h: 'What customers see before they call you.' },
        { p: `Before someone calls, books or hires, they search **${subject}**. What they find on the first page of Google, in your reviews and in AI answers decides whether they call you or the next company.` },
        { list: [
          '**Missing or thin results** make a real business look small, new or closed.',
          '**One bad review or article near the top** can outweigh dozens of good ones further down.',
          '**AI answers repeat what they find.** If the sources are thin or negative, so is the answer.',
        ] },
        { p: 'Your report shows which of these apply to you. **Build** plans fix missing or weak presence. **Repair** plans deal with negative results. **Protect** watches for new problems once things look right.' },
        { button: { label: 'See plans and prices', url: s.pricingUrl } },
        talkBlock(s),
      ],
    };
  }
  return {
    kind: 'lead_d3', label: 'Your free audit', reason: leadReason(s),
    subject: "What can be removed, and what can't",
    preheader: 'An honest answer to the question everyone asks first.',
    blocks: [
      { p: hi(first) },
      { h: "What can be removed, and what can't." },
      { p: 'The first thing most people ask is whether a bad result can just be deleted. Sometimes it can. Often it can\'t. Here is how it actually works:' },
      { list: [
        '**Some results may qualify for removal.** Google and many sites take down certain content, such as exposed personal details or material that breaks their own rules. Your report marks the results that may qualify.',
        '**Some can be updated.** Old profiles, outdated listings and pages you control can often be corrected or taken down.',
        "**The rest has to be outranked.** When a result can't be removed, we build and strengthen accurate pages about you so they show up above it.",
      ] },
      { p: 'No honest firm can promise a removal, because the final decision belongs to Google or the site that published it. What we can do is tell you, result by result, what is realistic for your name.' },
      { button: { label: 'See plans and prices', url: s.pricingUrl } },
      talkBlock(s),
    ],
  };
}

export function leadDay7({ first, subject }, s) {
  return {
    kind: 'lead_d7', label: 'Your free audit', reason: leadReason(s),
    subject: 'Any questions about your audit?',
    preheader: "Our last note about your free audit. Your report stays yours.",
    blocks: [
      { p: hi(first) },
      { h: 'Any questions about your audit?' },
      { p: `This is our last note about your free audit for **${subject}**.` },
      { p: "If anything in it concerned you, the simplest next step is a short call. We'll go through your results and tell you plainly what we would do, what it would cost, and what we can't promise." },
      talkBlock(s),
      { p: "Not ready yet? That's fine. Your report stays yours, and you can reply to this email whenever you want to talk." },
      { small: "We won't send more emails about this audit." },
    ],
  };
}

// ---------- After the report is sent ----------

const reportReason = (s) => `You're receiving this because you asked for a free audit at ${s.siteHost}.`;

export function reportDay2({ first, subject, reportUrl }, s) {
  return {
    kind: 'report_d2', label: 'Your audit', reason: reportReason(s),
    subject: `Questions about your audit for ${subject}?`,
    preheader: 'A short call is the quickest way to know what to do next.',
    blocks: [
      { p: hi(first) },
      { h: 'Questions about your audit?' },
      { p: `Your report for **${subject}** shows what a stranger finds when they search. If anything in it surprised you, or you're not sure what matters most, a short call is the quickest way to sort it out.` },
      { p: "We'll go through your results with you, tell you plainly what we would do first, and what we can't promise." },
      talkBlock(s),
      { link: { label: 'Open your report again', url: reportUrl } },
    ],
  };
}

export function reportDay5({ first, subject, plan, planPrice, checkoutUrl, reportUrl }, s) {
  return {
    kind: 'report_d5', label: 'Your audit', reason: reportReason(s),
    subject: plan ? `The plan we recommend for ${subject}` : `Next steps for ${subject}`,
    preheader: plan ? `${plan}: what it covers and how to start.` : 'What we would do next, and how to reach us.',
    blocks: [
      { p: hi(first) },
      { h: plan ? `We recommend ${plan}.` : 'What we would do next.' },
      { p: plan
        ? `Based on what your audit found for **${subject}**, **${plan}**${planPrice ? ` (${planPrice})` : ''} is the plan that fits. Your report explains why, result by result.`
        : `Your report for **${subject}** lists what we found and what we would do about each result.` },
      ...(plan && checkoutUrl ? [{ button: { label: `Start ${plan}`, url: checkoutUrl } }] : []),
      { link: { label: 'Read the reasons in your report', url: reportUrl } },
      talkBlock(s, 'Talk it through first'),
      { small: "This is the last email we'll send about your audit unless you reply." },
    ],
  };
}

// ---------- After a purchase ----------

export function welcome({ first, plan }, s) {
  const name = s.advisor.split(' ')[0];
  return {
    kind: 'onboarding', label: 'Welcome',
    reason: `You're receiving this because you bought ${plan} from Protect My Brand.`,
    subject: `You're in: ${plan}. Here's what happens next`,
    preheader: 'Your plan is active. Here is what happens next.',
    blocks: [
      { p: hi(first) },
      { h: `Thanks for choosing ${plan}.` },
      { p: 'Your payment went through and your plan is active. Here is what happens next:' },
      { list: [
        `**Kickoff.** ${name} will contact you to set up a short kickoff call and confirm what matters most to you.`,
        '**Priorities.** We go through your audit results with you and agree what to tackle first.',
        '**Updates.** You hear from us by email as the work moves. Reply any time with a question.',
      ] },
      s.bookingUrl
        ? { button: { label: 'Pick a time for your kickoff call', url: s.bookingUrl } }
        : { p: 'Want to get started sooner? Reply with a few times that work for you.' },
      { small: 'Your receipt comes from our payment provider, Commas. To change or cancel your plan, reply to this email.' },
    ],
  };
}

export function protectOffer({ first, plan, protect, checkoutUrl }, s) {
  return {
    kind: 'protect_offer', label: 'Keep it protected',
    reason: `You're receiving this because you have a ${plan} plan with Protect My Brand.`,
    subject: 'Keep watch once the work is done',
    preheader: `New reviews, articles and posts can appear any time. ${protect.name} watches for them.`,
    blocks: [
      { p: hi(first) },
      { h: 'Keep watch once the work is done.' },
      { p: `${plan} changes what people find now. New reviews, articles and posts can appear at any time after that. **${protect.name}** watches for them, so you hear about a problem early instead of from a customer or a friend.` },
      { list: [
        `${protect.scope}.`,
        `${protect.price}${protect.per?.startsWith('/') ? protect.per : ` ${protect.per}`}. ${protect.cancellation || 'Cancel any time'}.`,
      ] },
      { button: { label: `Add ${protect.name}`, url: checkoutUrl } },
      { small: "Already covered, or not for you? Ignore this email. We won't send it again." },
    ],
  };
}

export function paymentFailed({ first, plan, recoveryUrl }, s) {
  return {
    kind: 'recovery', label: 'Billing',
    reason: `You're receiving this because you have a ${plan || 'Protect My Brand'} plan with Protect My Brand.`,
    subject: `Your payment for ${plan || 'your plan'} didn't go through`,
    preheader: 'Update your payment details to keep your plan active.',
    blocks: [
      { p: hi(first) },
      { h: "Your payment didn't go through." },
      { p: `We tried to charge your card for **${plan || 'your plan'}** and the payment failed. This usually means the card expired, changed, or was declined by the bank.` },
      recoveryUrl ? { button: { label: 'Update your payment details', url: recoveryUrl } } : { p: 'Reply to this email and we will send you a link to update your payment details.' },
      { p: 'Questions about your plan? Just reply.' },
    ],
  };
}

// ---------- "Which one is you?" (the scanner found several people with the name) ----------

export function identityCheck({ first, subject, url }, s) {
  return {
    kind: 'transactional', label: 'Your free audit', reason: leadReason(s),
    subject: `Which ${subject} are you?`,
    preheader: `We found more than one person named ${subject}. One minute keeps your audit on the right one.`,
    blocks: [
      { p: hi(first) },
      { h: `Which ${subject} are you?` },
      { p: `We started your free audit and found more than one person named **${subject}** online. Before we go further, show us which results are you, so the report is about you and not someone else.` },
      { button: { label: 'Show me the results', url } },
      { p: 'It takes about a minute. We continue your audit as soon as you answer.' },
      { p: 'Rather not click? Reply with where you work or a link to one of your profiles, and we’ll take it from there.' },
    ],
  };
}

export function identityReminder({ first, subject, url }, s) {
  return {
    kind: 'transactional', label: 'Your free audit', reason: leadReason(s),
    subject: `Your audit is waiting: which ${subject} are you?`,
    preheader: 'One answer and your free audit continues.',
    blocks: [
      { p: hi(first) },
      { p: `Your free audit is paused until we know which **${subject}** is you. There are several people with that name, and we don't want to send you a report about someone else.` },
      { button: { label: 'Show me the results', url } },
      { p: 'Or reply with where you work or a profile link. A person reads every reply.' },
    ],
  };
}

export const ALL_MESSAGES = { leadDay1, leadDay3, leadDay7, reportDay2, reportDay5, welcome, protectOffer, paymentFailed, identityCheck, identityReminder };

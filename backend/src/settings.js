// Site settings: every text and tile on the home page comes from here,
// so the admin can change them without touching code.
const { db } = require('./db');
const cache = require('./cache');

const DEFAULT_SITE = {
  brandName: 'NURSE',
  brandHighlight: 'SATHI',
  headerTagline: 'AIIMS • NORCET • PGI • ESIC Target',
  showLiveBadge: true,
  announcement: '',
  announcementLink: '',

  heroEmoji: '👩‍⚕️',
  heroEmblemText: 'Target High',
  heroKicker: 'Nursing Officer in the Making',
  heroSubtitle: 'AIIMS TARGET HIGH',
  heroRibbon: "Being a Part of Nurses' Future",
  heroDescription: 'Your Trusted Platform for Nursing Exam Preparation',

  modulesTitle: 'Preparation Modules',
  modulesBadge: 'NORCET 2026 Ready',
  modules: [
    { label: 'Mock Tests', sub: 'Live Series', icon: 'FileCheck2', color: 'blue', link: '/tests' },
    { label: 'PYQs', sub: 'Memory Based', icon: 'Clock', color: 'rose', link: '/tests?kind=pyq' },
    { label: 'Study Notes', sub: 'Gold Standard', icon: 'BookOpen', color: 'emerald', link: '/notes' },
    { label: 'Performance', sub: 'Rank & Metrics', icon: 'TrendingUp', color: 'orange', link: '/performance' },
    { label: 'High-Yield', sub: 'Priority Tips', icon: 'Flame', color: 'pink', link: '/notes?tab=exam' },
    { label: 'Explanations', sub: 'Why Wrong?', icon: 'HelpCircle', color: 'sky', link: '/explanations' },
  ],

  featuredTitle: 'Featured Live Tests',
  showJobsOnHome: true,
  jobsTitle: 'Latest Job Alerts',

  mottoText: '🩺 "Har Kadam Pe Aapka Sathi — Nurse Sathi"',
  mottoSub: 'Detailed Solutions • Instant All-India Rank • Clinical Tips',

  examCategories: ['AIIMS NORCET', 'PGI Chandigarh', 'ESIC / DSSSB'],
  cutoffLabel: 'NORCET 2026 Expected Cut-Off Benchmark',
  cutoffPercent: 50,
  contactEmail: '',
  helpline: '8290712098',
};

async function getSite() {
  return cache.wrap('settings:site', async () => {
    const row = await db('settings').where({ key: 'site' }).first();
    const saved = row ? db.fromJson(row.value, {}) : {};
    return { ...DEFAULT_SITE, ...saved };
  });
}

async function saveSite(patch) {
  const current = await getSite();
  const next = { ...current, ...patch };
  const exists = await db('settings').where({ key: 'site' }).first();
  if (exists) {
    await db('settings')
      .where({ key: 'site' })
      .update({ value: db.toJson(next), updated_at: db.fn.now() });
  } else {
    await db('settings').insert({ key: 'site', value: db.toJson(next) });
  }
  cache.clear('settings:');
  return next;
}

module.exports = { DEFAULT_SITE, getSite, saveSite };

const basePath = process.env.PAGES_BASE_PATH || '';

module.exports = {
  ci: {
    collect: {
      staticDistDir: process.env.LHCI_STATIC_DIR || 'out',
      url: [`http://localhost${basePath}/`],
      numberOfRuns: 3,
      settings: { onlyCategories: ['performance', 'seo', 'accessibility'] },
    },
    assert: {
      assertions: {
        'categories:seo': ['error', { minScore: 0.95 }],
        'categories:accessibility': ['warn', { minScore: 0.95 }],
        'categories:performance': ['warn', { minScore: 0.90, aggregationMethod: 'median' }],
        'is-crawlable': 'error',
      },
    },
    upload: { target: 'filesystem', outputDir: 'artifacts/lighthouse' },
  },
};

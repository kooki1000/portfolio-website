const NEW_TAB_SITES = /^https:\/\/(www\.)?(github|linkedin)\.com\//;

/** GitHub and LinkedIn open in a new tab, so the site stays open behind them. */
export const newTab = (href: string) =>
  NEW_TAB_SITES.test(href) ? { target: '_blank', rel: 'noopener' } : {};

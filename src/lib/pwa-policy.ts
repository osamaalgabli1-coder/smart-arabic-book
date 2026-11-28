export function refuseOfflineWorker(production: boolean, iframe: boolean, hostname: string, killSwitch: boolean, delegatedHost = '') {
  const host = hostname.toLowerCase();
  const label = host.split('.')[0] ?? '';
  const lovableDomain = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  return !production || iframe || killSwitch || Boolean(delegatedHost && host === delegatedHost) ||
    (lovableDomain && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label))) ||
    ['lovableproject.com', 'lovableproject-dev.com', 'beta.lovable.dev'].some(domain => host === domain || host.endsWith(`.${domain}`));
}

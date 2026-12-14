const config = require('../config');

/** GET with a timeout and a couple of retries for flaky responses. */
async function getText(url, { retries = 2, timeoutMs = 20000, headers = {} } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': `${config.appName}/0.2 (+${config.clientUrl})`, ...headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      const body = await res.text();
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
        err.permanent = true;
        throw err;
      }
      return body;
    } catch (err) {
      lastError = err;
      if (err.permanent || attempt === retries) break;
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1) ** 2));
    }
  }
  throw lastError;
}

module.exports = { getText };

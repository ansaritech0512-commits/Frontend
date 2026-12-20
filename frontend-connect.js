/* LiveRoom frontend connection patch.
 * Add this configuration near the top of your existing script.js.
 * Then update api() and the WebSocket constructor as described in README.txt.
 */
const API_BASE = 'https://mustak-production.up.railway.app';

// API request example (preserve your existing auth/header/error handling):
// fetch(`${API_BASE}/api${path}`, options);

// WebSocket URL example (preserve existing token and message logic):
// const wsUrl = `wss://mustak-production.up.railway.app/ws?token=${encodeURIComponent(auth.token)}`;
// ws = new WebSocket(wsUrl);

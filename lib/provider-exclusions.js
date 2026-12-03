// Adult-only upstream sources that must never be registered or bundled.
// Shared by the runtime adapter and the provider update script.
const EXCLUDED_PROVIDER_IDS = new Set(['missav', 'xhamster', 'pornhub']);

module.exports = { EXCLUDED_PROVIDER_IDS };

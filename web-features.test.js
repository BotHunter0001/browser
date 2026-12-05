const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...parts) => fs.readFileSync(path.join(__dirname, ...parts), 'utf8');
const html = read('public', 'index.html');
const app = read('public', 'app.js');
const css = read('public', 'style.css');
const server = read('server.js');

test('downloads library is reachable and has real queue controls', () => {
  for (const id of [
    'tabDownloadsBtn',
    'libDownloadsBadge',
    'libraryDownloadsContainer',
    'queuePlayerStream',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `${id} exists in index.html`);
  }

  assert.match(app, /tabDownloadsBtn\?\.addEventListener\('click',\s*\(\)\s*=>\s*switchLibraryTab\('downloads'\)\)/);
  assert.ok(app.includes("data-action=\"dl-toggle\""));
  assert.ok(app.includes("data-action=\"dl-cancel\""));
  assert.ok(app.includes("data-action=\"dl-remove\""));
  assert.ok(app.includes("action === 'queue-download'"));
  assert.ok(app.includes('function queueDownloadFromStream'));
  assert.ok(app.includes("apiDownload('', 'POST', body)"));
  assert.match(server, /app\.get\('\/api\/downloads\/:id\/file'/);
  assert.match(server, /res\.download\(file\.path, file\.filename/);
});

test('new searches and catalog loads cancel stale in-flight requests', () => {
  assert.ok(app.includes('function beginBrowseRequest'));
  assert.ok(app.includes('browseController?.abort()'));
  assert.ok(app.includes('isCurrentBrowseRequest(controller)'));
  assert.ok(app.includes("err?.name === 'AbortError'"));
  assert.ok(app.includes('controller.signal'));
  assert.ok(app.includes('const contextSnapshot = resultContext'));
});

test('search autocomplete, recent searches, and backup/import are wired', () => {
  assert.ok(html.includes('id="searchSuggestionsDropdown"'));
  assert.ok(html.includes('id="libraryExportBtn"'));
  assert.ok(html.includes('id="libraryImportBtn"'));
  assert.ok(html.includes('id="libraryImportFile"'));
  assert.ok(app.includes('function loadSearchSuggestions'));
  assert.ok(app.includes('function renderSearchSuggestions'));
  assert.ok(app.includes('function saveSearchTerm'));
  assert.ok(app.includes('function exportLibraryBackup'));
  assert.ok(app.includes('function importLibraryBackup'));
  assert.ok(app.includes("libraryExportBtn?.addEventListener('click', exportLibraryBackup)"));
  assert.ok(app.includes("libraryImportFile?.addEventListener('change'"));
});

test('player sleep timer and auto-next preference are implemented', () => {
  assert.ok(html.includes('id="sleepTimerSelect"'));
  assert.ok(html.includes('id="autoNextToggle"'));
  assert.ok(app.includes('function scheduleSleepTimer'));
  assert.ok(app.includes('function autoNextEnabled'));
  assert.ok(app.includes('AUTO_NEXT_STORAGE_KEY'));
  assert.ok(app.includes("sleepTimerSelect?.addEventListener('change'"));
  assert.ok(app.includes('videoPlayer.pause()'));
});

test('browser player exposes volume, fill mode, and complete keyboard shortcuts', () => {
  assert.ok(html.includes('id="playerVolume"'));
  assert.ok(html.includes('id="playerFitBtn"'));
  assert.ok(app.includes('function setPlayerVolume'));
  assert.ok(app.includes('function applyPlayerFill'));
  assert.ok(app.includes("localStorage.getItem(PLAYER_VOLUME_KEY)"));
  assert.ok(app.includes('raw === null ? NaN'), 'missing saved volume must not silence the player by default');
  assert.ok(app.includes("localStorage.getItem(PLAYER_FILL_KEY)"));
  assert.ok(app.includes("lower === 'j'"));
  assert.ok(app.includes("lower === 'p'"));
  assert.ok(app.includes("lower === 'c'"));
  assert.ok(app.includes("lower === 'a'"));
  assert.ok(app.includes("lower === 's'"));
  assert.ok(css.includes('.player-fill video'));
});

test('series player has a real next-episode button and series-only resolver', () => {
  assert.ok(html.includes('id="nextEpisodeBtn"'));
  assert.ok(html.includes('id="nextEpisodeBtnLabel"'));
  assert.ok(app.includes('function isSeriesMedia'));
  assert.ok(app.includes('function getSeriesEpisodeEntries'));
  assert.ok(app.includes('function getNextEpisodeContext'));
  assert.ok(app.includes('function updateNextEpisodeUi'));
  assert.ok(app.includes('data-audio='), 'episode buttons remember the active audio variant');
  assert.ok(app.includes('nextEpisodeBtn?.addEventListener'), 'next button is wired');
  assert.ok(app.includes("lower === 'n'"), 'N shortcut selects the next episode');
  assert.ok(app.includes('player-up-next'), 'the up-next card uses the working overlay class');
  assert.equal(app.includes("getElementById('playerSection')"), false, 'overlay must not target a missing element');
  assert.ok(app.includes("videoPlayerContainer || playerContainer"), 'overlay mounts inside the video frame');
  assert.ok(css.includes('.player-control-btn.hidden'), 'series-only button can actually be hidden');
});

test('series player can switch episodes without leaving playback', () => {
  for (const id of [
    'playerEpisodesBtn',
    'playerEpisodePicker',
    'closePlayerEpisodePicker',
    'playerEpisodeSeasonSelect',
    'playerEpisodeAudioBadge',
    'playerEpisodeList',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `${id} exists in the player`);
  }
  assert.ok(app.includes('function openPlayerEpisodePicker'));
  assert.ok(app.includes('function closePlayerEpisodePicker'));
  assert.ok(app.includes('function renderPlayerEpisodeList'));
  assert.ok(app.includes('async function playEpisodeContext'));
  assert.ok(app.includes("lower === 'e'"), 'E opens the episode picker');
  assert.ok(app.includes("key === 'Escape' && playerEpisodePicker"), 'Escape closes the episode picker');
  assert.ok(css.includes('.player-episode-picker'));
  assert.ok(css.includes('.player-episodes-btn'));
  assert.ok(css.includes('.video-player-container.picker-open'), 'the picker gets room on phones');
});

test('media cards show the release year on the poster', () => {
  assert.ok(app.includes('poster-year-badge'));
  assert.ok(app.includes('${year || item.tag ?'));
});

test('series audio defaults to original or English and shows one language at a time', () => {
  assert.ok(html.includes('id="seriesAudioSelect"'));
  assert.ok(!html.includes('All (English, Hindi, Original)'), 'the every-language option is gone');
  assert.match(html, /<option value="original" selected>Original Audio<\/option>/);
  assert.ok(app.includes('function defaultSeriesAudio'));
  assert.ok(app.includes("['original', 'english', 'hindi'].find((language) => available.has(language))"));
  assert.ok(app.includes('function populateSeriesSeasonOptions'));
  assert.ok(app.includes('populateSeriesSeasonOptions(activeMedia, seriesAudioSelect.value)'));
  assert.ok(app.includes('populateSeriesSeasonOptions(movie, seriesAudio)'));
  assert.ok(app.includes('function getSeriesSeasonVariants'), 'provider audio variants are deduped');
  assert.ok(app.includes("const variant = variants.find((entry) => entry.seasonNumber === selectedSeason)"));
  assert.ok(app.includes('getSeriesSeasonVariants(media, selectedAudio)'), 'next-episode walking skips duplicate variants');
  assert.ok(app.includes('function populateSeriesAudioOptions'), 'the audio dropdown is built from available tracks');
});

test('series View Sources selects the first episode before querying sources', () => {
  assert.ok(app.includes('function getFirstEpisodeContext'));
  assert.ok(app.includes('function markSelectedEpisode'));
  assert.match(app, /const firstEpisode = getFirstEpisodeContext\(activeMedia\)/);
  assert.match(app, /loadStreams\(firstEpisode\.streamId, firstEpisode\.provider, firstEpisode\)/);
  assert.ok(app.includes("querySelector('.episode-row.episode-selected')"));
  assert.ok(app.includes('episode-row flex items-center'));
  assert.ok(app.includes('aria-pressed="false"'));
  assert.ok(css.includes('.episode-row.episode-selected'));
  assert.ok(app.includes('markSelectedEpisode(\n    activeStreamContext.season'), 'playback highlights the active episode row');
});

test('provider bundle has a validated update path', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['providers:update'], 'node scripts/update-vega-providers.js');
  assert.equal(pkg.scripts['providers:check'], 'node scripts/update-vega-providers.js --check');

  const updater = read('scripts', 'update-vega-providers.js');
  assert.ok(updater.includes('Zenda-Cross/vega-providers'));
  assert.ok(updater.includes('@vega-provider'));
  assert.ok(updater.includes('new vm.Script'), 'downloaded modules are syntax-checked');
  assert.ok(updater.includes('.vega-backup'), 'the previous bundle is retained for rollback');
  assert.ok(fs.existsSync(path.join(__dirname, 'vega-manifest.json')));
  assert.ok(fs.existsSync(path.join(__dirname, 'vega-urls.json')));
  assert.ok(fs.existsSync(path.join(__dirname, 'vega-dist')));
});

test('player seek feedback shows target time, skipped amount, and buffering hint', () => {
  assert.ok(html.includes('id="playerSeekFeedback"'));
  assert.ok(html.includes('id="playerSeekTooltip"'));
  assert.ok(html.includes('id="playerSeekDelta"'));
  assert.ok(app.includes('function seekPlayerTo'));
  assert.ok(app.includes('function showSeekFeedback'));
  assert.ok(app.includes('function positionSeekTooltip'));
  assert.ok(app.includes('Seeking to ${formatPlayerTime'), 'unbuffered seeks show a buffering message');
  assert.ok(app.includes("event.preventDefault();\n  playerSeek.focus({ preventScroll: true });"));
  assert.ok(app.includes('Math.abs(event.clientX - activeScrub.startX) < 3'));
  assert.ok(app.includes('activeScrub.dragging = true;'));
  assert.ok(app.includes("playerSeek?.addEventListener('pointermove'"));
  assert.ok(app.includes('playerSeekFeedbackRange'));
  assert.ok(css.includes('touch-action: none;'));
  assert.ok(css.includes('.player-seek-feedback.show'));
  assert.ok(css.includes('.player-seek-tooltip.show'));
  assert.ok(css.includes('.player-up-next'));
});

test('security: no inline handlers remain and CSP forbids inline scripts', () => {
  assert.equal(/on(?:error|click|load|submit|change|input)\s*=\s*"/i.test(html + app), false);
  assert.equal(/script-src[^;]*'unsafe-inline'/i.test(server), false);
  assert.ok(server.includes("res.setHeader('Content-Security-Policy', csp)"));
  assert.ok(app.includes('function safeImageUrl'));
  assert.ok(app.includes("image.src = POSTER_FALLBACK"));
  assert.equal(/\$\{posterUrl\}/.test(app), true, 'posters still render through escaped URL values');
  assert.equal(/onerror\s*=\s*"/.test(app), false);
  const hlsScript = html.match(/<script[^>]+src="\/vendor\/hls\.min\.js"[^>]*>/);
  assert.ok(hlsScript, 'hls.js is loaded from the local vendor directory');
  assert.match(html, /hls\.js 1\.7\.4/, 'hls.js version is pinned in the source comment');
  assert.match(hlsScript[0], /integrity="sha384-[A-Za-z0-9+/=]+"/);
  assert.match(hlsScript[0], /crossorigin="anonymous"/);
  assert.ok(fs.statSync(path.join(__dirname, 'public', 'vendor', 'hls.min.js')).size > 500000);
  assert.ok(fs.existsSync(path.join(__dirname, 'public', 'vendor', 'hls.LICENSE')));
  assert.equal(/cdn\.jsdelivr/.test(html + server), false, 'playback has no CDN dependency');
});

test('downloads and proxy responses are bounded and validated', () => {
  assert.ok(server.includes('readBodyLimited'));
  assert.ok(server.includes('5 * 1024 * 1024'), 'HLS playlists are capped');
  assert.ok(server.includes('10 * 1024 * 1024'), 'posters are capped');
  assert.match(server, /assertSafeUrl\(url\)/);
  assert.match(server, /MAX_ITEMS_PER_REQUEST/);
  assert.match(server, /Cross-site request rejected/);
});

test('catalog aliases are registered before the provider parameter route', () => {
  const homepage = server.indexOf("'/api/catalog/homepage'");
  const provider = server.indexOf("'/api/catalog/:provider'");
  assert.ok(homepage > 0 && provider > homepage, 'static aliases win over :provider');
  assert.ok(server.includes("resources: ['catalog']"));
  assert.ok(server.includes('Unsupported catalog type'));
});

test('toast styling and accessible library tabs exist', () => {
  assert.ok(css.includes('.app-toast'));
  assert.ok(css.includes('.app-toast-visible'));
  assert.ok(html.includes('role="tablist"'));
  assert.ok(html.includes('role="tabpanel"'));
  assert.ok(html.includes('aria-selected="true"'));
  assert.ok(app.includes('role="option"'), 'suggestion options expose the listbox option role');
});

test('search results group by provider and hide providers with no results', () => {
  assert.ok(app.includes("resultContext.kind === 'search'"));
  assert.ok(app.includes('const groupsMap = new Map()'));
  assert.ok(app.includes('groupsMap.get(pKey).items.push(item)'));
  assert.ok(app.includes('col-span-full'), 'provider sections span the full results grid');
  assert.ok(app.includes(' across '), 'result count mentions providers');
  assert.ok(app.includes('function renderMediaCard(item)'), 'cards are shared between catalog and search');
  assert.ok(app.includes('providerDisplayName || item.provider'), 'cards show the provider name');
  assert.ok(app.includes('function providerDisplayLabel'), 'human-readable provider names are used in titles and empty states');
});

test('a selected provider only shows that provider content', () => {
  const providers = read('providers.js');
  assert.ok(providers.includes("const isAllSelected = !provider || provider === 'all'"));
  assert.ok(providers.includes("const isDramaAggregate = provider === 'all' && genre === 'drama'"));
  assert.ok(providers.includes('if (isAllSelected && (!items || items.length === 0) && catalogGroup)'));
  assert.ok(providers.includes("targetProvider !== 'movieBoxWeb'"), 'MovieBox fallback is gated to All Providers');
  assert.ok(providers.includes('A named provider shows only its own results'));
  assert.ok(server.includes("let provider = rawProv || 'all';"));
  assert.equal(providers.includes('Automatically fallback to searching other providers'), false);
  assert.ok(providers.includes('no single-provider overwrite'), 'drama rows are not overwritten by a primary catalog');
  assert.ok(read('vegaAdapter.js').includes('EXCLUDED_PROVIDER_IDS'), 'adult-only upstream providers are not registered');
});

test('provider picker has content filters and does not steal mobile focus', () => {
  const tags = read('lib', 'provider-tags.js');
  assert.ok(tags.includes("movies: 'Movies'"), 'filter labels are shared');
  assert.ok(html.includes('data-filter="movies"'), 'provider modal exposes a Movies filter');
  assert.ok(html.includes('data-filter="series"'), 'provider modal exposes a Web Series filter');
  assert.ok(html.includes('data-filter="hindi"'), 'provider modal exposes a Hindi filter');
  assert.ok(app.includes('p.tags.includes(activeFilter)'), 'filters match provider content tags');
  assert.ok(app.includes('providersSearchInput.blur()'), 'closing the picker dismisses the mobile keyboard');
  assert.ok(app.includes('document.activeElement.blur()'), 'opening the picker does not autofocus search');
});

test('provider picker leaves room for the provider list on phones', () => {
  for (const className of [
    'providers-modal-head',
    'providers-title-long',
    'providers-search-row',
    'providers-filter-pills',
    'providers-modal-footer',
    'provider-card-name',
  ]) {
    assert.ok(html.includes(className) || app.includes(className), `${className} is present`);
  }
  assert.ok(css.includes('height: 100dvh'), 'the picker uses the full phone height');
  assert.ok(css.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'), 'providers are two columns on phones');
  assert.ok(css.includes('flex-wrap: nowrap'), 'filter pills scroll horizontally instead of wrapping');
  assert.ok(css.includes('.providers-modal-footer'), 'the footer is tuned for phones');
});

test('moviebox catalog entries keep their release year', () => {
  const posts = read('vega-dist', 'movieBoxWeb', 'posts.js');
  assert.ok(posts.includes('releaseDate'), 'the trending payload release date is mapped');
  assert.ok(posts.includes('year'), 'the provider exposes a year on catalog posts');
  assert.ok(app.includes('metaParts.push(year)'), 'media cards render the year');
});

test('browse genre is not forwarded as a provider catalog filter', () => {
  assert.ok(server.includes("const filter = String(req.query.filter || '').trim()"));
  assert.ok(server.includes('Only an explicit `filter` query is forwarded'));
});

test('episode downloads include the series title, season and episode', () => {
  assert.ok(app.includes('function downloadEpisodeTag'));
  assert.ok(app.includes('function buildDownloadFilename'));
  assert.ok(app.includes("String(season).padStart(2, '0')"));
  assert.ok(app.includes("String(episode).padStart(2, '0')"));
  assert.ok(app.includes('buildDownloadFilename(activeMedia, activeStreamContext'));
});

test('4KHDHub scraper follows the live movie-card site', () => {
  const four = read('fourkdhhub.js');
  assert.ok(four.includes('https://4khdhub.one'));
  assert.ok(four.includes("$('.movie-card')"));
  assert.ok(four.includes('async catalog'));
});

test('media cards show honest metadata and accessible actions', () => {
  assert.ok(app.includes('function mediaQualityBadge'), 'quality badges come from real metadata');
  assert.ok(app.includes("return { label: '4K'"));
  assert.ok(app.includes("return { label: '1080p'"));
  assert.ok(!app.includes("'HD 1080p'"), 'cards no longer invent a 1080p label');
  assert.ok(!app.includes('4K Ultra HD'), 'cards no longer mark every 4KHDHub title as 4K');
  assert.ok(!app.includes('Watch Now'), 'the CTA matches what it actually does');
  assert.ok(app.includes('View Details'));
  assert.ok(app.includes('class="poster-hit"'), 'the poster is a keyboard-operable control');
  assert.ok(app.includes('aria-pressed="${inList ?'));
  assert.ok(app.includes("btn.setAttribute('aria-pressed', String(inList))"));
  assert.ok(app.includes('function watchlistButtonLabel'));
  assert.ok(app.includes('line-clamp-2 min-h-[2.5rem]'), 'long titles get two lines');
  assert.ok(app.includes('watchlist-btn'), 'watchlist controls use the shared size helper');
  assert.ok(app.includes('providerBadgeClass'), 'the provider is shown as a styled chip');
  assert.ok(css.includes('.media-card .poster-hit'), 'poster focus styles exist');
  assert.ok(css.includes('.media-card .watchlist-btn::after'), 'watchlist tap targets are enlarged');
  assert.ok(css.includes('transform: translateY(-5px)'));
  assert.ok(!css.includes('rotate(-0.3deg)'), 'hover no longer tilts the card');
  assert.ok(css.includes('prefers-reduced-motion'), 'card motion respects reduced-motion settings');
});

test('player shows the media title and episode during playback', () => {
  assert.ok(html.includes('id="playerNowPlaying"'), 'the player has a now-playing overlay');
  assert.ok(html.includes('id="playerMediaTitle"'), 'the overlay has a title element');
  assert.ok(app.includes("const playerMediaTitle = document.getElementById('playerMediaTitle')"));
  assert.ok(app.includes('downloadDisplayTitle(activeMedia, activeStreamContext)'));
  assert.ok(app.includes('playerMediaTitle.textContent = nowPlayingTitle'));
  assert.ok(app.includes("playerNowPlaying.setAttribute('aria-label', `Now playing: ${nowPlayingTitle}`)"));
  assert.ok(css.includes('.player-now-playing'));
  assert.ok(css.includes('.video-player-container:fullscreen .player-now-playing'));
  assert.ok(!html.includes('player-now-playing-label'), 'the overlay shows only the media name');
  assert.ok(
    css.includes('.video-player-container.controls-hidden .player-now-playing'),
    'the title hides together with the player controls'
  );
});

test('netlify deployment runs the Express server', () => {
  assert.ok(fs.existsSync(path.join(__dirname, 'netlify.toml')));
  assert.ok(fs.existsSync(path.join(__dirname, 'netlify', 'server', 'index.mjs')));
  const toml = read('netlify.toml');
  assert.ok(toml.includes('publish = "public"'));
  assert.ok(toml.includes('[server]'), 'the Express app runs as a Netlify Server');
  assert.ok(toml.includes('NODE_VERSION = "24"'), 'Netlify Server requires Node 24');
  assert.ok(toml.includes('includedFiles'), 'runtime-loaded provider files ship with the server');
  assert.ok(toml.includes('vega-dist/**'), 'the runtime-loaded provider bundle is included');
  assert.ok(fs.existsSync(path.join(__dirname, 'lib', 'provider-exclusions.js')), 'excluded provider ids are shared');
  const entry = read('netlify', 'server', 'index.mjs');
  assert.ok(entry.includes('startServer'), 'the entrypoint starts the Express app');
  assert.ok(server.includes('module.exports = app;'), 'Vercel receives an Express handler as the default export');
  assert.ok(server.includes('module.exports.startServer = startServer;'));
  assert.ok(server.includes('require.main === module'));
});

test('vercel deployment ships runtime-loaded provider files', () => {
  const vercel = JSON.parse(read('vercel.json'));
  const fn = vercel.functions['server.js'];
  assert.ok(fn, 'server.js is the Vercel function');
  assert.equal(typeof fn.includeFiles, 'string', 'Vercel requires includeFiles to be a glob string');
  assert.ok(fn.includeFiles.includes('vega-dist/**'));
  assert.ok(fn.includeFiles.includes('vega-manifest.json'));
  assert.ok(fn.includeFiles.includes('public/**'));
  assert.ok(fn.includeFiles.length <= 256, 'Vercel caps includeFiles at 256 characters');
});

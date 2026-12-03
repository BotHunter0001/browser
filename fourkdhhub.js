// fourkdhhub.js
const cheerio = require('cheerio');

// 4khdhub.site is a parked domain. The live site is 4khdhub.one and uses a
// `movie-card` grid instead of the old WordPress article markup.
const BASE = (process.env.FOURKDH_BASE || 'https://4khdhub.one').replace(/\/$/, '');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// Regex shared with seasonParser — matches "s01", "s01e02", "season 1" etc.
// Using a word-boundary check so "S0cial" or "S0mething" doesn't misfire.
const SERIES_TITLE_RE = /\b(season|series)\s*\d+|\bs\d{2}e\d{2}\b|\bs\d{2}\b/i;
const EPISODE_META_RE = /\bS\d{1,2}\s*E\d{1,3}\b/i;

function absoluteUrl(href) {
  try {
    return new URL(String(href || '').trim(), BASE).href;
  } catch {
    return '';
  }
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function parseEpisodeSeasons($, pageUrl) {
  const episodes = [];
  const seen = new Set();

  $('.episode-download-item').each((_, el) => {
    const $el = $(el);
    const fileTitle = cleanText($el.find('.episode-file-title').first().text());
    const match = fileTitle.match(/\bS(\d{1,2})\s*E(\d{1,3})\b/i);
    if (!match) return;

    const seasonNumber = Number(match[1]);
    const episodeNumber = Number(match[2]);
    const key = `${seasonNumber}:${episodeNumber}`;
    if (seen.has(key)) return;

    const link = absoluteUrl($el.find('a[href]').first().attr('href'));
    if (!link) return;
    seen.add(key);

    const streamId = `${pageUrl}#4khdhub-episode=${seasonNumber}:${episodeNumber}`;
    episodes.push({
      title: `S${String(seasonNumber).padStart(2, '0')}E${String(episodeNumber).padStart(2, '0')}`,
      episodeNumber,
      seasonNumber,
      audio: 'original',
      streamId,
      link: streamId,
    });
  });

  const seasons = [];
  const bySeason = new Map();
  for (const episode of episodes) {
    let season = bySeason.get(episode.seasonNumber);
    if (!season) {
      season = {
        seasonNumber: episode.seasonNumber,
        title: `Season ${episode.seasonNumber}`,
        episodes: [],
      };
      bySeason.set(episode.seasonNumber, season);
      seasons.push(season);
    }
    season.episodes.push(episode);
  }

  seasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
  for (const season of seasons) season.episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
  return seasons;
}

function parseCards($) {
  const items = [];
  const seen = new Set();

  $('.movie-card').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('href');
    if (!href) return;

    const link = absoluteUrl(href);
    if (!link || seen.has(link)) return;

    const title = cleanText(
      $el.find('.movie-card-title').first().text() ||
      $el.attr('aria-label')?.replace(/\s+details$/i, '') ||
      $el.find('img').first().attr('alt')
    );
    if (!title) return;

    const meta = cleanText($el.find('.movie-card-meta').first().text());
    const formats = cleanText($el.find('.movie-card-format').map((_, node) => $(node).text()).get().join(' '));
    const yearMatch = `${title} ${meta}`.match(/\b(19\d{2}|20\d{2})\b/);
    const poster = $el.find('img').first().attr('src') || $el.find('img').first().attr('data-src');
    const isSeries = EPISODE_META_RE.test(meta) ||
      SERIES_TITLE_RE.test(title) ||
      /\bseries\b/i.test(formats);

    seen.add(link);
    items.push({
      subjectId: link,
      title,
      year: yearMatch ? Number(yearMatch[1]) : null,
      poster: poster ? absoluteUrl(poster) : null,
      type: isSeries ? 'series' : 'movie',
      provider: '4khdhub',
    });
  });

  return items;
}

async function fetchPage(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(6000),
    headers: {
      'User-Agent': UA,
      'Accept': 'text/html,application/xhtml+xml',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

class FourKHDHubProvider {
  constructor() {
    this.name = '4khdhub';
    this.displayName = '4KHDHub';
  }

  async search(query) {
    if (!query) return [];
    try {
      const html = await fetchPage(`${BASE}/?s=${encodeURIComponent(query)}`);
      return parseCards(cheerio.load(html));
    } catch {
      return [];
    }
  }

  async catalog(filter = '', page = 1) {
    try {
      // The site exposes numbered archive pages as /page/N/.
      const url = page > 1 ? `${BASE}/page/${page}/` : `${BASE}/`;
      const html = await fetchPage(url);
      return parseCards(cheerio.load(html));
    } catch {
      return [];
    }
  }

  async details(id) {
    try {
      const url = absoluteUrl(id);
      if (!url) throw new Error('Invalid 4KHDHub link');
      const html = await fetchPage(url);
      const $ = cheerio.load(html);

      const title = cleanText($('h1.page-title').first().text()) ||
        cleanText($('meta[property="og:title"]').attr('content')) ||
        cleanText($('title').text());
      const description = cleanText(
        $('meta[property="og:description"]').attr('content') ||
        $('meta[name="description"]').attr('content') ||
        $('.movie-description, .description, .synopsis, .storyline').first().text()
      );
      const poster = $('meta[property="og:image"]').attr('content') ||
        $('.poster-image').first().attr('src') ||
        $('.poster-container img').first().attr('src');
      const yearMatch = title.match(/\b(19\d{2}|20\d{2})\b/);
      const seasons = parseEpisodeSeasons($, url);
      const isSeries = seasons.length > 0 ||
        $('.episode-title, .episode-item').length > 0 ||
        SERIES_TITLE_RE.test(title);

      return {
        subjectId: url,
        title,
        description: description || 'Synopsis available on provider page.',
        year: yearMatch ? Number(yearMatch[1]) : null,
        poster: poster ? absoluteUrl(poster) : null,
        genres: [],
        duration: null,
        rating: null,
        type: isSeries ? 'series' : 'movie',
        seasons,
        provider: '4khdhub',
      };
    } catch (err) {
      throw new Error(`4KHDHub details failed: ${err.message}`);
    }
  }

  async streams(id) {
    try {
      const url = absoluteUrl(id);
      if (!url) return [];
      const html = await fetchPage(url);
      const $ = cheerio.load(html);

      const episodeMatch = String(id).match(/#4khdhub-episode=(\d+):(\d+)/i);
      const wantedTag = episodeMatch
        ? `S${String(episodeMatch[1]).padStart(2, '0')}E${String(episodeMatch[2]).padStart(2, '0')}`
        : '';

      const links = [];
      const seen = new Set();
      $('a[href]').each((_, el) => {
        const $el = $(el);
        const href = $el.attr('href');
        if (!href || href.startsWith('#')) return;

        const text = cleanText($el.text());
        const looksLikeDownload = /hubcloud|greenmotors|drive\.google|gadgets|filepress|download/i.test(href) ||
          /download|hubcloud|direct/i.test(text);
        if (!looksLikeDownload) return;

        const container = $el.closest('.episode-download-item, .episode-item, .download-item');
        const fileInfo = cleanText(
          container.find('.episode-file-title, .episode-quality, .episode-title, .file-title, .download-header').first().text()
        );
        if (wantedTag && !fileInfo.toUpperCase().includes(wantedTag)) return;

        const link = absoluteUrl(href);
        if (!link || seen.has(link)) return;
        seen.add(link);

        const qualityMatch = fileInfo.match(/\b(2160p|1080p|720p|480p|4K|UHD)\b/i);
        links.push({
          label: qualityMatch ? qualityMatch[1] : (text || 'Download'),
          resolverUrl: link,
          directFile: /\.(mp4|mkv|webm|mov|avi|ts)(?:[?#]|$)/i.test(link),
        });
      });

      if (links.length === 0) return [];

      const resolved = await Promise.allSettled(
        links.slice(0, 4).map((link) => this.resolveDownloadLink(link.resolverUrl, 0))
      );
      const mirrors = links.slice(0, 4).map((link, index) => {
        const result = resolved[index];
        const direct = result.status === 'fulfilled' ? result.value : null;
        return direct
          ? { ...link, resolverUrl: direct, directFile: true }
          : link;
      }).filter((mirror) => mirror.resolverUrl);

      if (mirrors.length === 0) return [];

      const pageTitle = cleanText($('h1.page-title').first().text()) || 'Video';
      return [{
        provider: '4KHDHub',
        filename: `${pageTitle}${wantedTag ? ` ${wantedTag}` : ''}`,
        quality: mirrors[0].label || '1080p',
        codec: null,
        language: null,
        sizeBytes: null,
        season: null,
        episode: null,
        mirrors,
      }];
    } catch {
      return [];
    }
  }

  async resolveDownloadLink(url, depth) {
    if (depth > 2 || !/^https?:\/\//i.test(String(url || ''))) return null;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      headers: { 'User-Agent': UA },
    });
    if (!res.ok) return null;

    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    if (/^(video|audio)\//.test(contentType)) return url;
    if (!contentType.includes('html')) return null;

    const html = await res.text();
    const $ = cheerio.load(html);

    const candidates = [
      $('a.download[href]').first().attr('href'),
      $('a[href*="hubcloud"]').first().attr('href'),
      $('a[href*="drive.google"]').first().attr('href'),
      $('a[href*="gadgets"]').first().attr('href'),
      $('a[href*="filepress"]').first().attr('href'),
      $('meta[http-equiv="refresh"]').attr('content')?.replace(/^\s*\d+\s*;\s*url=/i, ''),
    ].filter(Boolean);

    if (candidates.length === 0) {
      const script = html.match(/window\.location(?:\.href)?\s*=\s*['"]([^'"]+)['"]/i);
      if (script) candidates.push(script[1]);
    }

    for (const candidate of candidates) {
      const next = absoluteUrl(candidate);
      if (!next || next === url) continue;
      if (/\.(mp4|mkv|webm|mov|avi|ts)(?:[?#]|$)/i.test(next)) return next;

      const resolved = await this.resolveDownloadLink(next, depth + 1);
      if (resolved) return resolved;
    }

    return null;
  }

  async resolveHubCloud(url) {
    try {
      return await this.resolveDownloadLink(url, 0);
    } catch {
      return null;
    }
  }
}

module.exports = { FourKHDHubProvider };

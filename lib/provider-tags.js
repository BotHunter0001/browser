/**
 * lib/provider-tags.js
 *
 * Content tags used by the provider picker filters. A provider can belong to
 * several groups (for example 4KHDHub serves both movies and series, with
 * Hindi and English audio), so every filter is an OR match.
 */

const TAG_LABELS = {
  all: 'All',
  movies: 'Movies',
  series: 'Web Series',
  anime: 'Anime',
  drama: 'Drama',
  hindi: 'Hindi',
  hollywood: 'Hollywood',
  live: 'Live TV',
  bdix: 'BDIX',
};

// Kept explicit so the filter reflects what each source actually offers rather
// than guessing from a generic "global" manifest type.
const PROVIDER_TAGS = {
  hiAnime: ['anime', 'series', 'hindi'],
  addon: ['movies', 'series', 'hollywood'],
  '4khdhub': ['movies', 'series', 'hindi', 'hollywood'],
  circleftp: ['movies', 'hindi', 'bdix'],
  dhakaflix: ['movies', 'series', 'hindi', 'bdix'],
  vega: ['movies', 'series', 'hindi', 'hollywood'],
  autoEmbed: ['movies', 'series', 'hollywood'],
  cncverse: ['movies', 'series', 'hindi'],
  drive: ['movies', 'series', 'hindi'],
  '1cinevood': ['movies', 'series', 'hindi'],
  katmovies: ['movies', 'series', 'hindi', 'hollywood'],
  mod: ['movies', 'series', 'hindi', 'hollywood'],
  uhd: ['movies', 'series', 'hindi', 'hollywood'],
  movieBoxWeb: ['movies', 'series', 'anime', 'drama', 'hindi', 'hollywood'],
  movieBoxApp: ['movies', 'series', 'anime', 'drama', 'hindi', 'hollywood'],
  gokuHD: ['anime', 'series', 'hindi'],
  dramacool: ['drama', 'series', 'hindi'],
  eonMovies: ['movies', 'series', 'hindi'],
  movies4u: ['movies', 'series', 'hindi', 'hollywood'],
  zeefliz: ['movies', 'series', 'hindi'],
  netflixMirror: ['movies', 'series', 'hollywood'],
  primeMirror: ['movies', 'series', 'hollywood'],
  disneyMirror: ['movies', 'series', 'hollywood'],
  hdhub4u: ['movies', 'series', 'hindi', 'hollywood'],
  moviezwap: ['movies', 'hindi'],
  showbox: ['movies', 'series', 'hollywood'],
  kissKh: ['drama', 'series'],
  luxMovies: ['movies', 'hindi'],
  topmovies: ['movies', 'hindi'],
  torrentio: ['movies', 'series', 'hollywood'],
  anikoto: ['anime', 'series'],
  kickAssAnime: ['anime', 'series'],
  animesub: ['anime', 'series'],
  castle: ['movies', 'series', 'hollywood'],
  animesalt: ['anime', 'series'],
  animeworld: ['anime', 'series'],
  movielinkdb: ['movies', 'series', 'hindi', 'bdix'],
  mxplayer: ['movies', 'series', 'hindi'],
  youtube: ['movies', 'series', 'hollywood', 'live'],
  kartoons: ['anime', 'series'],
  internetArchive: ['movies', 'series', 'hollywood'],
  rareanimes: ['anime', 'series', 'hindi'],
  durbinLive: ['live', 'hindi'],
  liveTgTv: ['live', 'hindi'],
  aniDream: ['anime', 'series'],
  extraflix: ['movies', 'series', 'hindi', 'hollywood'],
  kartoons2: ['anime', 'series'],
  mkvDrama: ['drama', 'series', 'hindi'],
  cinemaLuxe: ['drama', 'series', 'hindi'],
  Joya9tv: ['drama', 'series', 'hindi'],
};

function tagsForProvider(id, provider = {}) {
  const explicit = PROVIDER_TAGS[id];
  if (explicit) return explicit.slice();

  const tags = new Set();
  const type = String(provider.type || provider.category || '').toLowerCase();
  const name = String(provider.displayName || provider.name || id || '').toLowerCase();
  const haystack = `${type} ${name}`;

  if (type === 'anime' || /anime/.test(haystack)) {
    tags.add('anime');
    tags.add('series');
  } else if (/drama/.test(haystack)) {
    tags.add('drama');
    tags.add('series');
  } else {
    tags.add('movies');
    tags.add('series');
  }

  if (/hindi|india|bollywood|desi/.test(haystack)) tags.add('hindi');
  if (/english|hollywood|global|usa|uk/.test(haystack)) tags.add('hollywood');
  if (/live/.test(haystack)) tags.add('live');
  if (/bdix|ftp/.test(haystack)) tags.add('bdix');

  return [...tags];
}

module.exports = { TAG_LABELS, PROVIDER_TAGS, tagsForProvider };

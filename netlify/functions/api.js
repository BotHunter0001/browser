// Netlify Function adapter for the CineSphere Express API.
//
// Netlify serves the static client from public/ and forwards /api/* (plus the
// Stremio catalog routes) here. serverless-http converts the Netlify/Lambda
// event into the Node request/response pair Express expects.
//
// Important limits of serverless hosting:
// - Long-lived media proxying and multi-GB downloads are not supported by
//   Netlify Functions (execution time and response-size limits). For full
//   playback/download support run `npm start` on a persistent Node host.
const serverless = require('serverless-http');
const { app } = require('../../server');

const handler = serverless(app, {
  basePath: '/.netlify/functions/api',
  binary: ['image/*', 'video/*', 'application/octet-stream'],
});

exports.handler = async (event, context) => handler(event, context);

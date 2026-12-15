const serverless = require('serverless-http');
const app = require('./app');

const baseHandler = serverless(app);

function normalizeApiPath(rawPath) {
  if (!rawPath) return rawPath;
  const prefix = '/.netlify/functions/api';
  if (rawPath.startsWith(prefix)) {
    const rest = rawPath.slice(prefix.length);
    return `/api${rest.startsWith('/') ? rest : rest ? `/${rest}` : ''}`;
  }
  return rawPath;
}

module.exports.handler = async (event, context) => {
  const normalizedEvent = {
    ...event,
    path: normalizeApiPath(event.path),
    rawPath: normalizeApiPath(event.rawPath),
  };
  return baseHandler(normalizedEvent, context);
};

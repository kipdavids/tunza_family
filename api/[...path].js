import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const app = require('../server/server.js');

export default async function handler(req, res) {
  await app.ensureDb();
  return app(req, res);
}

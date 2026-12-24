const { app, initDb } = require('../backend/server');

let dbInitPromise = null;

module.exports = async (req, res) => {
  if (!dbInitPromise) {
    dbInitPromise = initDb().catch((err) => {
      console.error('Database initialization warning on serverless cold start:', err.message);
      dbInitPromise = null;
    });
  }
  await dbInitPromise;
  return app(req, res);
};

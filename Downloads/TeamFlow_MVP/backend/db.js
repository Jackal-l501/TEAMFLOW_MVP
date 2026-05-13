const { spawnSync } = require('child_process');

const query = (sql, retries = 5) => {
  let lastError;
  for (let i = 0; i < retries; i++) {
    try {
      const result = spawnSync('team-db', [sql]);
      const stdout = result.stdout.toString().trim();
      const stderr = result.stderr.toString().trim();

      if (result.status !== 0) {
        if (stderr.includes('Locking error') || stderr.includes('database is locked') || stderr.includes('failed to pull')) {
          lastError = new Error(stderr);
          // Wait longer each time
          const waitTime = (i + 1) * 1;
          spawnSync('sleep', [waitTime.toString()]);
          continue;
        }
        throw new Error(stderr || 'Unknown database error');
      }

      if (!stdout) {
        return [];
      }

      return JSON.parse(stdout);
    } catch (error) {
      if (error instanceof SyntaxError) {
         console.error('Failed to parse JSON. stdout:', result.stdout.toString());
         throw new Error('Database response parse error');
      }
      throw error;
    }
  }
  console.error('Database query error after retries:', lastError.message);
  throw lastError;
};

module.exports = { query };

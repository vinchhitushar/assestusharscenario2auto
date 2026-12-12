const fs = require('fs');
const path = require('path');

const LOG_DIR = path.resolve(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'execution.log');

fs.mkdirSync(LOG_DIR, { recursive: true });

function write(level, scope, message) {
  const line = `${new Date().toISOString()} [${level}] [${scope}] ${message}`;
  console.log(line);
  fs.appendFileSync(LOG_FILE, `${line}\n`);
}

/**
 * Creates a logger bound to a scope (usually a page object or test name),
 * writing timestamped entries to the console and to logs/execution.log.
 */
function createLogger(scope) {
  return {
    info: (message) => write('INFO', scope, message),
    warn: (message) => write('WARN', scope, message),
    error: (message) => write('ERROR', scope, message),
  };
}

module.exports = { createLogger };

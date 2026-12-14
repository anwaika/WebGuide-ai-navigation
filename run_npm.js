const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, 'npm_output_log.txt');
fs.writeFileSync(logFile, 'Starting npm install diagnostic...\n');

try {
  console.log('Running npm install via execSync...');
  const output = execSync('npm install --registry=https://registry.npmmirror.com --no-audit --no-fund --no-progress', {
    cwd: __dirname,
    encoding: 'utf8',
    stdio: 'pipe'
  });
  fs.appendFileSync(logFile, 'INSTALL SUCCESS:\n' + output + '\n');
  console.log('npm install completed successfully!');
} catch (error) {
  fs.appendFileSync(logFile, 'INSTALL FAILED:\n');
  if (error.stdout) fs.appendFileSync(logFile, 'STDOUT:\n' + error.stdout + '\n');
  if (error.stderr) fs.appendFileSync(logFile, 'STDERR:\n' + error.stderr + '\n');
  fs.appendFileSync(logFile, 'MESSAGE:\n' + error.message + '\n');
  console.error('npm install failed. Check npm_output_log.txt');
}

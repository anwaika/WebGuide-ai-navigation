const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const srcDir = __dirname;
const tempDir = path.join(os.homedir(), '.gemini', 'antigravity', 'webguide_build_temp');
const distDest = path.join(srcDir, 'dist');

console.log('--- WebGuide Out-of-OneDrive Build Process ---');

// 1. Prepare clean temp directory
if (fs.existsSync(tempDir)) {
  console.log('Cleaning existing temp build directory...');
  fs.rmSync(tempDir, { recursive: true, force: true });
}
fs.mkdirSync(tempDir, { recursive: true });

// 2. Copy project files
console.log('Copying project files to temp build directory...');
const filesToCopy = [
  'package.json',
  'tsconfig.json',
  'tailwind.config.js',
  'postcss.config.js',
  'vite.config.ts',
  'manifest.json',
  'create_icons.js'
];

filesToCopy.forEach(file => {
  const srcFile = path.join(srcDir, file);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, path.join(tempDir, file));
  }
});

const srcFolder = path.join(srcDir, 'src');
if (fs.existsSync(srcFolder)) {
  fs.cpSync(srcFolder, path.join(tempDir, 'src'), { recursive: true });
}

const publicFolder = path.join(srcDir, 'public');
if (fs.existsSync(publicFolder)) {
  fs.cpSync(publicFolder, path.join(tempDir, 'public'), { recursive: true });
}

try {
  // 3. Install packages in non-synced AppData directory
  console.log('Running npm install in AppData build folder (this bypasses OneDrive locks)...');
  execSync('npm install --no-audit --no-fund --no-progress --registry=https://registry.npmmirror.com', {
    cwd: tempDir,
    stdio: 'inherit',
    env: { ...process.env, CI: 'true', NPM_CONFIG_YES: 'true' }
  });

  // 4. Generate icons
  console.log('Generating icons...');
  execSync('node create_icons.js', { cwd: tempDir, stdio: 'inherit' });

  // 5. Run build compile
  console.log('Compiling React and bundling extension (vite build)...');
  execSync('npm run build', { cwd: tempDir, stdio: 'inherit' });

  // 6. Copy output back to workspace
  console.log('Copying compiled dist/ bundle back to workspace...');
  if (process.platform === 'win32') {
    console.log('Using Windows xcopy to bypass OneDrive file sync locks...');
    try {
      execSync(`xcopy "${path.join(tempDir, 'dist')}" "${distDest}" /E /I /Y`);
    } catch (e) {
      console.error('Xcopy failed:', e.message);
      throw e;
    }
  } else {
    if (!fs.existsSync(distDest)) {
      fs.mkdirSync(distDest, { recursive: true });
    }
    fs.cpSync(path.join(tempDir, 'dist'), distDest, { recursive: true, force: true });
  }

  console.log('--- BUILD COMPLETED SUCCESSFULLY ---');
  console.log(`The compiled Chrome extension is ready in: ${distDest}`);
} catch (error) {
  console.error('Build process failed:', error.message);
  process.exit(1);
}

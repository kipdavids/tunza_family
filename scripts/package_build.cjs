const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const tarBin = process.platform === 'win32'
  ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe')
  : '/usr/bin/tar';

function copyFolderSync(from, to, excludeDirs = []) {
  if (!fs.existsSync(to)) {
    fs.mkdirSync(to, { recursive: true });
  }
  fs.readdirSync(from).forEach(element => {
    if (excludeDirs.includes(element)) return;
    const fromPath = path.join(from, element);
    const toPath = path.join(to, element);
    if (fs.lstatSync(fromPath).isDirectory()) {
      copyFolderSync(fromPath, toPath, excludeDirs);
    } else {
      fs.copyFileSync(fromPath, toPath);
    }
  });
}

console.log('📦 Building Tunza deployment packages (cPanel / subpath)...');

try {
  // 1. Build Vue 3 Frontend
  console.log('🏗️ 1/4 Compiling Vue 3 frontend...');
  execFileSync(process.execPath, [path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'], { stdio: 'inherit', cwd: projectRoot });

  const distPath = path.join(projectRoot, 'dist');
  const serverPublic = path.join(projectRoot, 'server', 'public');
  const htaccessSrc = path.join(projectRoot, '.htaccess');

  // Copy dist to server/public
  copyFolderSync(distPath, serverPublic);
  if (fs.existsSync(htaccessSrc)) {
    fs.copyFileSync(htaccessSrc, path.join(serverPublic, '.htaccess'));
  }

  // 2. Package tunza_public_html.zip (just the static files for public_html/tunza)
  console.log('📁 2/4 Zipping public_html/tunza frontend package...');
  const staticZip = path.join(projectRoot, 'tunza_public_html.zip');
  if (fs.existsSync(staticZip)) {
    try { fs.unlinkSync(staticZip); } catch (e) {}
  }
  const staticItems = fs.readdirSync(serverPublic);
  execFileSync(tarBin, ['-a', '-cf', staticZip, '-C', serverPublic, ...staticItems], { stdio: 'inherit' });

  // 3. Package tunza_backend.zip (for Node backend)
  console.log('⚙️ 3/4 Zipping Node backend package...');
  const tempBackend = path.join(projectRoot, 'temp_backend');
  if (fs.existsSync(tempBackend)) {
    fs.rmSync(tempBackend, { recursive: true, force: true });
  }
  copyFolderSync(path.join(projectRoot, 'server'), tempBackend, ['node_modules', 'public']);

  const backendZip = path.join(projectRoot, 'tunza_backend.zip');
  if (fs.existsSync(backendZip)) {
    try { fs.unlinkSync(backendZip); } catch (e) {}
  }
  const backendItems = fs.readdirSync(tempBackend);
  execFileSync(tarBin, ['-a', '-cf', backendZip, '-C', tempBackend, ...backendItems], { stdio: 'inherit' });
  fs.rmSync(tempBackend, { recursive: true, force: true, maxRetries: 3 });

  // 4. Combined all-in-one zip
  console.log('📦 4/4 Creating all-in-one cPanel build...');
  const tempAll = path.join(projectRoot, 'temp_all');
  if (fs.existsSync(tempAll)) {
    fs.rmSync(tempAll, { recursive: true, force: true });
  }
  copyFolderSync(path.join(projectRoot, 'server'), tempAll, ['node_modules']);
  const allZip = path.join(projectRoot, 'tunza_cpanel_build.zip');
  if (fs.existsSync(allZip)) {
    try { fs.unlinkSync(allZip); } catch (e) {}
  }
  const allItems = fs.readdirSync(tempAll);
  execFileSync(tarBin, ['-a', '-cf', allZip, '-C', tempAll, ...allItems], { stdio: 'inherit' });
  fs.rmSync(tempAll, { recursive: true, force: true, maxRetries: 3 });

  console.log('\n=======================================================');
  console.log('🎉 BUILDS READY FOR OPTION B:');
  console.log('  1. tunza_public_html.zip -> Upload & unzip in: public_html/tunza/');
  console.log('  2. tunza_backend.zip     -> Upload & start with Node.js on port 4100');
  console.log('=======================================================');
} catch (err) {
  console.error('❌ Build failed:', err);
  process.exit(1);
}

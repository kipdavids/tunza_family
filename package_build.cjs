const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function copyFolderSync(from, to, excludeDirs = []) {
  if (!fs.existsSync(to)) {
    fs.mkdirSync(to, { recursive: true });
  }
  fs.readdirSync(from).forEach(element => {
    if (excludeDirs.includes(element)) {
      return;
    }
    const fromPath = path.join(from, element);
    const toPath = path.join(to, element);
    if (fs.lstatSync(fromPath).isDirectory()) {
      copyFolderSync(fromPath, toPath, excludeDirs);
    } else {
      fs.copyFileSync(fromPath, toPath);
    }
  });
}

console.log('📦 Starting Tunza production packaging process for dukadash.co.ke/tunza...');

try {
  // 1. Run Vite build
  console.log('🏗️ Building Vue 3 frontend with Vite...');
  execSync('npm run build', { stdio: 'inherit', cwd: __dirname });

  // 2. Copy build files to server/public
  console.log('📂 Injecting static frontend assets into server/public...');
  const distPath = path.join(__dirname, 'dist');
  const publicPath = path.join(__dirname, 'server', 'public');

  if (!fs.existsSync(publicPath)) {
    fs.mkdirSync(publicPath, { recursive: true });
  }

  copyFolderSync(distPath, publicPath);

  // Also copy .htaccess to server/public
  const htaccessSrc = path.join(__dirname, '.htaccess');
  if (fs.existsSync(htaccessSrc)) {
    fs.copyFileSync(htaccessSrc, path.join(publicPath, '.htaccess'));
  }

  console.log('✅ Frontend successfully copied into server public assets.');

  // 3. Prepare temporary folder for compression (excluding node_modules)
  console.log('📂 Preparing deployment files (excluding node_modules)...');
  const tempBuildPath = path.join(__dirname, 'temp_server_build');
  if (fs.existsSync(tempBuildPath)) {
    fs.rmSync(tempBuildPath, { recursive: true, force: true });
  }

  copyFolderSync(path.join(__dirname, 'server'), tempBuildPath, ['node_modules']);
  console.log('✅ Server files prepared.');

  // 4. Compress the temp folder into zip
  console.log('🤐 Zipping server folder for cPanel/DirectAdmin...');
  const zipPath = path.join(__dirname, 'tunza_cpanel_build.zip');

  if (fs.existsSync(zipPath)) {
    try {
      fs.unlinkSync(zipPath);
    } catch (e) {
      console.warn('⚠️ Existing zip file locked, overwriting in place...');
    }
  }

  const itemsToZip = fs.readdirSync(tempBuildPath);
  console.log(`Building clean ZIP package (${itemsToZip.length} top-level items)...`);
  execSync(`tar -a -cf "${zipPath}" -C "${tempBuildPath}" ${itemsToZip.map(item => `"${item}"`).join(' ')}`, { stdio: 'inherit' });
  console.log(`✅ Success! Created deployment package at: tunza_cpanel_build.zip`);

  // Cleanup temp folder
  console.log('🧹 Cleaning up temporary build files...');
  try {
    fs.rmSync(tempBuildPath, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    console.log('✅ Temporary build files cleaned up.');
  } catch (cleanErr) {
    console.warn('⚠️ Temp cleanup warning, skipping safely.');
  }

  console.log('🎉 Packaging complete! Deployment file ready: tunza_cpanel_build.zip');
} catch (err) {
  console.error('❌ Packaging failed:', err);
  process.exit(1);
}

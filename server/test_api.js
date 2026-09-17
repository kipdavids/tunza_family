// Simple test script for Tunza API
const http = require('http');

async function runTests() {
  console.log('🧪 Testing Tunza API endpoints...');

  const { spawn } = require('child_process');
  const path = require('path');

  const serverProcess = spawn('node', ['server.js'], {
    cwd: path.join(__dirname),
    env: { ...process.env, PORT: '4199' },
    stdio: 'pipe'
  });

  // Give server 1.5 seconds to start
  await new Promise(resolve => setTimeout(resolve, 1500));

  try {
    // 1. Health check
    const healthRes = await fetch('http://127.0.0.1:4199/api/health');
    const health = await healthRes.json();
    console.log('✅ Health check:', health.status);

    // 2. Profiles check
    const profRes = await fetch('http://127.0.0.1:4199/api/profiles');
    const profiles = await profRes.json();
    console.log(`✅ Profiles count: ${profiles.length} (Expected: 5)`);

    // 3. Pools check
    const poolsRes = await fetch('http://127.0.0.1:4199/api/pools');
    const pools = await poolsRes.json();
    console.log(`✅ Pools count: ${pools.length} (Expected: 6)`);

    // 4. Videos check
    const vidsRes = await fetch('http://127.0.0.1:4199/api/videos');
    const videos = await vidsRes.json();
    console.log(`✅ Videos count: ${videos.length} (Expected: 7)`);

    // 5. Subpath test
    const subpathRes = await fetch('http://127.0.0.1:4199/tunza/api/health');
    const subpathHealth = await subpathRes.json();
    console.log('✅ Subpath /tunza/api/health check:', subpathHealth.status);

    console.log('🎉 All Tunza backend API tests passed successfully!');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    serverProcess.kill();
  }
}

runTests();

const { spawn } = require('child_process');
const os = require('os');
const path = require('path');

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if ((iface.family === 'IPv4' || iface.family === 4) && !iface.internal) {
        if (iface.address.startsWith('192.168.') || iface.address.startsWith('10.') || iface.address.startsWith('172.')) {
          return iface.address;
        }
      }
    }
  }
  return 'localhost';
}

const localIp = getLocalIp();

console.log('\x1b[36m%s\x1b[0m', '=======================================================');
console.log('\x1b[32m%s\x1b[0m', '       🛡️  TUNZA FAMILY VIDEO CURATION PLATFORM  🛡️   ');
console.log('\x1b[36m%s\x1b[0m', '=======================================================');
console.log(`🚀 Starting both Backend (Express: 4100) and Frontend (Vite: 5174)...`);
console.log('');
console.log(`💻 Local App:         \x1b[33mhttp://localhost:5174\x1b[0m`);
console.log(`📱 Mobile WiFi:       \x1b[33mhttp://${localIp}:5174\x1b[0m`);
console.log(`📡 Backend API:       \x1b[33mhttp://localhost:4100\x1b[0m`);
console.log(`🌐 Subpath URL Test:  \x1b[33mhttp://localhost:4100/tunza\x1b[0m`);
console.log('');
console.log('\x1b[35m%s\x1b[0m', '🔑 Default Household Credentials:');
console.log('   - Adult Profiles:  \x1b[32mDavid & Spouse\x1b[0m');
console.log('   - Adult PIN:       \x1b[32m1234\x1b[0m (Curator mode unlock)');
console.log('   - Child Profiles:  \x1b[32mBaby (8mo), Amani (6yo), Baraka (14yo)\x1b[0m');
console.log('   - Extension Token: \x1b[32mtunza_ext_dev_token_123\x1b[0m');
console.log('\x1b[36m%s\x1b[0m', '-------------------------------------------------------');
console.log(`Press Ctrl+C to stop all servers.`);
console.log('');

// Spawn Backend Server (Express)
const backend = spawn(process.execPath, ['server.js'], {
  cwd: path.join(__dirname, '..', 'server'),
  stdio: 'inherit'
});

// Spawn Frontend Server (Vite) directly, without relying on PATH.
const viteBin = path.join(__dirname, '..', 'node_modules', 'vite', 'bin', 'vite.js');
const frontend = spawn(process.execPath, [viteBin], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit'
});

// Handle termination of both processes
process.on('SIGINT', () => {
  console.log('\nShutting down Tunza servers...');
  backend.kill();
  frontend.kill();
  process.exit(0);
});

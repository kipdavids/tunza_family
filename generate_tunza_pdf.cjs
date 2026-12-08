const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Tunza — Holistic Product & Marketing Presentation</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

  @page {
    size: A4 portrait;
    margin: 14mm 14mm 16mm 14mm;
    @bottom-right {
      content: counter(page);
    }
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  body {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #1e293b;
    background: #ffffff;
    line-height: 1.55;
    font-size: 13px;
    -webkit-font-smoothing: antialiased;
  }

  .page {
    page-break-after: always;
    position: relative;
    padding-bottom: 10px;
  }
  .page:last-child {
    page-break-after: auto;
  }

  /* Header / Cover Styles */
  .cover-card {
    background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #064e3b 100%);
    color: #ffffff;
    border-radius: 16px;
    padding: 36px 32px;
    margin-bottom: 24px;
    position: relative;
    overflow: hidden;
    box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.3);
  }

  .cover-card::after {
    content: "";
    position: absolute;
    top: -50%;
    right: -20%;
    width: 320px;
    height: 320px;
    background: radial-gradient(circle, rgba(16, 185, 129, 0.2) 0%, rgba(0,0,0,0) 70%);
    border-radius: 50%;
  }

  .brand-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.25);
    backdrop-filter: blur(8px);
    padding: 6px 14px;
    border-radius: 9999px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: #34d399;
    margin-bottom: 14px;
  }

  .cover-title {
    font-size: 34px;
    font-weight: 800;
    line-height: 1.15;
    margin-bottom: 8px;
    letter-spacing: -0.02em;
  }

  .cover-title span {
    background: linear-gradient(90deg, #34d399, #60a5fa);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .cover-subtitle {
    font-size: 16px;
    color: #cbd5e1;
    font-weight: 400;
    max-width: 600px;
    margin-bottom: 22px;
    line-height: 1.45;
  }

  .meta-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    padding-top: 18px;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }

  .meta-item {
    font-size: 11px;
  }
  .meta-label {
    color: #94a3b8;
    text-transform: uppercase;
    font-size: 9px;
    letter-spacing: 0.05em;
    font-weight: 600;
    margin-bottom: 2px;
  }
  .meta-val {
    color: #f8fafc;
    font-weight: 600;
  }

  /* Section Styles */
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid #e2e8f0;
  }

  .section-title {
    font-size: 18px;
    font-weight: 700;
    color: #0f172a;
    display: flex;
    align-items: center;
    gap: 10px;
    letter-spacing: -0.01em;
  }

  .section-badge {
    background: #f1f5f9;
    color: #475569;
    font-size: 11px;
    font-weight: 600;
    padding: 3px 10px;
    border-radius: 6px;
  }

  /* Highlight Banner */
  .quote-banner {
    background: #f0fdf4;
    border-left: 4px solid #10b981;
    padding: 12px 16px;
    border-radius: 0 10px 10px 0;
    margin-bottom: 16px;
    font-size: 13px;
    color: #065f46;
    line-height: 1.5;
  }
  .quote-banner strong {
    color: #047857;
  }

  /* Grid Layouts */
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin-bottom: 16px;
  }

  .grid-3 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-bottom: 16px;
  }

  .card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 14px 16px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.03);
    page-break-inside: avoid;
  }

  .card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    font-size: 13px;
    color: #0f172a;
    margin-bottom: 6px;
  }

  .card p {
    font-size: 12px;
    color: #475569;
    line-height: 1.45;
  }

  .icon-pill {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: bold;
  }
  .icon-green { background: #dcfce7; color: #15803d; }
  .icon-blue { background: #dbeafe; color: #1d4ed8; }
  .icon-purple { background: #f3e8ff; color: #7e22ce; }
  .icon-amber { background: #fef3c7; color: #b45309; }
  .icon-rose { background: #ffe4e6; color: #be123c; }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 16px;
    font-size: 11.5px;
  }

  th {
    background: #f8fafc;
    color: #334155;
    font-weight: 700;
    text-align: left;
    padding: 8px 12px;
    border-bottom: 2px solid #cbd5e1;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  td {
    padding: 8px 12px;
    border-bottom: 1px solid #e2e8f0;
    color: #334155;
    vertical-align: top;
    line-height: 1.45;
  }

  tr:nth-child(even) td {
    background: #fafafa;
  }

  /* Visual Flow / Pipeline Box */
  .flow-box {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    padding: 14px;
    margin-bottom: 16px;
    page-break-inside: avoid;
  }

  .flow-grid {
    display: grid;
    grid-template-columns: 1fr auto 1fr auto 1fr;
    align-items: center;
    gap: 8px;
    text-align: center;
  }

  .flow-node {
    background: #ffffff;
    border: 1px solid #94a3b8;
    border-radius: 8px;
    padding: 10px 8px;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  }
  .flow-node.primary {
    border-color: #10b981;
    background: #f0fdf4;
  }
  .flow-node.accent {
    border-color: #6366f1;
    background: #eef2ff;
  }
  .flow-node-title {
    font-weight: 700;
    font-size: 11.5px;
    color: #0f172a;
    margin-bottom: 2px;
  }
  .flow-node-desc {
    font-size: 10px;
    color: #64748b;
  }

  .flow-arrow {
    font-size: 14px;
    color: #94a3b8;
    font-weight: bold;
  }

  /* Code / Schema Box */
  .code-container {
    background: #0f172a;
    color: #e2e8f0;
    padding: 12px 14px;
    border-radius: 8px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 10.5px;
    line-height: 1.5;
    margin-bottom: 14px;
    page-break-inside: avoid;
  }

  .code-keyword { color: #f43f5e; }
  .code-string { color: #34d399; }
  .code-prop { color: #38bdf8; }
  .code-comment { color: #64748b; font-style: italic; }

  /* Roadmap Timeline */
  .timeline-item {
    display: flex;
    gap: 12px;
    margin-bottom: 12px;
    page-break-inside: avoid;
  }

  .timeline-marker {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .marker-circle {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #10b981;
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 700;
  }

  .marker-line {
    width: 2px;
    flex-grow: 1;
    background: #cbd5e1;
    margin-top: 4px;
  }

  .timeline-content {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 8px 12px;
    flex-grow: 1;
  }

  .timeline-title {
    font-weight: 700;
    font-size: 12px;
    color: #0f172a;
    display: flex;
    justify-content: space-between;
  }
  .timeline-date {
    font-size: 10px;
    color: #64748b;
    font-weight: 500;
  }
  .timeline-desc {
    font-size: 11px;
    color: #475569;
    margin-top: 3px;
  }

  /* Footer */
  .page-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #e2e8f0;
    padding-top: 8px;
    font-size: 10px;
    color: #94a3b8;
    margin-top: 16px;
  }
</style>
</head>
<body>

  <!-- PAGE 1: COVER & EXECUTIVE SUMMARY -->
  <div class="page">
    <div class="cover-card">
      <div class="brand-badge">Product Strategy & Deck</div>
      <div class="cover-title">TUNZA <span>Platform</span></div>
      <div class="cover-subtitle">The Child-Safe Family Video Curation Ecosystem — Moving from Screen Time Restrictions to Intentional Content Sovereignty.</div>
      <div class="meta-grid">
        <div class="meta-item">
          <div class="meta-label">Author / Role</div>
          <div class="meta-val">PM & Head of Growth</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Target Market</div>
          <div class="meta-val">Kenya & Global Families</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Platform Stack</div>
          <div class="meta-val">Vue 3 + WebExt + PWA + API</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Version / Status</div>
          <div class="meta-val">1.0 • Executive Brief</div>
        </div>
      </div>
    </div>

    <div class="quote-banner">
      <strong>Core Thesis:</strong> "Raw screentime limits fail because 'less time' doesn't stop algorithmic harm. The true solution is <strong>proactive content control</strong>. Tunza replaces YouTube as the household's video surface—parents curate, kids discover safely."
    </div>

    <div class="section-header">
      <div class="section-title">
        <span class="icon-pill icon-green">1</span>
        The Problem & Strategic Opportunity
      </div>
      <div class="section-badge">Market Analysis</div>
    </div>

    <div class="grid-3">
      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-rose">⚠️</span>
          The YouTube Paradox
        </div>
        <p>The world's richest educational library is wrapped in an attention-maximizing algorithm that pushes clickbait, ads, comments, and unsafe auto-plays.</p>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-amber">⏳</span>
          The "Timer Fallacy"
        </div>
        <p>Device timers only police duration, sparking tantrums while leaving content quality unmonitored. 20 minutes of junk is worse than 60 minutes of enriching STEM.</p>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-purple">👶</span>
          Wide Age Spectrum
        </div>
        <p>One household spans infants (8 mos), kids (6-10 yrs), and teens (15+). A one-size-fits-all kids app fails every age group.</p>
      </div>
    </div>

    <div class="section-header" style="margin-top: 10px;">
      <div class="section-title">
        <span class="icon-pill icon-blue">2</span>
        The Tunza Solution Architecture
      </div>
      <div class="section-badge">How It Works</div>
    </div>

    <div class="flow-box">
      <div class="flow-grid">
        <div class="flow-node accent">
          <div class="flow-node-title">1. Capture Anywhere</div>
          <div class="flow-node-desc">Extension, Mobile Share Sheet, Web Add</div>
        </div>
        <div class="flow-arrow">➔</div>
        <div class="flow-node primary">
          <div class="flow-node-title">2. Curate & Pool</div>
          <div class="flow-node-desc">Tag by Age, Topic & Assign to Pools</div>
        </div>
        <div class="flow-arrow">➔</div>
        <div class="flow-node">
          <div class="flow-node-title">3. Safe Kid Player</div>
          <div class="flow-node-desc">Zero Ads, Zero Rabbit Holes, Big Tap UI</div>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span>Tunza Platform • Product & Marketing Brief</span>
      <span>Page 1 of 3</span>
    </div>
  </div>

  <!-- PAGE 2: CORE ARCHITECTURE & DATA MODEL -->
  <div class="page">
    <div class="section-header">
      <div class="section-title">
        <span class="icon-pill icon-purple">3</span>
        Product Ecosystem & Technical Capabilities
      </div>
      <div class="section-badge">Ecosystem Blueprint</div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-blue">🧩</span>
          Desktop Browser Extension
        </div>
        <p><strong>Chrome, Firefox, Safari (Manifest V3):</strong> Lets parents click "Send to Tunza" directly from YouTube or web links with instant category and pool tagging without opening the web portal.</p>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-green">📱</span>
          Mobile Share-Target Integration
        </div>
        <p><strong>Android PWA & iOS Shortcuts/Capacitor:</strong> Tap native OS "Share" from YouTube or browser apps straight into Tunza's lightweight categorize-and-save pipeline.</p>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-purple">👨‍👩‍👧‍👦</span>
          Netflix-Style Household Model
        </div>
        <p>Single household account with multi-profile switching. Adults co-curate the shared library and manage private staging playlists; children access assigned age pools.</p>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-amber">🛡️</span>
          Zero-Distraction Kid Mode
        </div>
        <p>Large tap targets, no search bar, no comment sections, no external algorithmic suggestions. Strictly constrained playback from approved video pools.</p>
      </div>
    </div>

    <div class="section-header">
      <div class="section-title">
        <span class="icon-pill icon-green">4</span>
        Core Data Schema & Provider Abstraction
      </div>
      <div class="section-badge">Engineering Blueprint</div>
    </div>

    <div class="code-container">
<span class="code-comment">// Core Relational Domain Model</span>
<span class="code-keyword">Account</span> (Household)
 ├── <span class="code-prop">Profiles[]</span> [Adults (Co-Curators) | Children (Age-Banded: 0-2, 3-5, 6-9, 10-12, 13-17)]
 ├── <span class="code-prop">Pools[]</span>    [Household Shared Pool | Custom Curated Subsets | Private Staging]
 └── <span class="code-prop">Videos[]</span>   [Source URL, Platform Enum, Embed Metadata, Category Tags, Age Limits]

<span class="code-comment">// Extensible Multi-Platform Provider Interface</span>
<span class="code-keyword">interface</span> <span class="code-prop">VideoProvider</span> {
  matchUrl(url: <span class="code-string">string</span>): <span class="code-keyword">boolean</span>;
  extractId(url: <span class="code-string">string</span>): <span class="code-string">string</span>;
  fetchMetadata(id: <span class="code-string">string</span>): <span class="code-keyword">Promise</span>&lt;{ title, thumbnail, duration }&gt;;
  getEmbedComponent(id: <span class="code-string">string</span>): <span class="code-keyword">Component</span>;
} <span class="code-comment">// Supported: YouTube (Active), Vimeo, TikTok, Custom CDN</span>
    </div>

    <div class="section-header">
      <div class="section-title">
        <span class="icon-pill icon-amber">5</span>
        Competitive Differentiation Matrix
      </div>
      <div class="section-badge">Market Positioning</div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Capability / Focus</th>
          <th>Raw YouTube</th>
          <th>YouTube Kids</th>
          <th>Apple Screen Time</th>
          <th>Tunza Platform</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Curation Control</strong></td>
          <td>Algorithmic Feed</td>
          <td>Automated / Porous Filter</td>
          <td>None (Timer Only)</td>
          <td><strong style="color:#059669;">100% Parent Curated</strong></td>
        </tr>
        <tr>
          <td><strong>Distraction / Ads</strong></td>
          <td>Heavy Ads & Comments</td>
          <td>Commercialized Ads</td>
          <td>N/A</td>
          <td><strong style="color:#059669;">Zero Ads / Zero Noise</strong></td>
        </tr>
        <tr>
          <td><strong>Cross-Device Ingestion</strong></td>
          <td>None</td>
          <td>None</td>
          <td>None</td>
          <td><strong style="color:#059669;">1-Click WebExt & Share</strong></td>
        </tr>
        <tr>
          <td><strong>Age Granularity</strong></td>
          <td>Unrestricted</td>
          <td>Broad 3-Tier</td>
          <td>App-level Locks</td>
          <td><strong style="color:#059669;">Precise Age Bands (0-17)</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <span>Tunza Platform • Product & Marketing Brief</span>
      <span>Page 2 of 3</span>
    </div>
  </div>

  <!-- PAGE 3: GO-TO-MARKET, COMMERCIALIZATION & ROADMAP -->
  <div class="page">
    <div class="section-header">
      <div class="section-title">
        <span class="icon-pill icon-green">6</span>
        Go-to-Market & Commercialization Strategy
      </div>
      <div class="section-badge">Growth & Revenue</div>
    </div>

    <div class="grid-3">
      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-blue">🏠</span>
          Phase 1: Dogfooding
        </div>
        <p><strong>Goal:</strong> Total household replacement. Establish Tunza as the exclusive video app on all home TVs, tablets, and phones. Perfect friction-free ingestion.</p>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-purple">🇰🇪</span>
          Phase 2: Local Beta
        </div>
        <p><strong>Goal:</strong> Launch to Kenyan families via DukaDash ecosystem. Ship pre-curated <em>"Starter Packs"</em> (CBC curriculum, STEM, bedtime stories, African folklore).</p>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-green">💳</span>
          Phase 3: SaaS Scale
        </div>
        <p><strong>Goal:</strong> Multi-tenant SaaS with M-Pesa billing (KES 300–500/mo or KES 3,000/yr). Expand into B2B packages for kindergartens and daycare centers.</p>
      </div>
    </div>

    <div class="section-header">
      <div class="section-title">
        <span class="icon-pill icon-purple">7</span>
        Product Roadmap & Milestones
      </div>
      <div class="section-badge">Execution Plan</div>
    </div>

    <div class="timeline-item">
      <div class="timeline-marker">
        <div class="marker-circle">1</div>
        <div class="marker-line"></div>
      </div>
      <div class="timeline-content">
        <div class="timeline-title">
          <span>Phase 1 — MVP Core & Playback</span>
          <span class="timeline-date">Weeks 1–2</span>
        </div>
        <div class="timeline-desc">Account & multi-profile schema, YouTube IFrame player, Curator Mode & distraction-free Kid Mode.</div>
      </div>
    </div>

    <div class="timeline-item">
      <div class="timeline-marker">
        <div class="marker-circle">2</div>
        <div class="marker-line"></div>
      </div>
      <div class="timeline-content">
        <div class="timeline-title">
          <span>Phase 2 — Frictionless Ingestion Pipeline</span>
          <span class="timeline-date">Weeks 3–4</span>
        </div>
        <div class="timeline-desc">Token-authenticated <span style="font-family:monospace;font-size:10px;">/api/videos</span>, Chrome/Firefox Extension, Android PWA Web Share Target.</div>
      </div>
    </div>

    <div class="timeline-item">
      <div class="timeline-marker">
        <div class="marker-circle">3</div>
        <div class="marker-line"></div>
      </div>
      <div class="timeline-content">
        <div class="timeline-title">
          <span>Phase 3 — iOS Ecosystem & Multi-Platform Support</span>
          <span class="timeline-date">Weeks 5–6</span>
        </div>
        <div class="timeline-desc">iOS Shortcuts workflow / Capacitor wrapper, Safari Extension, Vimeo & secondary video providers.</div>
      </div>
    </div>

    <div class="section-header" style="margin-top: 10px;">
      <div class="section-title">
        <span class="icon-pill icon-rose">8</span>
        PM Strategic Decisions & Recommendations
      </div>
      <div class="section-badge">Key Directives</div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-amber">💡</span>
          Child "Request Queue" (Ages 10–15)
        </div>
        <p>Give older children an in-app "Request Video" button. Parents review and approve in 1 click from Curator Mode, building trust rather than defiance.</p>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="icon-pill icon-green">📦</span>
          Day-One "Starter Packs"
        </div>
        <p>Eliminate cold-start friction by bundling pre-curated channels: Science & Experiments, CBC Math, Bedtime Audio/Visuals, and Moral Stories.</p>
      </div>
    </div>

    <div class="page-footer">
      <span>Tunza Platform • Product & Marketing Brief</span>
      <span>Page 3 of 3</span>
    </div>
  </div>

</body>
</html>`;

const htmlFilePath = path.resolve('Tunza_Product_Presentation.html');
const pdfFilePath = path.resolve('Tunza_Product_Presentation.pdf');

fs.writeFileSync(htmlFilePath, htmlContent, 'utf8');
console.log('HTML written to:', htmlFilePath);

const chromePath = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const bin = fs.existsSync(chromePath) ? chromePath : edgePath;

console.log('Generating PDF using:', bin);
try {
  const fileUrl = `file:///${htmlFilePath.replace(/\\/g, '/')}`;
  execSync(`"${bin}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfFilePath}" "${fileUrl}"`, {
    stdio: 'inherit',
    timeout: 30000
  });

  if (fs.existsSync(pdfFilePath)) {
    const stats = fs.statSync(pdfFilePath);
    console.log(`SUCCESS: PDF generated at ${pdfFilePath} (${stats.size} bytes)`);
  } else {
    console.error('ERROR: PDF file was not created.');
  }
} catch (err) {
  console.error('Execution error:', err.message);
}

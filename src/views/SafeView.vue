<template>
  <div class="page-container" :data-theme="currentTheme">
    <!-- Top Header -->
    <!-- UNIFIED STICKY HEADER -->
    <header class="site-header-wrapper">
      <div class="navbar-main">
        <div class="header-container">
          <!-- Brand Logo -->
          <router-link to="/" class="brand" @click="scrollToTop">
            <div class="brand-icon">T</div>
            <div class="brand-text">
              <strong class="brand-title">Tunza</strong>
              <small class="brand-badge">CURATED STREAM</small>
            </div>
          </router-link>

          <!-- Mobile Menu Toggle Button -->
          <button
            class="mobile-menu-btn"
            @click="mobileMenuOpen = !mobileMenuOpen"
            aria-label="Toggle navigation"
          >
            <i :class="mobileMenuOpen ? 'ti ti-x' : 'ti ti-menu-2'"></i>
          </button>

          <!-- Navigation Links -->
          <nav class="nav-menu" :class="{ 'menu-open': mobileMenuOpen }">
            <router-link to="/#how" @click="mobileMenuOpen = false">How it works</router-link>
            <router-link to="/#why" @click="mobileMenuOpen = false">Why it matters</router-link>
            <router-link to="/#audience" @click="mobileMenuOpen = false">Who it's for</router-link>
            <router-link to="/simulation" @click="mobileMenuOpen = false">Simulation</router-link>
            <router-link to="/safe" class="active" @click="scrollToTop">Safety Check</router-link>
            <router-link to="/pricing" @click="mobileMenuOpen = false">Pricing</router-link>
            <router-link to="/#faq" @click="mobileMenuOpen = false">FAQ</router-link>

            <!-- Mobile Drawer Actions -->
            <div class="mobile-actions">
              <router-link to="/auth?mode=login" class="login-btn-mobile" @click="mobileMenuOpen = false">
                Sign in
              </router-link>
              <router-link to="/app" class="btn btn-action-mobile" @click="mobileMenuOpen = false">
                <span>Launch App</span>
                <i class="ti ti-arrow-right"></i>
              </router-link>
            </div>
          </nav>

          <!-- Header Actions -->
          <div class="header-actions">
            <router-link to="/auth?mode=login" class="login-btn">
              Sign in
            </router-link>
            <router-link to="/app" class="btn btn-action-small">
              <span>Launch App</span>
              <i class="ti ti-arrow-right"></i>
            </router-link>
          </div>
        </div>
      </div>
    </header>

    <!-- Hero Header Section with Painterly Scenery Backdrop -->
    <div class="safe-hero-section">
      <!-- Painterly Scenery Backdrop Layer -->
      <div class="hero-scenery-backdrop"></div>
      <!-- Ambient Radial & Vignette Overlay -->
      <div class="hero-scenery-overlay"></div>

      <div class="safe-hero wrap">
        <div class="hero-pill-badge">
          <span class="hero-pill-icon">🛡️</span>
          <span>FREE PARENT &amp; TEACHER TOOL · POWERED BY TUNZA</span>
        </div>
        <h1 class="safe-headline">
          YouTube Channel<br />
          <em class="hero-headline-em">Safety &amp; Appropriateness Check</em>
        </h1>
        <p class="safe-lead">
          Check any channel before approving it for your kids. We evaluate language, pacing, hook density, dopamine factor, and educational substance across recent uploads.
        </p>

        <!-- Big Search Bar -->
        <div class="safe-searchbar">
          <input
            id="channel-search"
            v-model="searchInput"
            aria-label="Channel name, handle or URL"
            @keyup.enter="handleSearch"
            placeholder="Search channel name, @handle or paste YouTube channel URL..."
          />
          <button @click="handleSearch" class="btn btn-primary" :disabled="isAnalyzing">
            <i v-if="!isAnalyzing" class="ti ti-search"></i>
            <i v-else class="ti ti-loader animate-spin"></i>
            <span>{{ isAnalyzing ? 'Analyzing...' : 'Analyze Channel' }}</span>
          </button>
        </div>

        <!-- Quick Channel Pills -->
        <div class="quick-channels">
          <span class="quick-label">Popular audits:</span>
          <button
            v-for="ch in popularChannels"
            :key="ch.handle"
            @click="selectChannel(ch)"
            :class="['quick-pill', { active: currentChannel.handle === ch.handle }]"
          >
            <span>{{ ch.emoji }} {{ ch.name }}</span>
            <span class="pill-grade" :class="ch.gradeClass">{{ ch.grade }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Main Audit Report -->
    <main class="wrap" style="padding-top: 48px; padding-bottom: 72px;">
      <!-- Channel Card Header -->
      <div class="audit-card">
        <div class="audit-top">
          <div class="audit-avatar">{{ currentChannel.emoji }}</div>
          <div class="audit-info">
            <div class="audit-title-row">
              <h2>{{ currentChannel.name }}</h2>
              <span class="audit-handle">{{ currentChannel.handle }}</span>
            </div>
            <div class="audit-meta">
              <span class="meta-tag"><i class="ti ti-users"></i> {{ currentChannel.targetAge }}</span>
              <span class="meta-tag"><i class="ti ti-video"></i> {{ currentChannel.videosChecked }} videos checked</span>
              <span class="meta-tag"><i class="ti ti-clock"></i> Updated this week</span>
            </div>
          </div>

          <!-- Overall Score Badge -->
          <div class="audit-score-box" :class="currentChannel.gradeClass">
            <div class="score-number">{{ currentChannel.totalScore }}</div>
            <div class="score-grade">Grade {{ currentChannel.grade }}</div>
            <span class="score-label">Overall Safety Score</span>
          </div>
        </div>

        <p class="audit-summary">{{ currentChannel.summary }}</p>

        <!-- Actions Bar -->
        <div class="audit-actions">
          <button @click="whitelistCurrentChannel" class="btn btn-primary">
            <i class="ti ti-circle-check"></i> Whitelist in Tunza
          </button>
          <button @click="copyShareLink" class="btn btn-ghost">
            <i class="ti ti-brand-whatsapp"></i> {{ shareCopied ? 'Report Link Copied! ✓' : 'Share Report' }}
          </button>
          <router-link to="/curator" class="btn btn-ghost">
            <i class="ti ti-adjustments"></i> Open in Curator
          </router-link>
        </div>
      </div>

      <!-- The 4 Dimension Cards (0-25 Scale each) -->
      <div class="dimensions-header">
        <h3>Safety & Pacing Dimensions (0–25 Scale)</h3>
        <p>Each dimension is independently audited from 0 to 25 to protect your child's nervous system and values.</p>
      </div>

      <div class="dimensions-grid">
        <!-- 1. Content Appropriateness -->
        <div class="dim-card">
          <div class="dim-top">
            <div class="dim-title">
              <i class="ti ti-shield"></i>
              <h4>Content Appropriateness</h4>
            </div>
            <span class="dim-score" :class="getScoreClass(currentChannel.dimensions.content.score)">
              {{ currentChannel.dimensions.content.score }} / 25
            </span>
          </div>
          <div class="dim-bar">
            <div class="dim-fill" :style="{ width: (currentChannel.dimensions.content.score / 25 * 100) + '%' }"></div>
          </div>
          <p class="dim-desc">{{ currentChannel.dimensions.content.desc }}</p>
          <ul class="dim-bullets">
            <li v-for="(b, idx) in currentChannel.dimensions.content.bullets" :key="idx">
              <i :class="b.status === 'ok' ? 'ti ti-check text-teal' : 'ti ti-alert-triangle text-coral'"></i>
              <span>{{ b.text }}</span>
            </li>
          </ul>
        </div>

        <!-- 2. Shorts & Dopamine Factor -->
        <div class="dim-card">
          <div class="dim-top">
            <div class="dim-title">
              <i class="ti ti-bolt"></i>
              <h4>Shorts & Dopamine Factor</h4>
            </div>
            <span class="dim-score" :class="getScoreClass(currentChannel.dimensions.dopamine.score)">
              {{ currentChannel.dimensions.dopamine.score }} / 25
            </span>
          </div>
          <div class="dim-bar">
            <div class="dim-fill" :style="{ width: (currentChannel.dimensions.dopamine.score / 25 * 100) + '%' }"></div>
          </div>
          <p class="dim-desc">{{ currentChannel.dimensions.dopamine.desc }}</p>
          <ul class="dim-bullets">
            <li v-for="(b, idx) in currentChannel.dimensions.dopamine.bullets" :key="idx">
              <i :class="b.status === 'ok' ? 'ti ti-check text-teal' : 'ti ti-alert-triangle text-coral'"></i>
              <span>{{ b.text }}</span>
            </li>
          </ul>
        </div>

        <!-- 3. Age Clarity -->
        <div class="dim-card">
          <div class="dim-top">
            <div class="dim-title">
              <i class="ti ti-target"></i>
              <h4>Age Clarity & Intent</h4>
            </div>
            <span class="dim-score" :class="getScoreClass(currentChannel.dimensions.ageClarity.score)">
              {{ currentChannel.dimensions.ageClarity.score }} / 25
            </span>
          </div>
          <div class="dim-bar">
            <div class="dim-fill" :style="{ width: (currentChannel.dimensions.ageClarity.score / 25 * 100) + '%' }"></div>
          </div>
          <p class="dim-desc">{{ currentChannel.dimensions.ageClarity.desc }}</p>
          <ul class="dim-bullets">
            <li v-for="(b, idx) in currentChannel.dimensions.ageClarity.bullets" :key="idx">
              <i :class="b.status === 'ok' ? 'ti ti-check text-teal' : 'ti ti-alert-triangle text-coral'"></i>
              <span>{{ b.text }}</span>
            </li>
          </ul>
        </div>

        <!-- 4. Educational Value -->
        <div class="dim-card">
          <div class="dim-top">
            <div class="dim-title">
              <i class="ti ti-school"></i>
              <h4>Educational Value</h4>
            </div>
            <span class="dim-score" :class="getScoreClass(currentChannel.dimensions.education.score)">
              {{ currentChannel.dimensions.education.score }} / 25
            </span>
          </div>
          <div class="dim-bar">
            <div class="dim-fill" :style="{ width: (currentChannel.dimensions.education.score / 25 * 100) + '%' }"></div>
          </div>
          <p class="dim-desc">{{ currentChannel.dimensions.education.desc }}</p>
          <ul class="dim-bullets">
            <li v-for="(b, idx) in currentChannel.dimensions.education.bullets" :key="idx">
              <i :class="b.status === 'ok' ? 'ti ti-check text-teal' : 'ti ti-alert-triangle text-coral'"></i>
              <span>{{ b.text }}</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- Recent Uploads Audit Table -->
      <div class="uploads-audit">
        <div class="uploads-head">
          <h3>Sample Recent Videos Audited</h3>
          <span>Audited by Tunza Content Engine</span>
        </div>

        <div class="uploads-table">
          <div
            v-for="(vid, idx) in currentChannel.sampleVideos"
            :key="idx"
            class="upload-row"
          >
            <div class="upload-icon">{{ vid.emoji || '🎬' }}</div>
            <div class="upload-details">
              <strong>{{ vid.title }}</strong>
              <div class="upload-sub">
                <span>Duration: {{ vid.duration }}</span>
                <span>• Cuts: {{ vid.cutsPerMin }}/min</span>
                <span>• Type: {{ vid.format }}</span>
              </div>
            </div>
            <div class="upload-verdict">
              <span :class="['flag', vid.flagClass]">{{ vid.verdict }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- CTA Footer Box -->
      <div class="safe-cta-box">
        <div class="cta-content">
          <span class="eyebrow" style="background:#17394f;color:#a9d6c6;">Safe Video Protection</span>
          <h3>Stop algorithmic rabbit holes. Put this channel in Tunza.</h3>
          <p>Kids only watch what you've approved. No sidebar temptations, no Shorts addiction, no inappropriate comments.</p>
        </div>
        <div class="cta-action">
          <router-link to="/profiles" class="btn btn-primary" style="padding: 14px 28px; font-size: 15px;">
            <i class="ti ti-shield-check"></i> Protect Your Household Now
          </router-link>
        </div>
      </div>
    </main>

    <!-- FOOTER -->
    <footer class="site-footer">
      <div class="footer-container">
        <div class="footer-brand">
          <div class="brand">
            <div class="brand-icon">T</div>
            <strong class="brand-title">Tunza</strong>
          </div>
          <p class="footer-tagline">
            Hand-picking the best video content for family homes, CBC learners, and classrooms across Kenya and beyond.
          </p>
          <div class="footer-copy">
            © {{ new Date().getFullYear() }} Tunza Platform. All rights reserved.
          </div>
        </div>

        <div class="footer-links-group">
          <strong>Product</strong>
          <router-link to="/#how">How It Works</router-link>
          <router-link to="/#audience">Schools &amp; Homes</router-link>
          <router-link to="/simulation">Live Simulation</router-link>
          <router-link to="/safe" class="active" @click="scrollToTop">Safety Check</router-link>
          <router-link to="/pricing">Pricing Plans</router-link>
          <router-link to="/share">Tunza Link Generator</router-link>
        </div>

        <div class="footer-links-group">
          <strong>Security &amp; Policy</strong>
          <router-link to="/safe" class="active" @click="scrollToTop">Channel Safety Check</router-link>
          <router-link to="/#faq">Parent FAQs</router-link>
          <router-link to="/auth?mode=login">Account Login</router-link>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const mobileMenuOpen = ref(false);
const currentTheme = ref('light');
const searchInput = ref('');
const isAnalyzing = ref(false);
const shareCopied = ref(false);

const scrollToTop = () => {
  mobileMenuOpen.value = false;
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
};

function setTheme(theme) {
  currentTheme.value = theme;
  document.documentElement.setAttribute('data-theme', theme);
  if (document.body) {
    document.body.setAttribute('data-theme', theme);
  }
  try { localStorage.setItem('tunza-theme', theme); } catch (e) {}
}

onMounted(() => {
  let saved = null;
  try { saved = localStorage.getItem('tunza-theme'); } catch (e) {}
  if (!saved) {
    saved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  setTheme(saved);

  // Check URL query param
  if (route.query.channel) {
    const found = popularChannels.find(c => c.handle.toLowerCase().includes(String(route.query.channel).toLowerCase()));
    if (found) {
      currentChannel.value = found;
    }
  }
});

const popularChannels = [
  {
    name: 'Ms Rachel - Toddler Learning',
    handle: '@msrachel',
    emoji: '🧸',
    targetAge: 'Ages 0–3',
    videosChecked: 142,
    totalScore: 98,
    grade: 'A+',
    gradeClass: 'grade-a',
    summary: 'Exceptional, calm developmental pacing. Employs speech-language therapy techniques, clear facial focus, and gentle interactive songs. Minimal commercial promotion, zero hyper-stimulating edits.',
    dimensions: {
      content: {
        score: 25,
        desc: '100% wholesome speech and early learning. No violence, no adult themes.',
        bullets: [
          { status: 'ok', text: 'Gentle positive modeling' },
          { status: 'ok', text: 'Zero profanity or shock' },
          { status: 'ok', text: 'No undisclosed sponsorships' }
        ]
      },
      dopamine: {
        score: 24,
        desc: 'Deliberate, slow cuts (average 9 seconds per shot). No sensory overload.',
        bullets: [
          { status: 'ok', text: 'Long duration camera holds' },
          { status: 'ok', text: 'Natural acoustic audio levels' },
          { status: 'ok', text: 'Minimal addictive looping' }
        ]
      },
      ageClarity: {
        score: 25,
        desc: 'Explicitly built for infants, toddlers, and preschoolers.',
        bullets: [
          { status: 'ok', text: 'Accurately age-targeted' },
          { status: 'ok', text: 'No dual-intent adult jokes' }
        ]
      },
      education: {
        score: 24,
        desc: 'Direct speech therapy, gestures, vocabulary, and basic numbers.',
        bullets: [
          { status: 'ok', text: 'Pedagogical foundation' },
          { status: 'ok', text: 'Engages fine motor skills' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🍼', title: 'Baby Learning Video - Words, Colors & Songs', duration: '1:02:15', cutsPerMin: 6, format: 'Long-form', verdict: 'Safe for Toddlers', flagClass: 'ok' },
      { emoji: '🧸', title: 'Toddler Learning - First Words & Phonics', duration: '58:40', cutsPerMin: 7, format: 'Long-form', verdict: 'Clean & Calm', flagClass: 'ok' },
      { emoji: '🎵', title: 'Bedtime Lullabies & Soothing Music', duration: '45:10', cutsPerMin: 4, format: 'Long-form', verdict: 'Ideal for Sleep', flagClass: 'ok' }
    ]
  },
  {
    name: 'Numberblocks Official',
    handle: '@Numberblocks',
    emoji: '🔢',
    targetAge: 'Ages 3–8',
    videosChecked: 412,
    totalScore: 95,
    grade: 'A',
    gradeClass: 'grade-a',
    summary: 'Gold standard for early childhood numeracy. Combines BBC pedagogy with colorful character block animation. Explains addition, multiplication, and number relationships effortlessly.',
    dimensions: {
      content: {
        score: 25,
        desc: 'Clean, constructive storytelling centered around cooperative problem solving.',
        bullets: [
          { status: 'ok', text: 'No violence or scary sequences' },
          { status: 'ok', text: 'Friendly team dynamics' }
        ]
      },
      dopamine: {
        score: 23,
        desc: 'Moderate energetic pacing appropriate for kindergarteners.',
        bullets: [
          { status: 'ok', text: 'Narrative-driven pacing' },
          { status: 'ok', text: 'Occasional high-energy musical hooks' }
        ]
      },
      ageClarity: {
        score: 24,
        desc: 'Perfect for foundational learners from preschool through second grade.',
        bullets: [
          { status: 'ok', text: 'Strictly kids-first content' }
        ]
      },
      education: {
        score: 23,
        desc: 'Teaches actual mathematical intuition through visual geometric representations.',
        bullets: [
          { status: 'ok', text: 'High STEM value' },
          { status: 'ok', text: 'Deep conceptual rigor' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🔟', title: 'Numberblock Ten - Meet the Big Numbers', duration: '12:30', cutsPerMin: 14, format: 'Episode', verdict: 'High Math Value', flagClass: 'ok' },
      { emoji: '➕', title: 'Adding Up to 20 - Number Fun Songs', duration: '18:45', cutsPerMin: 12, format: 'Episode', verdict: 'Clean & Educational', flagClass: 'ok' },
      { emoji: '🔢', title: 'Times Tables Adventure', duration: '22:10', cutsPerMin: 15, format: 'Compilation', verdict: 'Approved', flagClass: 'ok' }
    ]
  },
  {
    name: 'Mark Rober',
    handle: '@MarkRober',
    emoji: '🚀',
    targetAge: 'Ages 8+ / Teens',
    videosChecked: 110,
    totalScore: 84,
    grade: 'B',
    gradeClass: 'grade-b',
    summary: 'Brilliant hands-on STEM education and engineering storytelling. Uses higher-energy YouTube editing, glitterbomb pranks, and high retention mechanics. Recommend Channel Strict Mode for younger children.',
    dimensions: {
      content: {
        score: 23,
        desc: 'Clean language and uplifting scientific curiosity. Pranks are creative and harmless.',
        bullets: [
          { status: 'ok', text: 'Zero profanity' },
          { status: 'warn', text: 'Some videos involve thieves/pranks' }
        ]
      },
      dopamine: {
        score: 18,
        desc: 'Fast YouTube pacing with sub-3 second cuts and high-retention suspense hooks.',
        bullets: [
          { status: 'warn', text: 'Elevated pacing & sound effects' },
          { status: 'ok', text: 'Long-form focus (no low-effort brain rot)' }
        ]
      },
      ageClarity: {
        score: 21,
        desc: 'Appeals across all ages but best understood by kids 8 years and older.',
        bullets: [
          { status: 'ok', text: 'High family co-viewing value' }
        ]
      },
      education: {
        score: 22,
        desc: 'Real engineering methods, CAD modeling, scientific testing, and failure analysis.',
        bullets: [
          { status: 'ok', text: 'Inspirational STEM demonstrations' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🐿️', title: 'Backyard Squirrel Maze 2.0', duration: '21:15', cutsPerMin: 22, format: 'Long-form', verdict: 'Wholesome STEM', flagClass: 'ok' },
      { emoji: '💣', title: 'Glitterbomb 5.0 vs Package Thieves', duration: '28:40', cutsPerMin: 26, format: 'Long-form', verdict: 'Review for Under 8s', flagClass: 'warn' },
      { emoji: '🚀', title: 'World Record Pinewood Derby Car', duration: '19:50', cutsPerMin: 20, format: 'Long-form', verdict: 'Great Science', flagClass: 'ok' }
    ]
  },
  {
    name: 'Josh Johnson Comedy',
    handle: '@joshjohnsoncomedy',
    emoji: '🎭',
    targetAge: 'Adults Only (16+)',
    videosChecked: 180,
    totalScore: 38,
    grade: 'F',
    gradeClass: 'grade-f',
    summary: 'Standup comedian and writer. Intelligent adult humor covering modern politics, relationships, dating, and dark social commentary. Contains adult themes and occasional profanity. Strictly for adult profiles.',
    dimensions: {
      content: {
        score: 8,
        desc: 'Intended solely for adults. Contains adult relationship topics and mature themes.',
        bullets: [
          { status: 'bad', text: 'Adult language & themes' },
          { status: 'bad', text: 'Not suitable for minors' }
        ]
      },
      dopamine: {
        score: 14,
        desc: 'Standup storytelling format with moderate pacing, but uses high-frequency Shorts.',
        bullets: [
          { status: 'warn', text: 'Heavy catalog of short clips' }
        ]
      },
      ageClarity: {
        score: 6,
        desc: 'Adult content. Should never be added to child pools.',
        bullets: [
          { status: 'bad', text: 'Adults only' }
        ]
      },
      education: {
        score: 10,
        desc: 'Comedic entertainment; no pedagogical value for children.',
        bullets: [
          { status: 'bad', text: 'No child educational utility' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🎙️', title: 'Catfish Story - Standup Special', duration: '14:20', cutsPerMin: 8, format: 'Standup', verdict: 'Adults Only', flagClass: 'bad' },
      { emoji: '✈️', title: 'The Worst Flight of My Life', duration: '11:10', cutsPerMin: 9, format: 'Standup', verdict: 'Adult Themes', flagClass: 'bad' }
    ]
  }
];

const currentChannel = ref(popularChannels[0]);

function selectChannel(ch) {
  currentChannel.value = ch;
  window.scrollTo({ top: 400, behavior: 'smooth' });
}

async function handleSearch() {
  const q = searchInput.value.trim();
  if (!q) return;
  isAnalyzing.value = true;
  try {
    const res = await fetch('/api/safety/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q })
    });
    const data = await res.json();
    if (!res.ok || !data?.channel) {
      throw new Error(data?.error || 'Safety analysis unavailable');
    }
    currentChannel.value = data.channel;
  } catch (err) {
    alert('Safety analysis unavailable right now. Please try again.');
    console.error('Safety analysis failed:', err);
  } finally {
    isAnalyzing.value = false;
  }
}

function whitelistCurrentChannel() {
  alert(`"${currentChannel.value.name}" added to your Tunza curator pool!`);
  router.push('/curator');
}

function copyShareLink() {
  const shareUrl = `${window.location.origin}/#/safe?channel=${encodeURIComponent(currentChannel.value.handle)}&ref=share`;
  navigator.clipboard.writeText(shareUrl).then(() => {
    shareCopied.value = true;
    setTimeout(() => { shareCopied.value = false; }, 3000);
  }).catch(() => {});
}

function getScoreClass(score) {
  if (score >= 23) return 'score-green';
  if (score >= 18) return 'score-amber';
  return 'score-red';
}
</script>

<style scoped>
:root{
  --navy:#0c2438; --navy-2:#123350; --ink:#12233a; --ink-soft:#4c5e73;
  --paper:#faf8f3; --card:#ffffff; --line:#e7e2d6;
  --teal:#1d8f76; --teal-ink:#0c4f42; --coral:#d9683f; --amber:#c98a2c;
  --radius:14px;
}
.page-container {
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Manrope', system-ui, sans-serif;
}
.page-container[data-theme="dark"] {
  --paper:#141a20; --card:#1b232b; --line:#2b333c; --ink:#eef1f4; --ink-soft:#aab3bd;
}

.wrap { max-width: 1080px; margin: 0 auto; padding: 0 24px; }

/* UNIFIED STICKY HEADER */
.site-header-wrapper {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background: var(--card, #ffffff);
  border-bottom: 1px solid var(--line, #e2e8f0);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
}

.navbar-main {
  height: 64px;
  display: flex;
  align-items: center;
}
.header-container {
  max-width: 1160px;
  margin: 0 auto;
  width: 100%;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

/* Brand */
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--ink, #12233a);
  flex-shrink: 0;
}
.brand-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--teal, #1d8f76);
  color: #fff;
  font-weight: 900;
  font-size: 16px;
  box-shadow: 0 4px 12px var(--accent-soft, rgba(29, 143, 118, 0.2));
}
.brand-text {
  display: flex;
  flex-direction: column;
}
.brand-title {
  font-size: 18px;
  letter-spacing: -0.04em;
  font-weight: 900;
  line-height: 1;
}
.brand-badge {
  font-size: 7.5px;
  letter-spacing: 0.12em;
  color: var(--ink-soft, #64748b);
  font-weight: 800;
  margin-top: 2px;
}

/* Nav Menu */
.nav-menu {
  display: flex;
  align-items: center;
  gap: 16px;
}
.nav-menu a {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink-soft, #64748b);
  text-decoration: none;
  padding: 6px 12px;
  border-radius: 999px;
  transition: all 0.2s ease;
}
.nav-menu a:hover {
  color: var(--ink, #12233a);
}
.nav-menu a.active {
  color: var(--teal, #1d8f76) !important;
  background: var(--accent-soft, rgba(29, 143, 118, 0.12));
  font-weight: 800;
}

/* Header Actions */
.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.login-btn {
  background: transparent;
  border: 0;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink-soft, #64748b);
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s ease;
}
.login-btn:hover {
  color: var(--ink, #12233a);
}
.btn-action-small {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  font-size: 12px;
  background: var(--teal, #1d8f76);
  color: #fff;
  border-radius: 10px;
  font-weight: 800;
  text-decoration: none;
  box-shadow: 0 4px 14px var(--accent-soft, rgba(29, 143, 118, 0.25));
  border: 0;
}

.mobile-menu-btn {
  display: none;
  background: transparent;
  border: 0;
  font-size: 24px;
  color: var(--ink, #12233a);
  cursor: pointer;
}

.mobile-actions {
  display: none;
}

.btn { display: inline-flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 9px; font-weight: 700; font-size: 14px; text-decoration: none; border: 1px solid transparent; cursor: pointer; }
.btn-primary { background: #8fd6c2; color: #0c2438; }
.btn-ghost { border-color: #3a4f61; color: #fff; background: transparent; }
.safe-hero-section {
  position: relative;
  min-height: 48vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px 20px 50px;
  overflow: hidden;
  text-align: center;
}
.hero-scenery-backdrop {
  position: absolute;
  inset: 0;
  background-image: url('../assets/hero-scenery.svg');
  background-size: cover;
  background-position: center bottom;
  background-repeat: no-repeat;
  z-index: 1;
}
.hero-scenery-overlay {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 35%, rgba(14, 18, 36, 0.42) 0%, rgba(8, 12, 24, 0.88) 85%),
              linear-gradient(180deg, rgba(14, 18, 36, 0.6) 0%, rgba(6, 9, 18, 0.94) 100%);
  z-index: 2;
}
.safe-hero {
  position: relative;
  z-index: 10;
  max-width: 860px;
  margin: 0 auto;
  width: 100%;
}
.hero-pill-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(8px);
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #a7f3d0;
  margin-bottom: 20px;
}
.safe-headline {
  font-size: 42px;
  line-height: 1.15;
  font-weight: 900;
  max-width: 760px;
  margin: 0 auto 16px;
  color: #fff;
  letter-spacing: -0.03em;
}
.hero-headline-em {
  font-style: italic;
  font-family: serif;
  color: #8fd6c2;
}
.safe-lead {
  color: #c7d2dc;
  font-size: 16px;
  max-width: 640px;
  margin: 0 auto 28px;
  line-height: 1.6;
}
.kicker { display: inline-block; background: #17394f; color: #a9d6c6; font-size: 12px; font-weight: 700; letter-spacing: .03em; padding: 6px 14px; border-radius: 20px; margin-bottom: 20px; }

.safe-searchbar { max-width: 680px; margin: 0 auto; background: #0f2c40; border: 1px solid #294357; border-radius: 12px; padding: 6px; display: flex; gap: 8px; }
.safe-searchbar input { flex: 1; background: transparent; border: 0; color: #fff; padding: 12px 14px; font-size: 14px; font-family: inherit; }
.safe-searchbar input::placeholder { color: #7f92a3; }

.quick-channels { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; margin-top: 24px; font-size: 13px; color: #a9b7c4; }
.quick-label { font-weight: 600; margin-right: 4px; }
.quick-pill { display: inline-flex; align-items: center; gap: 6px; background: #102e44; border: 1px solid #294357; color: #c7d2dc; padding: 6px 12px; border-radius: 20px; font-size: 12px; cursor: pointer; transition: all .2s; }
.quick-pill:hover, .quick-pill.active { background: #1d4664; border-color: #8fd6c2; color: #fff; }
.pill-grade { font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 10px; }
.pill-grade.grade-a { background: #e1f2ec; color: #0c4f42; }
.pill-grade.grade-b { background: #fdeedc; color: #c98a2c; }
.pill-grade.grade-f { background: #fbe4de; color: #d9683f; }

/* Audit Header Card */
.audit-card { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 28px; margin-bottom: 32px; box-shadow: 0 4px 20px rgba(0,0,0,.03); }
.audit-top { display: flex; align-items: center; gap: 20px; margin-bottom: 16px; flex-wrap: wrap; }
.audit-avatar { width: 64px; height: 64px; border-radius: 16px; background: #eef1e8; display: flex; align-items: center; justify-content: center; font-size: 32px; flex-shrink: 0; }
.audit-info { flex: 1; min-width: 240px; }
.audit-title-row { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.audit-title-row h2 { margin: 0; font-size: 24px; font-weight: 800; }
.audit-handle { color: var(--ink-soft); font-size: 14px; font-weight: 600; }
.audit-meta { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 6px; font-size: 12px; color: var(--ink-soft); font-weight: 600; }
.meta-tag { display: flex; align-items: center; gap: 4px; }

.audit-score-box { padding: 14px 24px; border-radius: 14px; text-align: center; border: 1px solid transparent; min-width: 140px; margin-left: auto; }
.audit-score-box.grade-a { background: #e1f2ec; color: #0c4f42; border-color: #c4e5da; }
.audit-score-box.grade-b { background: #fdeedc; color: #c98a2c; border-color: #f7dac0; }
.audit-score-box.grade-f { background: #fbe4de; color: #d9683f; border-color: #f5c8be; }
.score-number { font-size: 36px; font-weight: 800; line-height: 1; }
.score-grade { font-size: 14px; font-weight: 800; margin-top: 2px; }
.score-label { font-size: 10px; opacity: .8; text-transform: uppercase; letter-spacing: .03em; }

.audit-summary { font-size: 15px; line-height: 1.6; color: var(--ink-soft); margin: 0 0 20px; }
.audit-actions { display: flex; flex-wrap: wrap; gap: 10px; padding-top: 16px; border-top: 1px solid var(--line); }

/* Dimensions Grid */
.dimensions-header { margin: 36px 0 16px; }
.dimensions-header h3 { font-size: 20px; font-weight: 800; margin: 0 0 4px; }
.dimensions-header p { font-size: 13.5px; color: var(--ink-soft); margin: 0; }
.dimensions-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 18px; margin-bottom: 36px; }
@media (max-width: 768px) { .dimensions-grid { grid-template-columns: 1fr; } }

.dim-card { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 22px; }
.dim-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.dim-title { display: flex; align-items: center; gap: 8px; }
.dim-title i { font-size: 18px; color: var(--teal); }
.dim-title h4 { margin: 0; font-size: 15.5px; font-weight: 700; }
.dim-score { font-size: 13px; font-weight: 800; padding: 4px 10px; border-radius: 12px; }
.dim-score.score-green { background: #e1f2ec; color: #0c4f42; }
.dim-score.score-amber { background: #fdeedc; color: #c98a2c; }
.dim-score.score-red { background: #fbe4de; color: #d9683f; }

.dim-bar { height: 6px; border-radius: 3px; background: var(--line); overflow: hidden; margin-bottom: 12px; }
.dim-fill { height: 100%; background: var(--teal); border-radius: 3px; }
.dim-desc { font-size: 13px; color: var(--ink-soft); margin: 0 0 12px; line-height: 1.5; }
.dim-bullets { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; font-size: 12.5px; }
.dim-bullets li { display: flex; align-items: center; gap: 7px; color: var(--ink); }

/* Uploads Table */
.uploads-audit { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 24px; margin-bottom: 36px; }
.uploads-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid var(--line); padding-bottom: 12px; }
.uploads-head h3 { font-size: 17px; font-weight: 800; margin: 0; }
.uploads-head span { font-size: 12px; color: var(--ink-soft); }
.uploads-table { display: grid; gap: 10px; }
.upload-row { display: flex; align-items: center; gap: 14px; padding: 10px 12px; border-radius: 10px; background: var(--paper); border: 1px solid var(--line); }
.upload-icon { font-size: 22px; width: 36px; text-align: center; }
.upload-details { flex: 1; font-size: 13px; }
.upload-details strong { display: block; margin-bottom: 2px; }
.upload-sub { font-size: 11px; color: var(--ink-soft); display: flex; gap: 8px; }
.flag { font-size: 11.5px; font-weight: 700; padding: 4px 10px; border-radius: 20px; }
.flag.ok { background: #e1f2ec; color: #0c4f42; }
.flag.warn { background: #fdeedc; color: #c98a2c; }
.flag.bad { background: #fbe4de; color: #d9683f; }

/* CTA Box */
.safe-cta-box { background: var(--navy); color: #fff; border-radius: 20px; padding: 36px; display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap; }
.cta-content { max-width: 580px; }
.cta-content h3 { font-size: 24px; font-weight: 800; margin: 8px 0; }
.cta-content p { font-size: 14px; color: #b9c6d3; line-height: 1.6; margin: 0; }
.eyebrow { font-size: 12px; font-weight: 700; letter-spacing: .03em; padding: 5px 12px; border-radius: 20px; display: inline-block; }

/* FOOTER */
.site-footer {
  background: var(--card, #ffffff);
  border-top: 1px solid var(--line, #e2e8f0);
  padding: 60px 20px 40px;
}
.footer-container {
  max-width: 1160px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 40px;
}
.footer-brand .brand-title {
  font-size: 20px;
}
.footer-tagline {
  font-size: 13px;
  color: var(--ink-soft, #64748b);
  line-height: 1.6;
  margin: 14px 0;
  max-width: 340px;
}
.footer-copy {
  font-size: 11.5px;
  color: var(--ink-soft, #64748b);
  opacity: 0.8;
}
.footer-links-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.footer-links-group strong {
  font-size: 13px;
  font-weight: 800;
  color: var(--ink, #12233a);
  margin-bottom: 4px;
}
.footer-links-group a {
  font-size: 12.5px;
  color: var(--ink-soft, #64748b);
  text-decoration: none;
  transition: color 0.15s;
}
.footer-links-group a:hover,
.footer-links-group a.active {
  color: var(--teal, #1d8f76);
}

.text-teal { color: var(--teal); }
.text-coral { color: var(--coral); }

/* RESPONSIVE */
@media (max-width: 900px) {
  .footer-container {
    grid-template-columns: 1fr;
  }
  .header-actions {
    display: none;
  }
  .mobile-menu-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 10px;
    border: 1px solid var(--line, #e2e8f0);
    background: var(--card, #ffffff);
    color: var(--ink, #12233a);
    font-size: 22px;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .mobile-menu-btn:hover {
    background: var(--accent-soft, rgba(29, 143, 118, 0.1));
    border-color: var(--teal, #1d8f76);
  }
  .nav-menu {
    display: none;
    position: absolute;
    top: 64px;
    left: 0;
    right: 0;
    width: 100%;
    background: var(--card, #ffffff);
    border-bottom: 1px solid var(--line, #e2e8f0);
    box-shadow: 0 16px 36px rgba(0, 0, 0, 0.12);
    flex-direction: column;
    align-items: stretch;
    padding: 16px 20px 24px;
    gap: 6px;
    z-index: 150;
    border-radius: 0 0 20px 20px;
    animation: slideDownMenu 0.2s ease-out;
  }
  .nav-menu.menu-open {
    display: flex !important;
  }
  .nav-menu a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 11px 16px;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink, #12233a);
    border-radius: 12px;
    text-decoration: none;
    transition: background 0.15s ease, color 0.15s ease;
  }
  .nav-menu a:hover,
  .nav-menu a.active {
    background: var(--accent-soft, rgba(29, 143, 118, 0.1));
    color: var(--teal, #1d8f76) !important;
  }
  .mobile-actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 10px;
    padding-top: 14px;
    border-top: 1px solid var(--line, #e2e8f0);
  }
  .login-btn-mobile {
    display: flex !important;
    align-items: center;
    justify-content: center !important;
    width: 100%;
    padding: 11px 16px !important;
    border: 1px solid var(--line, #e2e8f0);
    border-radius: 12px !important;
    font-size: 13.5px !important;
    font-weight: 800 !important;
    color: var(--ink, #12233a) !important;
    background: var(--paper, #f8fafc) !important;
    text-decoration: none;
  }
  .btn-action-mobile {
    display: flex !important;
    align-items: center;
    justify-content: center !important;
    gap: 8px;
    width: 100%;
    padding: 12px 16px !important;
    border-radius: 12px !important;
    font-size: 14px !important;
    font-weight: 800 !important;
    background: var(--teal, #1d8f76) !important;
    color: #ffffff !important;
    box-shadow: 0 4px 14px var(--accent-soft, rgba(29, 143, 118, 0.25));
    border: 0;
    text-decoration: none;
  }
  h1 {
    font-size: 30px;
  }
  .safe-hero {
    padding: 36px 16px;
  }
  .safe-searchbar {
    flex-direction: column;
  }
  .safe-searchbar input {
    width: 100%;
  }
  .safe-cta-box {
    padding: 24px;
  }
}

@keyframes slideDownMenu {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>

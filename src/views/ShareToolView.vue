<template>
  <div class="share-tool-page">
    <!-- Sticky Nav -->
    <header class="sticky-nav">
      <nav class="wrap">
        <div class="logo">
          <router-link to="/" class="logo-link">
            <i class="ti ti-shield-check"></i>
            <span>Tunza</span>
            <span class="sub-badge">Tunza Link</span>
          </router-link>
        </div>

        <div class="navlinks">
          <router-link to="/">Home</router-link>
          <router-link to="/share" class="active">Tunza Link Tool</router-link>
          <router-link to="/safe">Channel Grader</router-link>
        </div>

        <div class="navside">
          <PalettePicker />
          <router-link to="/profiles" class="btn btn-primary">
            <span>Launch App</span>
            <i class="ti ti-arrow-right"></i>
          </router-link>
        </div>
      </nav>
    </header>

    <!-- Main Container -->
    <main class="main-content">
      <div class="wrap tool-header">
        <div class="kicker">Free Tunza Link Sharing Tool</div>
        <h1>Share any YouTube video cleanly — <span>no ads, no comments, no rabbit holes.</span></h1>
        <p class="lead">
          Paste any YouTube link to generate a clean, distraction-free page. Perfect for sending educational videos to your kids, students, family WhatsApp groups, or school classes without sending them into YouTube's algorithm.
        </p>

        <!-- Interactive Generator -->
        <div class="generator-box">
          <form @submit.prevent="generateLink" class="gen-form">
            <div class="input-wrap">
              <i class="ti ti-link"></i>
              <input
                id="share-url"
                v-model="inputUrl"
                type="text"
                aria-label="YouTube video link"
                placeholder="Paste any YouTube video link (e.g. youtube.com/watch?v=...)"
                :disabled="isLoading"
              />
            </div>
            <button
              type="submit"
              class="btn btn-primary gen-btn"
              :disabled="!inputUrl.trim() || isLoading"
            >
              <i v-if="!isLoading" class="ti ti-sparkles"></i>
              <i v-else class="ti ti-loader animate-spin"></i>
              <span>{{ isLoading ? 'Generating...' : 'Create Safe Link' }}</span>
            </button>
          </form>

          <div v-if="errorMessage" class="error-pill">
            <i class="ti ti-alert-circle"></i>
            <span>{{ errorMessage }}</span>
          </div>

          <!-- Generated Link Result -->
          <div v-if="createdLink" class="result-card">
            <div class="result-top">
              <div class="badge-status">
                <i class="ti ti-clock"></i>
                <span>Active Safe Link • Valid for 1 Hour</span>
              </div>
              <span class="no-acc">No account required to watch</span>
            </div>

            <div class="video-preview-row">
              <img :src="createdLink.thumbnail" :alt="createdLink.title" class="thumb" />
              <div class="meta">
                <h3>{{ createdLink.title }}</h3>
                <p>Channel: {{ createdLink.author }}</p>
                <div class="url-copy-field">
                  <input id="share-result-url" :value="createdLink.url" readonly aria-label="Generated Tunza link" @click="$event.target.select()" />
                </div>
              </div>
            </div>

            <div class="action-buttons-row">
              <button @click="copyLink" class="btn btn-ghost copy-btn">
                <i :class="copied ? 'ti ti-check' : 'ti ti-copy'"></i>
                <span>{{ copied ? 'Link Copied! ✓' : 'Copy Safe Link' }}</span>
              </button>
              <button @click="shareWhatsApp" class="btn btn-ghost wa-btn">
                <i class="ti ti-brand-whatsapp"></i>
                <span>Share on WhatsApp</span>
              </button>
              <button @click="openPlayer" class="btn btn-primary watch-btn">
                <i class="ti ti-player-play"></i>
                <span>Watch in Safe Player</span>
              </button>
            </div>

            <div class="upgrade-ladder-banner">
              <span>⏱️ Guest link expires in 1 hour. <router-link to="/?auth=signup" class="text-teal font-bold">Register free</router-link> to keep links active for 24h, or get Tunza Household for permanent libraries.</span>
            </div>
          </div>
        </div>

        <!-- Trust Row -->
        <div class="trust-pills-row">
          <span><i class="ti ti-ad-off"></i> Zero Pre-roll Ads</span>
          <span><i class="ti ti-route-off"></i> Zero Recommended Sidebar</span>
          <span><i class="ti ti-message-off"></i> Zero Comments</span>
          <span><i class="ti ti-device-mobile"></i> Opens on Any Phone/Tablet</span>
        </div>
      </div>

      <!-- Feature Comparison / Why Use Safe Link -->
      <section class="section-benefits wrap">
        <div class="center-intro">
          <span class="eyebrow">Why Use Tunza Safe Link?</span>
          <h2>Standard YouTube links are designed to keep kids trapped</h2>
          <p>When you send a normal YouTube link, YouTube surrounds the video with endless distractions.</p>
        </div>

        <div class="comparison-grid">
          <div class="comp-card bad">
            <div class="comp-icon bad">✕</div>
            <h4>Sending a Standard YouTube Link</h4>
            <ul>
              <li><i class="ti ti-x"></i> Autoplay automatically pulls kids into unrelated videos</li>
              <li><i class="ti ti-x"></i> High-dopamine, sub-2-second cuts in sidebar thumbnails</li>
              <li><i class="ti ti-x"></i> Unmoderated comment sections and commercial ads</li>
              <li><i class="ti ti-x"></i> Hard to transition away without tantrums</li>
            </ul>
          </div>

          <div class="comp-card good">
            <div class="comp-icon good">✓</div>
            <h4>Sending a Tunza Safe Link</h4>
            <ul>
              <li><i class="ti ti-check"></i> Isolated, sterile player container — only what you sent</li>
              <li><i class="ti ti-check"></i> Zero sidebar, zero autoplay next-up, zero algorithm</li>
              <li><i class="ti ti-check"></i> No comments, product placements, or merchandise links</li>
              <li><i class="ti ti-check"></i> Recipient doesn't need to install any app or create an account</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- The Expiration Ladder Section -->
      <section class="section-ladder wrap">
        <div class="center-intro">
          <span class="eyebrow">Link Lifespan Ladder</span>
          <h2>Built for respectful, parent-controlled screen time</h2>
        </div>

        <div class="ladder-grid">
          <div class="ladder-card">
            <span class="ladder-tag">Guest</span>
            <h3>1-Hour Access</h3>
            <p>Paste and send right away. Great for a single afternoon cartoon or one homework video.</p>
            <div class="ladder-footer">No account needed</div>
          </div>

          <div class="ladder-card featured">
            <span class="ladder-tag tag-teal">Free Account</span>
            <h3>24-Hour Access</h3>
            <p>Sign up free in 30 seconds. Links stay live all day for weekend viewings and family sharing.</p>
            <div class="ladder-footer">Free forever</div>
          </div>

          <div class="ladder-card">
            <span class="ladder-tag tag-coral">Household Premium</span>
            <h3>Permanent Storage</h3>
            <p>Links never expire. Save directly to your child's age-specific playlist or family library.</p>
            <div class="ladder-footer">KES 600/month or KES 6,000/yr</div>
          </div>
        </div>
      </section>

      <!-- Bottom CTA Banner -->
      <section class="bottom-cta-section wrap">
        <div class="cta-inner-card">
          <h2>Ready for permanent whitelists on every device?</h2>
          <p>Give your children their own safe library, calibrated to their age band, with zero algorithmic intrusion.</p>
          <router-link to="/?plan=monthly" class="btn btn-primary btn-large">
            <span>Start 7-Day Free Trial</span>
            <i class="ti ti-arrow-right"></i>
          </router-link>
        </div>
      </section>
    </main>

    <!-- Footer -->
    <footer class="site-footer">
      <div class="wrap footer-content">
        <div class="footer-left">
          <div class="logo-link">
            <i class="ti ti-shield-check"></i>
            <span>Tunza</span>
          </div>
          <p>Child-safe video platform for mindful parents.</p>
        </div>
        <div class="footer-links">
          <router-link to="/">Home</router-link>
          <router-link to="/profiles">Launch App</router-link>
          <router-link to="/safe">Channel Grader</router-link>
        </div>
      </div>
      <div class="wrap footer-bottom">
        <small>© 2026 Tunza. Built with care for parents everywhere.</small>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import PalettePicker from '../components/PalettePicker.vue';

const router = useRouter();

const inputUrl = ref('');
const isLoading = ref(false);
const errorMessage = ref('');
const createdLink = ref(null);
const copied = ref(false);

async function generateLink() {
  const url = inputUrl.value.trim();
  if (!url) {
    errorMessage.value = 'Please paste a valid YouTube video link.';
    return;
  }

  isLoading.value = true;
  errorMessage.value = '';
  createdLink.value = null;

  try {
    const res = await fetch('/api/share/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, duration_type: 'guest_1h' })
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      errorMessage.value = data.error || 'Failed to generate safe link.';
      return;
    }

    const base = window.location.href.split('#')[0];
    const fullUrl = `${base}#/watch?s=${data.token}`;

    createdLink.value = {
      token: data.token,
      url: fullUrl,
      title: data.video?.title || 'Clean Safe Video',
      author: data.video?.author || 'YouTube Channel',
      thumbnail: data.video?.thumbnail || `https://img.youtube.com/vi/${data.video?.platform_video_id}/hqdefault.jpg`
    };
  } catch (err) {
    errorMessage.value = 'Network error: could not connect to Tunza server.';
  } finally {
    isLoading.value = false;
  }
}

function copyLink() {
  if (!createdLink.value) return;
  navigator.clipboard.writeText(createdLink.value.url).then(() => {
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 3000);
  }).catch(() => {});
}

function shareWhatsApp() {
  if (!createdLink.value) return;
  const msg = encodeURIComponent(`Watch this video safely on Tunza (clean, no ads or rabbit holes):\n${createdLink.value.url}`);
  window.open(`https://wa.me/?text=${msg}`, '_blank');
}

function openPlayer() {
  if (!createdLink.value) return;
  router.push(`/watch?s=${createdLink.value.token}`);
}
</script>

<style scoped>
.share-tool-page {
  font-family: 'Manrope', system-ui, sans-serif;
  background: var(--paper);
  color: var(--ink);
  min-height: 100vh;
}

.wrap {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 24px;
}

/* Nav */
.sticky-nav {
  position: sticky;
  top: 0;
  z-index: 1000;
  background: var(--navy);
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
}
.sticky-nav nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  gap: 16px;
}
.logo-link {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  font-size: 19px;
  color: #fff;
  text-decoration: none;
}
.logo-link i { color: var(--accent); font-size: 24px; }
.sub-badge {
  font-size: 10px;
  background: var(--accent-soft);
  color: var(--accent);
  padding: 3px 8px;
  border-radius: 999px;
  font-weight: 700;
  text-transform: uppercase;
}

.navlinks {
  display: flex;
  gap: 6px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  padding: 4px;
}
.navlinks a {
  padding: 7px 16px;
  border-radius: 999px;
  color: #c7d2dc;
  text-decoration: none;
  font-size: 13.5px;
  font-weight: 600;
}
.navlinks a.active {
  background: var(--accent);
  color: var(--navy);
  font-weight: 800;
}

.navside { display: flex; align-items: center; gap: 12px; }

.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid transparent;
  font-family: inherit;
  transition: all 0.15s ease;
}
.btn-primary { background: var(--accent); color: var(--navy); }
.btn-primary:hover { filter: brightness(1.1); }
.btn-ghost { background: transparent; border-color: var(--line); color: var(--ink); }
.btn-large { padding: 14px 26px; font-size: 16px; }

/* Tool Header */
.main-content {
  padding: 60px 0 80px;
}
.tool-header {
  text-align: center;
  max-width: 820px;
}
.kicker {
  display: inline-block;
  background: var(--navy-2);
  color: var(--accent);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  padding: 5px 14px;
  border-radius: 999px;
  margin-bottom: 18px;
  text-transform: uppercase;
}
h1 {
  font-size: 40px;
  line-height: 1.2;
  font-weight: 800;
  margin: 0 0 16px;
}
h1 span { color: var(--teal); }
.lead {
  font-size: 16.5px;
  color: var(--ink-soft);
  line-height: 1.6;
  margin: 0 auto 36px;
  max-width: 680px;
}

/* Generator Box */
.generator-box {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.06);
  text-align: left;
  margin-bottom: 24px;
}
.gen-form {
  display: flex;
  gap: 10px;
}
@media (max-width: 640px) {
  .gen-form { flex-direction: column; }
}
.input-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 0 14px;
}
.input-wrap i { color: var(--ink-soft); font-size: 18px; margin-right: 8px; }
.input-wrap input {
  flex: 1;
  background: transparent;
  border: 0;
  padding: 13px 0;
  font-size: 14.5px;
  color: var(--ink);
  outline: none;
  font-family: inherit;
}
.gen-btn { white-space: nowrap; padding: 13px 22px; }

.error-pill {
  margin-top: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(244, 63, 94, 0.1);
  color: #e11d48;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
}

/* Result Card */
.result-card {
  margin-top: 22px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 20px;
}
.result-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
  flex-wrap: wrap;
  gap: 8px;
}
.badge-status {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(29, 143, 118, 0.14);
  color: var(--teal);
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}
.no-acc { font-size: 12px; color: var(--ink-soft); }

.video-preview-row {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-bottom: 16px;
}
@media (max-width: 560px) {
  .video-preview-row { flex-direction: column; align-items: flex-start; }
}
.thumb {
  width: 140px;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 8px;
  background: #000;
}
.meta { flex: 1; }
.meta h3 { margin: 0 0 4px; font-size: 16px; font-weight: 800; line-height: 1.35; }
.meta p { margin: 0 0 10px; font-size: 12.5px; color: var(--ink-soft); }
.url-copy-field input {
  width: 100%;
  background: var(--card);
  border: 1px solid var(--line);
  color: var(--teal);
  font-family: monospace;
  font-size: 13px;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
}

.action-buttons-row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.wa-btn { background: #25d366; color: #0c2438; border-color: #25d366; font-weight: 800; }
.watch-btn { margin-left: auto; }
@media (max-width: 600px) {
  .watch-btn { margin-left: 0; width: 100%; justify-content: center; }
}

.upgrade-ladder-banner {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  font-size: 12px;
  color: var(--ink-soft);
  line-height: 1.5;
}

.trust-pills-row {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  justify-content: center;
  font-size: 13px;
  color: var(--ink-soft);
  margin-top: 24px;
}
.trust-pills-row span { display: inline-flex; align-items: center; gap: 6px; }
.trust-pills-row i { color: var(--teal); }

/* Comparison Section */
.section-benefits {
  padding-top: 72px;
}
.center-intro {
  text-align: center;
  max-width: 620px;
  margin: 0 auto 40px;
}
.center-intro h2 { font-size: 30px; font-weight: 800; margin: 0 0 10px; }
.center-intro p { font-size: 15px; color: var(--ink-soft); margin: 0; line-height: 1.6; }
.eyebrow {
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--teal-ink);
  background: var(--accent-soft);
  padding: 4px 12px;
  border-radius: 999px;
  display: inline-block;
  margin-bottom: 12px;
}

.comparison-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}
@media (max-width: 720px) {
  .comparison-grid { grid-template-columns: 1fr; }
}
.comp-card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 28px;
}
.comp-card.bad { border-left: 4px solid var(--coral); }
.comp-card.good { border-left: 4px solid var(--teal); }
.comp-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 16px;
  margin-bottom: 14px;
}
.comp-icon.bad { background: rgba(217, 104, 63, 0.15); color: var(--coral); }
.comp-icon.good { background: rgba(29, 143, 118, 0.15); color: var(--teal); }
.comp-card h4 { margin: 0 0 16px; font-size: 17px; font-weight: 800; }
.comp-card ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.comp-card li { display: flex; align-items: flex-start; gap: 10px; font-size: 13.5px; color: var(--ink-soft); line-height: 1.5; }
.comp-card.bad li i { color: var(--coral); margin-top: 2px; }
.comp-card.good li i { color: var(--teal); margin-top: 2px; }

/* Ladder */
.section-ladder {
  padding-top: 72px;
}
.ladder-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}
@media (max-width: 768px) {
  .ladder-grid { grid-template-columns: 1fr; }
}
.ladder-card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
}
.ladder-card.featured {
  border: 2px solid var(--teal);
  box-shadow: 0 8px 24px rgba(29, 143, 118, 0.12);
}
.ladder-tag {
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--ink-soft);
  margin-bottom: 8px;
}
.tag-teal { color: var(--teal); }
.tag-coral { color: var(--coral); }
.ladder-card h3 { margin: 0 0 8px; font-size: 20px; font-weight: 800; }
.ladder-card p { font-size: 13.5px; color: var(--ink-soft); line-height: 1.55; flex: 1; margin: 0 0 16px; }
.ladder-footer { font-size: 12px; font-weight: 700; color: var(--ink); border-top: 1px solid var(--line); padding-top: 12px; }

/* Bottom CTA */
.bottom-cta-section {
  padding-top: 72px;
}
.cta-inner-card {
  background: var(--navy);
  color: #fff;
  border-radius: 20px;
  padding: 44px 32px;
  text-align: center;
}
.cta-inner-card h2 { font-size: 28px; font-weight: 800; margin: 0 0 10px; }
.cta-inner-card p { color: #c7d2dc; font-size: 15px; max-width: 580px; margin: 0 auto 24px; line-height: 1.6; }

/* Footer */
.site-footer {
  background: var(--navy);
  color: #9fb0be;
  padding: 44px 0 20px;
  margin-top: 80px;
  font-size: 13.5px;
}
.footer-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
  padding-bottom: 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.footer-left p { margin: 6px 0 0; font-size: 13px; color: #8ea0b0; }
.footer-links { display: flex; gap: 20px; }
.footer-links a { color: #c7d2dc; text-decoration: none; font-weight: 600; }
.footer-links a:hover { color: var(--accent); }
.footer-bottom { text-align: center; padding-top: 20px; color: #6e8191; font-size: 12px; }
</style>

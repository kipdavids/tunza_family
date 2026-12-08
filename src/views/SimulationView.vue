<template>
  <div class="page">
    <SiteHeader />

    <main id="main-content">
      <!-- HERO -->
      <section class="hero">
        <div class="hero-inner">
          <div class="hero-copy">
            <span class="pill pill-dark"><i></i> Live product walkthrough</span>
            <h1>See Tunza<br><em>in motion.</em></h1>
            <p class="hero-lead">
              Watch how a parent curates videos in the backend and how a child experiences only the
              safe, approved stream on their device.
            </p>
            <div class="hero-points">
              <span class="point"><span class="dot" aria-hidden="true"></span>Parent signs in and adds a video</span>
              <span class="point"><span class="dot" aria-hidden="true"></span>Video is approved into a child pool</span>
              <span class="point"><span class="dot" aria-hidden="true"></span>Kid opens Tunza Kids and plays it</span>
            </div>
            <div class="hero-actions">
              <a href="#walkthrough" class="btn btn-light">Watch the walkthrough</a>
              <router-link to="/auth?mode=register&trial=true" class="btn btn-ghost">Create family library</router-link>
            </div>
          </div>

          <div class="login-showcase" aria-label="Animated sign-in preview">
            <div class="ambient ambient-a" aria-hidden="true"></div>
            <div class="ambient ambient-b" aria-hidden="true"></div>
            <form class="login-card" @submit.prevent="signIn">
              <div class="login-head">
                <span class="login-mark">T</span>
                <h2>Welcome Back</h2>
                <p>Sign in to access your curator tools and family profiles.</p>
              </div>

              <button type="button" class="google-btn" @click="signIn">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.94H1.26v3.15C3.25 21.36 7.33 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.26c-.25-.72-.38-1.49-.38-2.26s.13-1.54.38-2.26V6.59H1.26C.46 8.18 0 9.97 0 12s.46 3.82 1.26 5.41l4.02-3.15z"/>
                  <path fill="#EA4335" d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.64 1.26 6.59l4.02 3.15c.95-2.84 3.6-4.97 6.72-4.97z"/>
                </svg>
                Continue with Google
              </button>

              <div class="divider"><span>or with password</span></div>

              <label>
                <span>Phone or email</span>
                <input v-model="email" type="text" placeholder="you@example.com" autocomplete="username">
              </label>
              <label>
                <span>Password</span>
                <input v-model="password" type="password" placeholder="••••••••" autocomplete="current-password">
              </label>

              <button type="submit" class="submit-btn">
                <span>Sign In to Sanctuary</span>
                <span class="btn-shimmer" aria-hidden="true"></span>
              </button>

              <p class="switch-mode">
                Don't have an account?
                <router-link to="/auth?mode=register">Create Account</router-link>
              </p>

              <div class="login-status" aria-live="polite">
                <span class="status-dot" aria-hidden="true"></span>
                <span>{{ loginStatus }}</span>
              </div>
            </form>
            <p class="showcase-note">Preview only — sign-in happens on the real Tunza login page.</p>
          </div>
        </div>
      </section>

      <!-- WALKTHROUGH -->
      <section id="walkthrough" class="section section-cream">
        <div class="container">
          <div class="center-head">
            <span class="pill"><i></i> Simulation</span>
            <h2>Parent curation to kid playback</h2>
            <p class="section-lead">A demonstrative flow showing how Tunza moves from parent control to a calm kid experience.</p>
          </div>

          <div class="sim-shell">
            <div class="sim-controls">
              <div class="tablist" role="tablist" aria-label="Simulation perspective">
                <button
                  id="tab-parents"
                  type="button"
                  role="tab"
                  :aria-selected="activeTab === 'parents'"
                  :tabindex="activeTab === 'parents' ? 0 : -1"
                  :class="{ active: activeTab === 'parents' }"
                  @click="selectTab('parents')"
                  @keydown="onTabKeydown($event, 'parents')"
                >Parents</button>
                <button
                  id="tab-kids"
                  type="button"
                  role="tab"
                  :aria-selected="activeTab === 'kids'"
                  :tabindex="activeTab === 'kids' ? 0 : -1"
                  :class="{ active: activeTab === 'kids' }"
                  @click="selectTab('kids')"
                  @keydown="onTabKeydown($event, 'kids')"
                >Kids</button>
              </div>
              <button type="button" class="play-toggle" @click="playing = !playing" :aria-pressed="playing">
                {{ playing ? 'Pause' : 'Play' }}
              </button>
            </div>

            <div class="sim-grid">
              <div class="steps" :aria-label="activeTab === 'parents' ? 'Parent steps' : 'Kid steps'">
                <button
                  v-for="(step, i) in currentSteps"
                  :key="step.title"
                  type="button"
                  class="step-btn"
                  :class="{ current: i === activeStep, done: i < activeStep }"
                  @click="goToStep(i)"
                >
                  <span class="step-num">{{ i + 1 }}</span>
                  <span class="step-text">
                    <strong>{{ step.title }}</strong>
                    <small>{{ step.caption }}</small>
                  </span>
                </button>
                <div class="progress-track" aria-hidden="true">
                  <div class="progress-fill" :style="{ width: progressWidth }"></div>
                </div>
              </div>

              <div class="stage" role="tabpanel" :aria-labelledby="activeTab === 'parents' ? 'tab-parents' : 'tab-kids'" :data-scene="activeTab + '-' + activeStep">
                <div class="stage-top">
                  <span class="stage-badge">{{ activeTab === 'parents' ? 'Curator backend' : 'Tunza Kids PWA' }}</span>
                  <span class="stage-step">Step {{ activeStep + 1 }} / {{ currentSteps.length }}</span>
                </div>
                <div class="sim-cursor" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" class="cursor-svg"><path d="M5 3l14 8-7 2-3 8-4-18z" fill="#12233a" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>
                  <span class="click-ring"></span>
                </div>

                <!-- PARENTS SCENE -->
                <div v-if="activeTab === 'parents'" class="scene" :key="'p-' + activeStep">
                  <div v-if="activeStep === 0" class="mock-window">
                    <div class="mock-bar"><span></span><span></span><span></span><div class="mock-url">tunza.app/#/auth</div></div>
                    <div class="mock-body login-mock">
                      <div class="mock-login-card">
                        <div class="mock-mark">T</div>
                        <div class="mock-title">Welcome Back</div>
                        <div class="mock-field"><span>Email</span><div class="typing">parent@family.com<span class="caret"></span></div></div>
                        <div class="mock-field"><span>Password</span><div class="typing">••••••••</div></div>
                        <div class="mock-submit pulse">Sign In to Sanctuary</div>
                      </div>
                    </div>
                  </div>

                  <div v-else-if="activeStep === 1" class="mock-window">
                    <div class="mock-bar"><span></span><span></span><span></span><div class="mock-url">tunza.app/#/curator</div></div>
                    <div class="mock-body curator-mock">
                      <div class="mock-sidebar">
                        <div class="ms-brand">T Tunza</div>
                        <div class="ms-item active">Library</div>
                        <div class="ms-item">Profiles</div>
                        <div class="ms-item muted">Pools</div>
                      </div>
                      <div class="mock-main">
                        <div class="mm-head"><strong>Curator Library</strong><span class="mm-pill">2 videos</span></div>
                        <div class="add-bar">
                          <span class="add-url">https://youtube.com/watch?v=abc123</span>
                          <span class="add-btn">Add</span>
                        </div>
                        <div class="video-row"><span class="thumb">▶</span><span>Octonauts - Ocean Rescue</span><span class="tag">Approved</span></div>
                        <div class="video-row"><span class="thumb">▶</span><span>Numberblocks - Counting</span><span class="tag">Approved</span></div>
                      </div>
                    </div>
                  </div>

                  <div v-else-if="activeStep === 2" class="mock-window">
                    <div class="mock-bar"><span></span><span></span><span></span><div class="mock-url">tunza.app/#/curator</div></div>
                    <div class="mock-body curator-mock">
                      <div class="mock-sidebar">
                        <div class="ms-brand">T Tunza</div>
                        <div class="ms-item active">Library</div>
                        <div class="ms-item">Profiles</div>
                      </div>
                      <div class="mock-main">
                        <div class="mm-head"><strong>Add to child pool</strong></div>
                        <div class="modal-mock">
                          <div class="modal-title">Save Video</div>
                          <div class="mock-field"><span>Title</span><div class="typing">Wild Kratts - Rainforest</div></div>
                          <div class="mock-field"><span>Assign to</span><div class="chips"><span class="chip selected">Amani (7)</span><span class="chip">Zuri (4)</span></div></div>
                          <div class="mock-submit pulse">Save &amp; approve</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div v-else class="mock-window">
                    <div class="mock-bar"><span></span><span></span><span></span><div class="mock-url">tunza.app/#/curator</div></div>
                    <div class="mock-body success-mock">
                      <div class="success-burst" aria-hidden="true">✓</div>
                      <h3>Video approved for Amani</h3>
                      <p>Wild Kratts is now in Amani’s safe pool. It will appear on their Tunza Kids device.</p>
                      <div class="success-tags"><span>Pool: Science</span><span>Profile: Amani</span><span>No ads feed</span></div>
                    </div>
                  </div>
                </div>

                <!-- KIDS SCENE -->
                <div v-else class="scene" :key="'k-' + activeStep">
                  <div v-if="activeStep === 0" class="mock-window kid-theme">
                    <div class="mock-bar"><span></span><span></span><span></span><div class="mock-url">tunza.app/#/kids</div></div>
                    <div class="mock-body kids-home">
                      <div class="kids-brand">🦁 Tunza Kids</div>
                      <p>Pick your profile to watch safe videos.</p>
                      <div class="profile-pick">
                        <button type="button" class="profile-card selected-p"><span class="av">🦊</span><strong>Amani</strong><small>Age 7</small></button>
                        <button type="button" class="profile-card"><span class="av">🐼</span><strong>Zuri</strong><small>Age 4</small></button>
                      </div>
                    </div>
                  </div>

                  <div v-else-if="activeStep === 1" class="mock-window kid-theme">
                    <div class="mock-bar"><span></span><span></span><span></span><div class="mock-url">tunza.app/#/kid</div></div>
                    <div class="mock-body kids-feed">
                      <div class="feed-head"><strong>Amani’s videos</strong><span class="feed-pill">Parent curated</span></div>
                      <div class="feed-grid">
                        <div class="feed-card highlight"><div class="feed-thumb">🌿<span class="play">▶</span></div><div class="feed-title">Wild Kratts - Rainforest</div><div class="feed-meta">New • Approved by parent</div></div>
                        <div class="feed-card"><div class="feed-thumb alt">🐙<span class="play">▶</span></div><div class="feed-title">Octonauts - Ocean Rescue</div><div class="feed-meta">Science</div></div>
                        <div class="feed-card"><div class="feed-thumb alt2">🔢<span class="play">▶</span></div><div class="feed-title">Numberblocks - Counting</div><div class="feed-meta">Math</div></div>
                      </div>
                    </div>
                  </div>

                  <div v-else class="mock-window kid-theme">
                    <div class="mock-bar"><span></span><span></span><span></span><div class="mock-url">tunza.app/#/kid</div></div>
                    <div class="mock-body kids-player">
                      <div class="player-frame">
                        <div class="player-scene">🌿 Wild Kratts - Rainforest</div>
                        <div class="player-controls"><span class="pc">⏮</span><span class="pc play-big">⏸</span><span class="pc">⏭</span><div class="bar"><div class="bar-fill"></div></div><span class="time">1:24 / 5:10</span></div>
                      </div>
                      <div class="player-note">Only parent-approved videos. No Shorts, no comments, no surprise recommendations.</div>
                    </div>
                  </div>
                </div>

                <p class="scene-caption">{{ currentSteps[activeStep].detail }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="cta">
        <div class="container">
          <h2>Ready to try the real thing?</h2>
          <p>Create your family library, curate a few videos, and install Tunza Kids on your child’s device.</p>
          <div class="cta-actions">
            <router-link to="/auth?mode=register&trial=true" class="btn btn-light">Create family library</router-link>
            <router-link to="/kids" class="btn btn-ghost-dark">Open Tunza Kids</router-link>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <div>
          <div class="footer-brand">
            <span class="brand-mark">T</span><span class="brand-name">Tunza</span>
          </div>
          <p>A calm, parent-controlled video boundary for families and classrooms.</p>
        </div>
        <nav aria-label="Footer">
          <router-link to="/">Home</router-link>
          <router-link to="/kids">Tunza Kids</router-link>
          <router-link to="/auth?mode=login">Sign in</router-link>
        </nav>
      </div>
      <div class="container footer-bottom">© {{ new Date().getFullYear() }} Tunza. Built with care for children and parents.</div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import SiteHeader from '../components/SiteHeader.vue';

const router = useRouter();
const email = ref('');
const password = ref('');
const activeTab = ref('parents');
const activeStep = ref(0);
const playing = ref(true);
const loginStatus = ref('Secure sign-in ready');
let timer = null;
let statusTimer = null;

const parentSteps = [
  { title: 'Sign in', caption: 'Parent opens Tunza', detail: 'Parent signs into the Tunza sanctuary to access curator tools.' },
  { title: 'Add video', caption: 'Paste URL in curator', detail: 'Parent adds a YouTube/Vimeo link in the quick-add bar and sees it in the library.' },
  { title: 'Approve for child', caption: 'Assign to profile/pool', detail: 'Parent assigns the video to a child profile or pool so only approved kids can see it.' },
  { title: 'Ready for kids', caption: 'Curated and safe', detail: 'The video is now curated. No open feed, no surprise recommendations.' },
];
const kidSteps = [
  { title: 'Open Tunza Kids', caption: 'Pick a profile', detail: 'Child opens the Tunza Kids PWA and selects their profile.' },
  { title: 'Browse safe videos', caption: 'Only approved content', detail: 'Amani sees only videos curated by the parent, including the newly added one.' },
  { title: 'Play video', caption: 'Calm playback', detail: 'The child plays the approved video in a simple player with no Shorts/comments feed.' },
];

const currentSteps = computed(() => (activeTab.value === 'parents' ? parentSteps : kidSteps));
const progressWidth = computed(() => `${((activeStep.value + 1) / currentSteps.value.length) * 100}%`);

function selectTab(tab) {
  activeTab.value = tab;
  activeStep.value = 0;
}
function goToStep(i) { activeStep.value = i; }
function onTabKeydown(e, tab) {
  const tabs = ['parents', 'kids'];
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const idx = tabs.indexOf(tab);
    const next = tabs[(idx + dir + tabs.length) % tabs.length];
    selectTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  }
}

function tick() {
  if (!playing.value) return;
  const next = activeStep.value + 1;
  if (next < currentSteps.value.length) {
    activeStep.value = next;
  } else if (activeTab.value === 'parents') {
    activeTab.value = 'kids';
    activeStep.value = 0;
  } else {
    activeTab.value = 'parents';
    activeStep.value = 0;
  }
}

const signIn = () => {
  router.push({ path: '/auth', query: { mode: 'login', ...(email.value ? { email: email.value } : {}) } });
};

onMounted(() => {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce) playing.value = false;
  timer = setInterval(tick, 3200);
  const statuses = ['Secure sign-in ready', 'Checking family account...', 'Loading curator tools...'];
  let si = 0;
  statusTimer = setInterval(() => { si = (si + 1) % statuses.length; loginStatus.value = statuses[si]; }, 2400);
});
onUnmounted(() => { clearInterval(timer); clearInterval(statusTimer); });
watch(activeTab, () => { activeStep.value = 0; });
</script>

<style scoped>
.page { min-height: 100vh; background: var(--kivvie-cream, #f6f3ed); color: var(--kivvie-ink, #1d2b25); }
.container { width: min(1160px, calc(100% - 48px)); margin: 0 auto; }
.hero { background: radial-gradient(1000px 500px at 70% 20%, #1c4b38, transparent), linear-gradient(140deg, #0d2b22, #123a2c); color: #fff; overflow: clip; }
.hero-inner { width: min(1160px, calc(100% - 48px)); margin: 0 auto; padding: 82px 0 88px; display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: center; }
.pill { display: inline-flex; align-items: center; gap: 8px; padding: 6px 13px; border-radius: 999px; background: #dfe9dc; color: #35604a; font-size: 10px; font-weight: 800; letter-spacing: .13em; text-transform: uppercase; }
.pill i { width: 7px; height: 7px; border-radius: 50%; background: #3f9c6e; }
.pill-dark { background: rgb(255 255 255 / .1); color: #bfe6cf; }
.hero h1 { font-size: clamp(2.8rem, 5.8vw, 4.8rem); line-height: 1; margin: 22px 0 18px; letter-spacing: -.04em; }
.hero h1 em { font-style: normal; color: #9dd9b4; }
.hero-lead { color: #c3d4c9; font-size: 17px; line-height: 1.6; max-width: 46ch; }
.hero-points { display: flex; flex-direction: column; gap: 10px; margin-top: 26px; }
.point { display: flex; align-items: center; gap: 10px; color: #b6cdbd; font-size: 13px; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: #7fd0a8; box-shadow: 0 0 0 4px rgba(127,208,168,.12); }
.hero-actions { display: flex; gap: 12px; margin-top: 28px; flex-wrap: wrap; }
.btn { display: inline-flex; align-items: center; justify-content: center; padding: 12px 18px; border-radius: 11px; font-size: 13px; font-weight: 750; text-decoration: none; border: 1px solid transparent; }
.btn-light { background: #fff; color: #13392b; }
.btn-ghost { background: transparent; color: #e7f2ea; border-color: rgba(255,255,255,.18); }
.btn-ghost-dark { background: transparent; color: #fff; border-color: rgba(255,255,255,.2); }

/* Login showcase motion */
.login-showcase { position: relative; min-width: 0; }
.ambient { position: absolute; border-radius: 50%; filter: blur(2px); pointer-events: none; }
.ambient-a { width: 180px; height: 180px; right: -20px; top: -20px; background: radial-gradient(circle, rgba(127,208,168,.28), transparent 70%); }
.ambient-b { width: 140px; height: 140px; left: -10px; bottom: 30px; background: radial-gradient(circle, rgba(157,217,180,.18), transparent 70%); }
@media (prefers-reduced-motion: no-preference) {
  .ambient-a { animation: floatA 7s ease-in-out infinite; }
  .ambient-b { animation: floatB 9s ease-in-out infinite; }
  .login-card { animation: cardIn .7s cubic-bezier(.2,.8,.2,1) both; }
  .point { animation: fadeUp .5s ease both; }
  .point:nth-child(2) { animation-delay: .08s; }
  .point:nth-child(3) { animation-delay: .16s; }
  .btn-shimmer { animation: shimmer 2.8s linear infinite; }
  .status-dot { animation: pulseDot 1.8s ease-in-out infinite; }
  .pulse { animation: pulseBtn 2.2s ease-in-out infinite; }
}
@keyframes floatA { 0%,100%{ transform: translateY(0) } 50%{ transform: translateY(-10px) } }
@keyframes floatB { 0%,100%{ transform: translateY(0) } 50%{ transform: translateY(8px) } }
@keyframes cardIn { from { opacity: 0; transform: translateY(18px) scale(.985); } to { opacity: 1; transform: none; } }
@keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes shimmer { from { transform: translateX(-120%); } to { transform: translateX(220%); } }
@keyframes pulseDot { 0%,100%{ opacity:.45; transform: scale(1);} 50%{ opacity:1; transform: scale(1.35);} }
@keyframes pulseBtn { 0%,100%{ box-shadow: 0 0 0 0 rgba(61,143,111,.28); } 50%{ box-shadow: 0 0 0 8px rgba(61,143,111,0); } }

.login-card { position: relative; display: block; width: min(420px, 100%); margin: 0 auto; background: #fff; color: #1d2b25; border-radius: 22px; padding: 30px; box-shadow: 0 30px 70px rgb(0 0 0 / .3); }
.login-head { text-align: center; margin-bottom: 24px; }
.login-mark { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 13px; background: var(--kivvie-green, #3d8f6f); color: #fff; font-size: 21px; font-weight: 900; margin: 0 auto 12px; }
.login-head h2 { font-size: 25px; font-weight: 800; letter-spacing: -.035em; margin: 0 0 5px; }
.login-head p { color: #5f6b63; font-size: 12px; margin: 0; }
.google-btn { width: 100%; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 12px; border: 1px solid var(--kivvie-line, #d9e3dc); border-radius: 12px; background: var(--kivvie-cream, #f6f3ed); color: #1d2b25; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.divider { display: flex; align-items: center; gap: 12px; margin: 18px 0; color: #7b877f; font-size: 11px; text-transform: uppercase; letter-spacing: .1em; }
.divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: var(--kivvie-line, #d9e3dc); }
.login-card label { display: block; margin-bottom: 14px; }
.login-card label span { display: block; font-size: 10px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: #5f6b63; margin-bottom: 6px; }
.login-card input { width: 100%; box-sizing: border-box; padding: 11px 13px; border: 1px solid var(--kivvie-line, #d9e3dc); border-radius: 10px; background: var(--kivvie-cream, #f6f3ed); color: #1d2b25; font: inherit; font-size: 13px; outline: none; }
.login-card input:focus-visible { outline: 2px solid var(--kivvie-green, #3d8f6f); outline-offset: 1px; }
.submit-btn { position: relative; overflow: hidden; width: 100%; padding: 13px; border: 0; border-radius: 11px; background: var(--kivvie-green, #3d8f6f); color: #fff; font: inherit; font-size: 14px; font-weight: 750; cursor: pointer; margin-top: 4px; }
.btn-shimmer { position: absolute; inset: 0; width: 45%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.22), transparent); transform: translateX(-120%); }
.switch-mode { text-align: center; font-size: 12px; color: #5f6b63; margin: 18px 0 0; }
.switch-mode a { color: var(--kivvie-green, #3d8f6f); font-weight: 700; }
.login-status { display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 14px; font-size: 11px; color: #5f6b63; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: #3d8f6f; }
.showcase-note { text-align: center; font-size: 11px; color: #9bb4a5; margin: 14px 0 0; }

/* Simulation */
.section { padding: 88px 0; }
.section-cream { background: var(--kivvie-cream, #f6f3ed); }
.center-head { text-align: center; margin-bottom: 40px; }
.center-head h2 { font-size: clamp(2rem, 4vw, 3rem); letter-spacing: -.035em; margin: 18px 0 10px; }
.section-lead { color: #5f6b63; margin: 0; }
.sim-shell { background: #fff; border: 1px solid var(--kivvie-line, #d9e3dc); border-radius: 28px; padding: 24px; box-shadow: 0 20px 50px rgba(16,46,36,.06); }
.sim-controls { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
.tablist { display: inline-flex; gap: 6px; padding: 5px; background: #eef4ef; border-radius: 14px; }
.tablist button { border: 0; background: transparent; color: #4f6258; padding: 10px 16px; border-radius: 10px; font: inherit; font-size: 13px; font-weight: 750; cursor: pointer; }
.tablist button.active { background: #13392b; color: #fff; }
.tablist button:focus-visible { outline: 2px solid var(--kivvie-green, #3d8f6f); outline-offset: 2px; }
.play-toggle { border: 1px solid var(--kivvie-line, #d9e3dc); background: #fff; color: #1d2b25; padding: 10px 14px; border-radius: 10px; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
.sim-grid { display: grid; grid-template-columns: 320px 1fr; gap: 24px; align-items: stretch; }
.steps { display: flex; flex-direction: column; gap: 10px; }
.step-btn { display: flex; gap: 12px; align-items: flex-start; text-align: left; padding: 14px; border-radius: 16px; border: 1px solid var(--kivvie-line, #d9e3dc); background: #fbfcfb; cursor: pointer; font: inherit; }
.step-btn.current { border-color: #9ec5ad; background: #eff7f2; }
.step-btn.done .step-num { background: #3d8f6f; color: #fff; }
.step-num { width: 28px; height: 28px; flex: 0 0 28px; border-radius: 9px; display: grid; place-items: center; background: #dde8e1; color: #355245; font-size: 12px; font-weight: 800; }
.step-text strong { display: block; font-size: 13px; color: #1d2b25; }
.step-text small { display: block; font-size: 12px; color: #607267; margin-top: 2px; line-height: 1.4; }
.progress-track { height: 6px; background: #e4ece7; border-radius: 999px; overflow: hidden; margin-top: 4px; }
.progress-fill { height: 100%; background: linear-gradient(90deg, #3d8f6f, #7fd0a8); border-radius: 999px; transition: width .4s ease; }
.stage { position: relative; overflow: hidden; min-width: 0; background: #f7faf8; border: 1px solid #e1ebe5; border-radius: 22px; padding: 18px; }
.sim-cursor { position: absolute; z-index: 30; width: 28px; height: 28px; left: 72%; top: 72%; pointer-events: none; filter: drop-shadow(0 4px 8px rgba(0,0,0,.25)); transition: none; }
.cursor-svg { width: 28px; height: 28px; display: block; }
.click-ring { position: absolute; left: 2px; top: 2px; width: 18px; height: 18px; border-radius: 50%; border: 2px solid rgba(29,143,118,.0); transform: scale(.4); }
@media (prefers-reduced-motion: no-preference) {
  .stage[data-scene="parents-0"] .sim-cursor { animation: cursorP0 3.2s ease-in-out infinite; }
  .stage[data-scene="parents-1"] .sim-cursor { animation: cursorP1 3.2s ease-in-out infinite; }
  .stage[data-scene="parents-2"] .sim-cursor { animation: cursorP2 3.2s ease-in-out infinite; }
  .stage[data-scene="parents-3"] .sim-cursor { animation: cursorP3 3.2s ease-in-out infinite; }
  .stage[data-scene="kids-0"] .sim-cursor { animation: cursorK0 3.2s ease-in-out infinite; }
  .stage[data-scene="kids-1"] .sim-cursor { animation: cursorK1 3.2s ease-in-out infinite; }
  .stage[data-scene="kids-2"] .sim-cursor { animation: cursorK2 3.2s ease-in-out infinite; }
  .stage[data-scene="parents-0"] .click-ring,
  .stage[data-scene="parents-1"] .click-ring,
  .stage[data-scene="parents-2"] .click-ring,
  .stage[data-scene="kids-0"] .click-ring,
  .stage[data-scene="kids-1"] .click-ring,
  .stage[data-scene="kids-2"] .click-ring { animation: clickRing 3.2s ease-out infinite; }
}
@keyframes clickRing {
  0%, 42%, 58%, 100% { opacity: 0; transform: scale(.4); border-color: rgba(29,143,118,0); }
  45% { opacity: .9; transform: scale(.5); border-color: rgba(29,143,118,.55); }
  57% { opacity: 0; transform: scale(1.8); border-color: rgba(29,143,118,0); }
}
@keyframes cursorP0 { 0%{left:75%;top:75%} 30%{left:52%;top:52%} 45%{left:52%;top:52%;transform:scale(.92)} 55%{left:52%;top:64%;transform:scale(1)} 70%{left:52%;top:64%;transform:scale(.92)} 100%{left:75%;top:75%;transform:scale(1)} }
@keyframes cursorP1 { 0%{left:78%;top:72%} 30%{left:68%;top:34%} 45%{left:68%;top:34%;transform:scale(.92)} 60%{left:76%;top:34%;transform:scale(.92)} 75%{left:76%;top:34%;transform:scale(1)} 100%{left:78%;top:72%} }
@keyframes cursorP2 { 0%{left:78%;top:72%} 25%{left:55%;top:52%} 40%{left:55%;top:52%;transform:scale(.92)} 60%{left:55%;top:64%;transform:scale(1)} 72%{left:55%;top:64%;transform:scale(.92)} 100%{left:78%;top:72%} }
@keyframes cursorP3 { 0%{left:70%;top:70%} 50%{left:52%;top:42%} 100%{left:70%;top:70%} }
@keyframes cursorK0 { 0%{left:75%;top:72%} 35%{left:43%;top:58%} 50%{left:43%;top:58%;transform:scale(.92)} 65%{left:43%;top:58%;transform:scale(1)} 100%{left:75%;top:72%} }
@keyframes cursorK1 { 0%{left:75%;top:72%} 35%{left:28%;top:52%} 50%{left:28%;top:52%;transform:scale(.92)} 65%{left:28%;top:52%;transform:scale(1)} 100%{left:75%;top:72%} }
@keyframes cursorK2 { 0%{left:75%;top:72%} 35%{left:50%;top:58%} 50%{left:50%;top:58%;transform:scale(.92)} 65%{left:50%;top:58%;transform:scale(1)} 100%{left:75%;top:72%} }
.stage-top { display: flex; justify-content: space-between; gap: 12px; align-items: center; margin-bottom: 14px; font-size: 12px; }
.stage-badge { background: #13392b; color: #fff; padding: 6px 10px; border-radius: 999px; font-weight: 700; }
.stage-step { color: #607267; font-weight: 700; }
.scene { min-height: 360px; }
@media (prefers-reduced-motion: no-preference) {
  .scene { animation: sceneIn .45s ease; }
}
@keyframes sceneIn { from { opacity: 0; transform: translateY(10px) scale(.992); } to { opacity: 1; transform: none; } }

.mock-window { background: #fff; border: 1px solid #dce7e0; border-radius: 18px; overflow: hidden; box-shadow: 0 12px 30px rgba(16,46,36,.06); }
.mock-bar { display: flex; align-items: center; gap: 6px; padding: 10px 12px; background: #f1f5f2; border-bottom: 1px solid #dde7e0; }
.mock-bar span { width: 9px; height: 9px; border-radius: 50%; background: #c3d1c8; }
.mock-url { margin-left: auto; font-size: 11px; color: #607267; background: #fff; padding: 4px 10px; border-radius: 999px; border: 1px solid #dde7e0; }
.mock-body { padding: 18px; min-height: 280px; }
.login-mock { display: grid; place-items: center; background: linear-gradient(180deg,#f7fbf8,#edf5f0); }
.mock-login-card { width: min(320px,100%); background: #fff; border: 1px solid #dde7e0; border-radius: 18px; padding: 22px; }
.mock-mark { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; margin: 0 auto 10px; background: #3d8f6f; color: #fff; font-weight: 900; }
.mock-title { text-align: center; font-weight: 800; margin-bottom: 16px; }
.mock-field { margin-bottom: 12px; }
.mock-field span { display: block; font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #607267; margin-bottom: 5px; }
.typing, .add-url { padding: 10px 12px; border-radius: 10px; background: #f4f8f5; border: 1px solid #dde7e0; font-size: 12px; color: #234034; }
.caret { display: inline-block; width: 1px; height: 1em; background: #234034; margin-left: 2px; vertical-align: -2px; }
@media (prefers-reduced-motion: no-preference) { .caret { animation: blink 1s steps(1) infinite; } }
@keyframes blink { 50% { opacity: 0; } }
.mock-submit { margin-top: 14px; text-align: center; padding: 11px; border-radius: 10px; background: #3d8f6f; color: #fff; font-size: 13px; font-weight: 750; }

.curator-mock { display: grid; grid-template-columns: 140px 1fr; gap: 0; padding: 0; min-height: 300px; }
.mock-sidebar { background: #13392b; color: #dcebe3; padding: 16px 12px; }
.ms-brand { font-weight: 800; color: #fff; margin-bottom: 18px; }
.ms-item { padding: 8px 10px; border-radius: 8px; font-size: 12px; margin-bottom: 4px; }
.ms-item.active { background: rgba(127,208,168,.18); color: #fff; }
.ms-item.muted { opacity: .65; }
.mock-main { padding: 18px; }
.mm-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; font-size: 14px; }
.mm-pill { font-size: 11px; background: #eaf3ee; color: #35604a; padding: 4px 8px; border-radius: 999px; font-weight: 700; }
.add-bar { display: flex; gap: 8px; margin-bottom: 14px; }
.add-url { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.add-btn { padding: 10px 14px; border-radius: 10px; background: #3d8f6f; color: #fff; font-size: 12px; font-weight: 750; }
.video-row { display: grid; grid-template-columns: 36px 1fr auto; gap: 10px; align-items: center; padding: 10px 0; border-bottom: 1px solid #edf2ee; font-size: 12px; }
.thumb { width: 36px; height: 28px; border-radius: 8px; background: #dfe9e2; display: grid; place-items: center; color: #355245; font-size: 10px; }
.tag { font-size: 10px; font-weight: 700; color: #2f6b54; background: #e7f3ec; padding: 4px 8px; border-radius: 999px; }
.modal-mock { max-width: 360px; background: #fbfdfc; border: 1px solid #dde7e0; border-radius: 16px; padding: 18px; }
.modal-title { font-weight: 800; margin-bottom: 14px; }
.chips { display: flex; gap: 8px; flex-wrap: wrap; }
.chip { padding: 7px 10px; border-radius: 999px; font-size: 12px; background: #eef4ef; color: #355245; border: 1px solid #dde7e0; }
.chip.selected { background: #dcefe5; color: #1f5b45; border-color: #9ec5ad; font-weight: 700; }
.success-mock { display: grid; place-items: center; text-align: center; padding: 40px 24px; background: linear-gradient(180deg,#f7fbf8,#fff); }
.success-burst { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; background: #dcefe5; color: #2f7a5d; font-size: 30px; font-weight: 900; margin-bottom: 16px; }
@media (prefers-reduced-motion: no-preference) { .success-burst { animation: pop .5s cubic-bezier(.2,.8,.2,1); } }
@keyframes pop { from { transform: scale(.7); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.success-mock h3 { margin: 0 0 8px; font-size: 24px; letter-spacing: -.03em; }
.success-mock p { color: #607267; max-width: 42ch; margin: 0 0 16px; }
.success-tags { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
.success-tags span { font-size: 11px; font-weight: 700; color: #35604a; background: #ebf5ef; padding: 6px 10px; border-radius: 999px; }

/* Kids */
.kid-theme .mock-bar { background: #eef7f1; }
.kids-home { display: grid; place-items: center; text-align: center; background: linear-gradient(180deg,#f4fbf7,#fff); }
.kids-brand { font-size: 28px; font-weight: 900; margin-bottom: 6px; }
.kids-home p { color: #607267; margin: 0 0 20px; }
.profile-pick { display: flex; gap: 14px; flex-wrap: wrap; justify-content: center; }
.profile-card { width: 140px; padding: 18px 14px; border-radius: 20px; border: 1px solid #dce7e0; background: #fff; cursor: default; font: inherit; }
.profile-card.selected-p { border-color: #7fd0a8; background: #eff8f3; box-shadow: 0 10px 24px rgba(61,143,111,.12); }
.av { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 18px; background: #edf5f0; font-size: 30px; margin: 0 auto 10px; }
.profile-card strong { display: block; font-size: 14px; }
.profile-card small { color: #607267; font-size: 12px; }
.kids-feed { background: linear-gradient(180deg,#fbfefd,#f3f9f5); }
.feed-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; font-size: 14px; }
.feed-pill { font-size: 11px; font-weight: 700; color: #35604a; background: #e6f3ec; padding: 4px 8px; border-radius: 999px; }
.feed-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.feed-card { background: #fff; border: 1px solid #dde7e0; border-radius: 16px; padding: 10px; }
.feed-card.highlight { border-color: #7fd0a8; box-shadow: 0 10px 24px rgba(61,143,111,.1); }
.feed-thumb { height: 92px; border-radius: 12px; background: linear-gradient(140deg,#dcefe5,#eff7f2); display: grid; place-items: center; font-size: 28px; position: relative; margin-bottom: 10px; }
.feed-thumb.alt { background: linear-gradient(140deg,#dfeaf6,#f1f6fb); }
.feed-thumb.alt2 { background: linear-gradient(140deg,#f5ead7,#fbf5eb); }
.play { position: absolute; right: 8px; bottom: 8px; width: 24px; height: 24px; border-radius: 50%; background: rgba(19,57,43,.85); color: #fff; font-size: 10px; display: grid; place-items: center; }
.feed-title { font-size: 12px; font-weight: 750; line-height: 1.35; margin-bottom: 4px; }
.feed-meta { font-size: 11px; color: #607267; }
.kids-player { background: linear-gradient(180deg,#f7fbf8,#fff); }
.player-frame { background: #102e24; color: #fff; border-radius: 18px; overflow: hidden; }
.player-scene { height: 190px; display: grid; place-items: center; font-size: 24px; font-weight: 800; background: radial-gradient(400px 160px at 50% 20%, #285d48, transparent), #143c2f; }
.player-controls { display: flex; align-items: center; gap: 10px; padding: 12px 14px; font-size: 12px; }
.pc { opacity: .9; }
.play-big { width: 30px; height: 30px; border-radius: 50%; background: #7fd0a8; color: #102e24; display: grid; place-items: center; font-size: 11px; }
.bar { flex: 1; height: 6px; background: rgba(255,255,255,.18); border-radius: 999px; overflow: hidden; }
.bar-fill { width: 28%; height: 100%; background: #7fd0a8; }
@media (prefers-reduced-motion: no-preference) { .bar-fill { animation: progress 3.2s linear infinite alternate; } }
@keyframes progress { from { width: 20%; } to { width: 55%; } }
.time { color: #bfd3c8; font-variant-numeric: tabular-nums; }
.player-note { margin-top: 12px; font-size: 12px; color: #607267; text-align: center; }

.scene-caption { margin: 14px 2px 0; font-size: 13px; color: #4f6258; }

/* CTA + footer */
.cta { background: linear-gradient(140deg, #0d2b22, #164334); color: #fff; text-align: center; padding: 84px 0; }
.cta h2 { font-size: clamp(2.2rem, 4.5vw, 3.6rem); margin: 0 0 12px; letter-spacing: -.04em; }
.cta p { color: #bdd1c4; margin: 0 0 26px; }
.cta-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
.site-footer { background: #1c3229; color: #c7d6cc; padding: 48px 0 24px; }
.footer-inner { display: flex; justify-content: space-between; gap: 40px; flex-wrap: wrap; }
.footer-brand { display: flex; align-items: center; gap: 10px; color: #fff; }
.brand-mark { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: #7fd0a8; color: #102e24; font-weight: 900; }
.brand-name { font-size: 19px; font-weight: 800; }
.footer-inner p { max-width: 40ch; font-size: 13px; }
.footer-inner nav { display: flex; flex-direction: column; gap: 10px; }
.footer-inner nav a { color: #c7d6cc; font-size: 13px; text-decoration: none; }
.footer-bottom { margin-top: 34px; padding-top: 18px; border-top: 1px solid rgb(255 255 255 / .1); font-size: 12px; }

@media (max-width: 940px) {
  .hero-inner, .sim-grid { grid-template-columns: 1fr; }
  .scene { min-height: 0; }
}
@media (max-width: 720px) {
  .feed-grid { grid-template-columns: 1fr; }
  .curator-mock { grid-template-columns: 1fr; }
  .mock-sidebar { display: none; }
  .hero-inner { padding: 64px 0 72px; gap: 40px; }
}
@media (prefers-reduced-motion: reduce) {
  .progress-fill, .scene, .login-card, .point, .btn-shimmer, .status-dot, .pulse, .success-burst, .caret, .bar-fill, .ambient-a, .ambient-b { animation: none !important; transition: none !important; }
}
</style>

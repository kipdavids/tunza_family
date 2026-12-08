<template>
  <div class="pricing-page">
    <!-- UNIFIED STICKY HEADER -->
    <header class="site-header-wrapper">
      <div class="navbar-main">
        <div class="header-container">
          <!-- Brand Logo -->
          <router-link to="/" class="brand" @click="mobileMenuOpen = false">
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
            <router-link to="/safe" @click="mobileMenuOpen = false">Safety Check</router-link>
            <router-link to="/pricing" class="active" @click="scrollToTop">Pricing</router-link>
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

    <main class="main-content">
      <!-- HERO HEADER WITH PAINTERLY SCENERY BACKDROP -->
      <section class="pricing-hero-section">
        <!-- Painterly Scenery Backdrop Layer -->
        <div class="hero-scenery-backdrop"></div>
        <!-- Ambient Radial & Vignette Overlay -->
        <div class="hero-scenery-overlay"></div>

        <div class="pricing-hero-content">
          <!-- Pill Badge -->
          <div class="hero-pill-badge">
            <span class="hero-pill-icon">🛡️</span>
            <span>TRANSPARENT &amp; SIMPLE PRICING</span>
          </div>

          <!-- Headline -->
          <h1 class="pricing-headline">
            Protection &amp; focus for every<br />
            <em class="hero-headline-em">household and classroom.</em>
          </h1>

          <!-- Lead Paragraph -->
          <p class="pricing-sub">
            Start with 7 days completely free. No commitment. M-Pesa automatic and manual billing supported.
          </p>

          <!-- Billing Cycle Switcher Tabs -->
          <div class="pricing-tabs-wrapper">
            <button
              type="button"
              :class="['price-tab-btn', { active: billingCycle === 'monthly' }]"
              @click="billingCycle = 'monthly'"
            >
              Monthly Billing
            </button>
            <button
              type="button"
              :class="['price-tab-btn', { active: billingCycle === 'annual' }]"
              @click="billingCycle = 'annual'"
            >
              <span>Annual Billing</span>
            </button>
          </div>
        </div>
      </section>

      <!-- 3 PRICING TIERS GRID -->
      <section class="pricing-cards-section">
        <div class="section-container">
          <div class="pricing-cards-grid">
            <!-- TIER 1: Free Starter -->
            <article class="price-card">
              <small class="price-tier">EXPLORER</small>
              <h3 class="price-name">Free Starter</h3>
              <p class="price-desc">For one child or student trying the essentials.</p>
              <div class="price-amount-box">
                <strong class="price-val">KES 0</strong>
                <span class="price-period">/ forever</span>
              </div>
              <ul class="price-list">
                <li><span class="check">✓</span> <span>1 profile (Child or Student)</span></li>
                <li><span class="check">✓</span> <span>Up to 5 approved channels</span></li>
                <li><span class="check">✓</span> <span>25 saved video library limit</span></li>
                <li><span class="check">✓</span> <span>24-hour Tunza share links</span></li>
                <li><span class="check">✓</span> <span>Distraction-free clean player</span></li>
              </ul>
              <router-link to="/auth?mode=register&plan=free" class="btn btn-price-outline">
                Get Started Free
              </router-link>
            </article>

            <!-- TIER 2: Family & Student (KES 350/mo or KES 4,200/yr - No discount, No trial) -->
            <article class="price-card">
              <small class="price-tier">GROWING HOME</small>
              <h3 class="price-name">Family &amp; Student</h3>
              <p class="price-desc">For growing homes and CBC study revision.</p>
              <div class="price-amount-box">
                <strong class="price-val">
                  {{ billingCycle === 'annual' ? 'KES 4,200' : 'KES 350' }}
                </strong>
                <span class="price-period">
                  {{ billingCycle === 'annual' ? '/ year (KES 350/mo)' : '/ month' }}
                </span>
              </div>
              <ul class="price-list">
                <li><span class="check">✓</span> <span><strong>3 child / student profiles</strong></span></li>
                <li><span class="check">✓</span> <span><strong>Up to 10 approved channels</strong></span></li>
                <li><span class="check">✓</span> <span><strong>50 saved videos in library</strong></span></li>
                <li><span class="check">✓</span> <span><strong>72-hour Tunza share links</strong></span></li>
                <li><span class="check">✓</span> <span>CBC subject playlists &amp; PIN lock</span></li>
                <li><span class="check">✓</span> <span>Lipa Na M-Pesa automated &amp; manual billing</span></li>
              </ul>
              <router-link
                :to="`/auth?mode=register&plan=${billingCycle === 'annual' ? 'student_family_annual' : 'student_family'}`"
                class="btn btn-price-secondary"
              >
                Choose Plan
              </router-link>
            </article>

            <!-- TIER 3: Tunza Unlimited -->
            <article class="price-card popular">
              <span class="popular-ribbon">7-DAY FREE TRIAL</span>
              <small class="price-tier">COMPLETE UNLIMITED</small>
              <h3 class="price-name">Tunza Unlimited</h3>
              <p class="price-desc">Every child, student, teacher, and screen in your home.</p>
              <div class="price-amount-box">
                <div class="price-val-row">
                  <strong class="price-val">
                    {{ billingCycle === 'annual' ? 'KES 6,000' : 'KES 600' }}
                  </strong>
                  <span v-if="billingCycle === 'annual'" class="price-save-pill highlight-pill">
                    Save KES 1,200 (17% OFF)
                  </span>
                </div>
                <span class="price-period">
                  {{ billingCycle === 'annual' ? '/ year (KES 500/mo)' : '/ month after trial' }}
                </span>
              </div>
              <ul class="price-list">
                <li v-if="billingCycle === 'annual'" class="save-highlight-li">
                  <span class="check-gift">🎁</span>
                  <span><strong>Save KES 1,200 / year</strong> (12 mos for the price of 10)</span>
                </li>
                <li><span class="check">✓</span> <span><strong>Unlimited child &amp; student profiles</strong></span></li>
                <li><span class="check">✓</span> <span><strong>Unlimited channels &amp; video library</strong></span></li>
                <li><span class="check">✓</span> <span><strong>Permanent Tunza share links</strong></span></li>
                <li><span class="check">✓</span> <span><strong>Curator dashboard with fast sidebar</strong></span></li>
                <li><span class="check">✓</span> <span><strong>Multi-guardian (Nannies, Tutors &amp; Teachers)</strong></span></li>
                <li><span class="check">✓</span> <span>Priority WhatsApp support &amp; Smart TV access</span></li>
              </ul>
              <router-link
                :to="`/auth?mode=register&plan=${billingCycle === 'annual' ? 'annual_limited' : 'monthly'}&trial=true`"
                class="btn btn-price-primary"
              >
                Start 7-Day Free Trial →
              </router-link>
            </article>
          </div>

          <!-- M-Pesa Trust Banner -->
          <div class="mpesa-trust-box">
            <div class="mpesa-icon-badge">📱</div>
            <div class="mpesa-text">
              <strong>Safaricom Lipa Na M-Pesa &amp; Card Billing</strong>
              <p>Instant STK push on your phone in Kenyan Shillings (KES). Tax receipts with official M-Pesa transaction codes generated instantly in your parent dashboard.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- FREQUENTLY ASKED QUESTIONS -->
      <section class="section faq-section">
        <div class="faq-container">
          <div class="heading center">
            <label class="section-label">PRICING FAQS</label>
            <h2 class="section-title">Commonly Asked Questions</h2>
          </div>

          <div class="faq-accordion">
            <div
              v-for="(faq, idx) in pricingFaqs"
              :key="idx"
              class="faq-item"
              :class="{ open: openFaqIndex === idx }"
              @click="toggleFaq(idx)"
            >
              <div class="faq-question">
                <span>{{ faq.q }}</span>
                <i class="ti ti-chevron-down faq-chevron"></i>
              </div>
              <div v-if="openFaqIndex === idx" class="faq-answer">
                <p>{{ faq.a }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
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
          <router-link to="/pricing" @click="scrollToTop">Pricing Plans</router-link>
          <router-link to="/share">Tunza Link Generator</router-link>
        </div>

        <div class="footer-links-group">
          <strong>Security &amp; Policy</strong>
          <router-link to="/safe">Channel Safety Check</router-link>
          <router-link to="/#faq">Parent FAQs</router-link>
          <router-link to="/auth?mode=login">Account Login</router-link>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const mobileMenuOpen = ref(false);
const billingCycle = ref('annual');
const openFaqIndex = ref(0);

const scrollToTop = () => {
  mobileMenuOpen.value = false;
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
};

const toggleFaq = (idx) => {
  openFaqIndex.value = openFaqIndex.value === idx ? -1 : idx;
};

const pricingFaqs = [
  {
    q: 'How does the 7-day free trial work?',
    a: 'You get complete, unconditional access to Tunza Unlimited for 7 days. You will not be charged during the trial period. If you decide to continue, you can pay smoothly via automated or manual M-Pesa STK push.'
  },
  {
    q: 'How do I pay with M-Pesa?',
    a: 'We support instant Lipa Na M-Pesa prompts sent straight to your phone. Simply enter your Safaricom phone number and confirm the payment with your M-Pesa PIN on your phone. Official receipts are saved in your dashboard.'
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes, absolutely. You can pause, cancel, or downgrade to the Free Explorer tier with 1-click at any time in your parent settings with zero penalties.'
  },
  {
    q: 'Can I use Tunza on multiple tablets and laptops?',
    a: 'Yes! Tunza is fully responsive and web-based. It runs smoothly on iPads, Android tablets, phones, laptops, and Smart TV browsers.'
  }
];
</script>

<style scoped>
.pricing-page {
  background-color: var(--paper, #f6f3eb);
  color: var(--ink, #12233a);
  min-height: 100vh;
}

/* UNIFIED STICKY HEADER */
.site-header-wrapper {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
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

/* HERO WITH IMAGE SCENERY BACKDROP */
.pricing-hero-section {
  position: relative;
  min-height: 52vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 64px 20px 80px;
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
  background: radial-gradient(circle at 50% 40%, rgba(14, 18, 36, 0.18) 0%, rgba(8, 12, 24, 0.48) 85%),
              linear-gradient(180deg, rgba(14, 18, 36, 0.28) 0%, rgba(6, 9, 18, 0.58) 100%);
  z-index: 2;
}

.pricing-hero-content {
  position: relative;
  z-index: 10;
  max-width: 880px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hero-pill-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(20, 24, 40, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(12px);
  padding: 6px 16px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #ffffff;
  margin-bottom: 20px;
}
.hero-pill-icon {
  font-size: 12px;
}

.pricing-headline {
  font-size: clamp(32px, 5vw, 56px);
  line-height: 1.1;
  letter-spacing: -0.03em;
  font-weight: 900;
  margin: 0 0 16px;
  color: #ffffff;
  text-shadow: 0 4px 24px rgba(0, 0, 0, 0.6);
}
.hero-headline-em {
  font-style: italic;
  font-family: serif, 'Georgia', inherit;
  background: linear-gradient(135deg, #ffffff 0%, #a8e6cf 50%, #f4a261 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.pricing-sub {
  font-size: clamp(15px, 2vw, 18px);
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.9);
  max-width: 640px;
  margin: 0 auto 28px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}

/* Tabs */
.pricing-tabs-wrapper {
  display: inline-flex;
  background: rgba(20, 24, 40, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(12px);
  border-radius: 999px;
  padding: 4px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}
.price-tab-btn {
  padding: 8px 20px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}
.price-tab-btn.active {
  background: var(--teal, #1d8f76);
  color: #fff;
  box-shadow: 0 4px 14px var(--accent-soft, rgba(29, 143, 118, 0.3));
}
.price-save-pill {
  font-size: 10px;
  background: #f43f5e;
  color: #fff;
  padding: 2px 8px;
  border-radius: 999px;
  font-weight: 800;
}

/* SECTION CONTAINER */
.section-container {
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 20px;
}

/* PRICING CARDS SECTION */
.pricing-cards-section {
  padding: 40px 0 60px;
}
.pricing-cards-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  align-items: stretch;
}

.price-card {
  background: var(--card, #ffffff);
  border: 1px solid var(--line, #e2e8f0);
  border-radius: 24px;
  padding: 36px 28px;
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.04);
  transition: transform 0.25s ease;
}
.price-card:hover {
  transform: translateY(-4px);
}
.price-card.popular {
  border-color: var(--teal, #1d8f76);
  border-width: 2px;
  box-shadow: 0 16px 48px var(--accent-soft, rgba(29, 143, 118, 0.2));
}
.popular-ribbon {
  position: absolute;
  top: -12px;
  right: 24px;
  background: #f43f5e;
  color: #fff;
  font-size: 9.5px;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 999px;
  letter-spacing: 0.06em;
}
.price-tier {
  font-size: 10px;
  font-weight: 800;
  color: var(--teal, #1d8f76);
  letter-spacing: 0.1em;
}
.price-name {
  font-size: 20px;
  font-weight: 900;
  color: var(--ink, #12233a);
  margin: 4px 0 8px;
}
.price-desc {
  font-size: 13px;
  color: var(--ink-soft, #64748b);
  min-height: 38px;
  margin-bottom: 16px;
}
.price-amount-box {
  margin-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.price-val-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.highlight-pill {
  background: #f43f5e;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
  box-shadow: 0 2px 8px rgba(244, 63, 94, 0.35);
}
.price-val {
  font-size: 32px;
  font-weight: 900;
  color: var(--ink, #12233a);
}
.price-period {
  font-size: 12px;
  color: var(--ink-soft, #64748b);
}
.save-highlight-li {
  background: rgba(244, 63, 94, 0.08);
  border: 1px dashed rgba(244, 63, 94, 0.35);
  padding: 8px 12px;
  border-radius: 10px;
  color: #e11d48;
}
.check-gift {
  font-size: 14px;
}
.price-list {
  list-style: none;
  padding: 0;
  margin: 0 0 32px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 13px;
  color: var(--ink, #12233a);
  flex: 1;
}
.price-list li {
  display: flex;
  align-items: center;
  gap: 8px;
}
.price-list .check {
  color: var(--teal, #1d8f76);
  font-weight: 900;
}

.btn-price-primary {
  width: 100%;
  padding: 13px;
  border-radius: 12px;
  background: var(--teal, #1d8f76);
  color: #fff;
  font-weight: 800;
  font-size: 13px;
  text-align: center;
  text-decoration: none;
  border: 0;
  cursor: pointer;
  box-shadow: 0 4px 14px var(--accent-soft, rgba(29, 143, 118, 0.3));
  transition: opacity 0.2s ease;
}
.btn-price-primary:hover {
  opacity: 0.92;
}

.btn-price-secondary {
  width: 100%;
  padding: 13px;
  border-radius: 12px;
  background: var(--accent-soft, rgba(29, 143, 118, 0.12));
  color: var(--teal, #1d8f76);
  font-weight: 800;
  font-size: 13px;
  text-align: center;
  text-decoration: none;
  border: 1px solid var(--teal, #1d8f76);
  cursor: pointer;
  transition: background 0.2s ease;
}
.btn-price-secondary:hover {
  background: var(--accent-soft, rgba(29, 143, 118, 0.2));
}

.btn-price-outline {
  width: 100%;
  padding: 13px;
  border-radius: 12px;
  background: transparent;
  color: var(--ink, #12233a);
  border: 1px solid var(--line, #e2e8f0);
  font-weight: 800;
  font-size: 13px;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition: border-color 0.2s ease;
}
.btn-price-outline:hover {
  border-color: var(--teal, #1d8f76);
  color: var(--teal, #1d8f76);
}

/* MPESA TRUST BANNER */
.mpesa-trust-box {
  margin-top: 40px;
  background: var(--card, #ffffff);
  border: 1px solid var(--line, #e2e8f0);
  border-radius: 20px;
  padding: 24px 28px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02);
}
.mpesa-icon-badge {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
  display: grid;
  place-items: center;
  font-size: 26px;
  flex-shrink: 0;
}
.mpesa-text strong {
  display: block;
  font-size: 15px;
  font-weight: 800;
  color: var(--ink, #12233a);
  margin-bottom: 4px;
}
.mpesa-text p {
  font-size: 13px;
  color: var(--ink-soft, #64748b);
  margin: 0;
  line-height: 1.5;
}

/* FAQ SECTION */
.faq-section {
  padding: 60px 0 80px;
}
.faq-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 0 20px;
}
.heading.center {
  text-align: center;
  margin-bottom: 36px;
}
.section-label {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: var(--teal, #1d8f76);
  text-transform: uppercase;
  display: block;
  margin-bottom: 8px;
}
.section-title {
  font-size: 28px;
  font-weight: 900;
  color: var(--ink, #12233a);
  margin: 0;
}

.faq-accordion {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.faq-item {
  background: var(--card, #ffffff);
  border: 1px solid var(--line, #e2e8f0);
  border-radius: 16px;
  padding: 18px 24px;
  cursor: pointer;
  transition: all 0.2s;
}
.faq-question {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 15px;
  font-weight: 800;
  color: var(--ink, #12233a);
}
.faq-chevron {
  transition: transform 0.2s;
  color: var(--ink-soft, #64748b);
}
.faq-item.open .faq-chevron {
  transform: rotate(180deg);
  color: var(--teal, #1d8f76);
}
.faq-answer {
  margin-top: 12px;
  font-size: 13.5px;
  color: var(--ink-soft, #64748b);
  line-height: 1.6;
}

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
.footer-links-group a:hover {
  color: var(--teal, #1d8f76);
}

/* RESPONSIVE */
@media (max-width: 900px) {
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
  .pricing-cards-grid {
    grid-template-columns: 1fr;
    max-width: 480px;
    margin: 0 auto;
  }
  .footer-container {
    grid-template-columns: 1fr;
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

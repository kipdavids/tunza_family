<template>
  <div class="page">
    <SiteHeader />

    <main id="main-content">
      <!-- HERO -->
      <section class="hero">
        <div class="hero-inner">
          <div class="hero-copy">
            <span class="pill pill-dark"><i></i> For parents who want YouTube without the open feed</span>
            <h1>YouTube, limited<br>to what you <em>approve.</em></h1>
            <p class="hero-lead">
              Choose the channels for each child. Tunza turns them into the whole feed —
              without the standard home, Shorts, comments, or open-ended search.
            </p>
            <div class="hero-actions">
              <router-link to="/auth?mode=register&trial=true" class="btn btn-primary">Start 7-day free trial →</router-link>
              <router-link to="/simulation" class="btn btn-ghost">See it in action</router-link>
            </div>
            <p class="hero-note">✓ M-Pesa supported &nbsp;·&nbsp; ✓ Cancel anytime &nbsp;·&nbsp; ✓ No commitment</p>
          </div>

          <div class="hero-visual">
            <div class="app-card">
              <div class="app-bar">
                <span class="dots">● ● ●</span>
                <span>Tunza Child View</span>
                <span class="app-badge">Shorts feed off</span>
              </div>
              <div class="app-body">
                <div class="app-heading">
                  <div>
                    <span class="mini-label">CHILD APP</span>
                    <h2>Your approved list,<br>on their app</h2>
                  </div>
                  <small>4 channels</small>
                </div>
                <div class="channel-grid">
                  <article class="channel-card card-green">
                    <div class="channel-art"><span>1</span><span>2</span><span>3</span></div>
                    <b>Number fun</b><small>Approved channel</small>
                  </article>
                  <article class="channel-card card-night">
                    <div class="channel-art">☾ ✦</div>
                    <b>Story corner</b><small>Approved channel</small>
                  </article>
                  <article class="channel-card card-gold">
                    <div class="channel-art">⚗</div>
                    <b>Science lab</b><small>Approved channel</small>
                  </article>
                  <article class="channel-card card-clay">
                    <div class="channel-art">✿</div>
                    <b>Art & making</b><small>Approved channel</small>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- PROBLEM -->
      <section id="problem" class="section section-cream">
        <div class="container split">
          <div class="section-copy">
            <span class="pill"><i></i> The problem</span>
            <h2>Keep the YouTube library.<br>Set the list yourself.</h2>
            <p>Keep music, stories, lessons, and niche interests — while deciding exactly which channels and videos enter your child's feed.</p>
            <div class="mini-rows">
              <div><b>Parent dashboard</b><span>Create profiles and approve channels.</span></div>
              <div><b>Child app</b><span>A calm feed made only from your list.</span></div>
            </div>
          </div>
          <div class="versus-card">
            <div class="versus-col">
              <h3>Default YouTube<br>keeps deciding.</h3>
              <ul class="bad-list">
                <li>New channels arrive through recommendations</li>
                <li>Shorts create a separate endless feed</li>
                <li>Every block happens after something appears</li>
                <li>Attention trains on what comes next</li>
              </ul>
            </div>
            <div class="versus-col good">
              <h3>Tunza starts with<br>your choices.</h3>
              <ul class="good-list">
                <li>Approved channels and videos only</li>
                <li>Home, Shorts, comments and search stay out</li>
                <li>Every child gets a separate list</li>
                <li>Changes sync from dashboard to app</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- WHY -->
      <section id="why" class="section section-sage">
        <div class="container">
          <div class="center-head">
            <span class="pill"><i></i> Why Tunza</span>
            <h2>What you control</h2>
          </div>
          <div class="cards-3">
            <article class="feature-card">
              <span class="num-badge">01</span>
              <h3>Set the list before screen time</h3>
              <p>You choose the channels before the session starts, instead of checking what autoplay found after it ends.</p>
            </article>
            <article class="feature-card">
              <span class="num-badge">02</span>
              <h3>Keep the channels they already love</h3>
              <p>Ubongo Kids, SciShow, drawing, music — the specific channels your family already asks for.</p>
            </article>
            <article class="feature-card">
              <span class="num-badge">03</span>
              <h3>Separate lists for each child</h3>
              <p>Every profile has its own channels and playlists, so younger siblings don't inherit an older child's feed.</p>
            </article>
          </div>
        </div>
      </section>

      <!-- HOW -->
      <section id="how" class="section section-cream">
        <div class="container split">
          <div class="section-copy">
            <span class="pill"><i></i> How it works</span>
            <h2>Choose channels in the dashboard.<br>Your child watches in Tunza.</h2>
            <p>Parents use the web dashboard. Children watch in the app. One account connects the two.</p>
            <a href="#pricing" @click.prevent="go('pricing')" class="text-link">See plans and pricing →</a>
          </div>
          <ol class="steps">
            <li><span class="step-dot">1</span><div><h3>Make a profile for your child</h3><p>Set up a separate space so each child's approved channels stay independent.</p></div></li>
            <li><span class="step-dot">2</span><div><h3>Choose the good stuff</h3><p>Approve public channels, or add individual video links to a playlist for one child.</p></div></li>
            <li><span class="step-dot">3</span><div><h3>Hand over a calmer feed</h3><p>Your child opens Tunza and browses only what you allowed. Nothing recommends beyond it.</p></div></li>
          </ol>
        </div>
      </section>

      <!-- COMPARE -->
      <section id="compare" class="section section-sage">
        <div class="container">
          <div class="center-head">
            <span class="pill"><i></i> Compare</span>
            <h2>Tunza keeps your child<br>inside the list you made.</h2>
            <p>YouTube Kids can recommend within an approved set. In Tunza, the feed is built only from channels and videos you assigned.</p>
          </div>
          <div class="compare-table" role="table" aria-label="Tunza compared with the open YouTube feed">
            <div class="compare-row compare-head" role="row">
              <span role="columnheader">What matters</span>
              <span role="columnheader">Open feed</span>
              <span role="columnheader">Tunza</span>
            </div>
            <div class="compare-row" role="row">
              <b role="rowheader">What can appear?</b><span>Whatever the platform suggests</span><strong>Channels you approved</strong>
            </div>
            <div class="compare-row" role="row">
              <b role="rowheader">Who chooses next?</b><span>The recommendation system</span><strong>Your list, every time</strong>
            </div>
            <div class="compare-row" role="row">
              <b role="rowheader">Shorts and comments</b><span>Part of the experience</span><strong>Left out entirely</strong>
            </div>
            <div class="compare-row" role="row">
              <b role="rowheader">More than one child</b><span>One shared account</span><strong>A separate list per profile</strong>
            </div>
          </div>
        </div>
      </section>

      <!-- PRICING -->
      <section id="pricing" class="section section-cream">
        <div class="container">
          <div class="center-head">
            <span class="pill"><i></i> Pricing</span>
            <h2>Start free. Pay when you need<br>more profiles or channels.</h2>
            <p>One child and five approved channels are free. Upgrade for more children, more channels, and playlists of individual videos.</p>
          </div>
          <div class="price-grid">
            <article class="price-card">
              <h3>Free</h3><div class="price">KES 0<small>/ forever</small></div>
              <p>One child, trying the essentials.</p>
              <ul><li>1 child profile</li><li>5 approved channels</li><li>No Shorts or comments</li></ul>
              <router-link to="/auth?mode=register" class="btn btn-outline">Get started free</router-link>
            </article>
            <article class="price-card featured">
              <span class="ribbon">Most popular</span>
              <h3>Household</h3><div class="price">KES 600<small>/ month</small></div>
              <p>Every device, every child in your home.</p>
              <ul><li>Unlimited child profiles</li><li>Unlimited channels &amp; videos</li><li>M-Pesa convenient billing</li></ul>
              <router-link to="/auth?mode=register&trial=true" class="btn btn-primary">Start 7-day free trial</router-link>
            </article>
            <article class="price-card">
              <h3>Annual</h3><div class="price">KES 6,000<small>/ year</small></div>
              <p>Twelve months for the price of ten.</p>
              <ul><li>Everything in Household</li><li>Founding family badge</li><li>Early access to new features</li></ul>
              <router-link to="/auth?mode=register&trial=true" class="btn btn-outline">Start free trial</router-link>
            </article>
          </div>
        </div>
      </section>

      <!-- FAQ -->
      <section id="faq" class="section section-cream">
        <div class="container faq-layout">
          <div class="section-copy">
            <span class="pill"><i></i> FAQ</span>
            <h2>Questions<br>parents ask</h2>
            <p>Clear answers about whitelists, Shorts, and keeping the boundary simple.</p>
          </div>
          <div class="faq-list">
            <details v-for="(item, i) in faqs" :key="i" name="tunza-faq" class="faq-item">
              <summary>{{ item.q }}<span class="plus" aria-hidden="true">+</span></summary>
              <p>{{ item.a }}</p>
            </details>
          </div>
        </div>
      </section>

      <!-- CTA -->
      <section class="cta">
        <div class="container">
          <span class="pill pill-dark"><i></i> Your library. Your boundary.</span>
          <h2>Build their approved feed.</h2>
          <p>Start free with one child and five approved channels. Upgrade when you need more.</p>
          <router-link to="/auth?mode=register&trial=true" class="btn btn-light">Choose your first 5 channels free →</router-link>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <div>
          <div class="brand"><span class="brand-mark">T</span><span class="brand-name">Tunza</span></div>
          <p>A calm, parent-controlled video boundary for families and classrooms.</p>
        </div>
        <nav aria-label="Footer">
          <a href="#how" @click.prevent="go('how')">How it works</a>
          <a href="#compare" @click.prevent="go('compare')">Compare</a>
          <router-link to="/simulation">Demo</router-link>
          <router-link to="/safe">Safety check</router-link>
          <router-link to="/auth?mode=login">Sign in</router-link>
        </nav>
      </div>
      <div class="container footer-bottom">© {{ new Date().getFullYear() }} Tunza. Built with care for children and parents.</div>
    </footer>
  </div>
</template>

<script setup>
import SiteHeader from '../components/SiteHeader.vue';

const go = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
};

const faqs = [
  { q: 'How is Tunza different from YouTube Kids?', a: 'YouTube Kids can still recommend videos inside an approved set. Tunza builds the feed only from channels and videos you approved. No suggestions, no Shorts, no comments.' },
  { q: 'Can I approve just one video?', a: 'Yes. Add individual video links to a playlist for one child, without opening up the rest of their channels.' },
  { q: 'How does M-Pesa billing work?', a: 'Choose a paid plan and enter your Safaricom number to receive an M-Pesa prompt in Kenyan Shillings. You can cancel any time.' },
  { q: 'Can students use Tunza for revision?', a: 'Yes. Create a profile with subject-specific channels so learners can study without entertainment clickbait pulling them away.' },
  { q: 'Does it work on tablets and Smart TVs?', a: 'Tunza is web-based and works in modern browsers on phones, tablets, laptops, and Smart TVs.' },
];
</script>

<style scoped>
.page { min-height: 100vh; background: var(--kivvie-cream); color: var(--kivvie-ink); }
.container { width: min(1160px, calc(100% - 48px)); margin: 0 auto; }

/* SHARED */
.section { padding: 96px 0; }
.section-cream { background: var(--kivvie-cream); }
.section-sage { background: var(--kivvie-sage); }
.split { display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: center; }
@media (max-width: 860px) { .split, .cards-3, .price-grid { grid-template-columns: 1fr; } .section { padding: 64px 0; } .nav-links { display: none; } .menu-button { display: block; } }
.pill { display: inline-flex; align-items: center; gap: 8px; padding: 6px 13px; border-radius: 999px; background: #dfe9dc; color: #35604a; font-size: 10px; font-weight: 800; letter-spacing: .13em; text-transform: uppercase; }
.pill i { width: 7px; height: 7px; border-radius: 50%; background: #3f9c6e; }
.pill-dark { background: rgb(255 255 255 / .1); color: #bfe6cf; }
h1, h2, h3 { font-family: 'Manrope', system-ui, sans-serif; letter-spacing: -.035em; }
.section h2 { font-size: clamp(2rem, 4vw, 3.25rem); line-height: 1.06; margin: 18px 0 16px; font-weight: 800; }
.section-copy p, .center-head p { color: var(--kivvie-muted); font-size: 16px; line-height: 1.6; max-width: 52ch; }
.center-head { text-align: center; margin-bottom: 44px; }
.center-head h2 { font-size: clamp(2rem, 4.4vw, 3.4rem); }
.center-head p { margin: 0 auto; }
.text-link { color: var(--kivvie-green); font-weight: 700; text-underline-offset: 4px; }

.btn { display: inline-flex; align-items: center; justify-content: center; padding: 13px 22px; border-radius: 11px; font-size: 14px; font-weight: 750; text-decoration: none; border: 1px solid transparent; }
.btn-primary { background: var(--kivvie-green); color: #fff; }
.btn-ghost { border-color: #4d6a5b; color: #fff; }
.btn-outline { border-color: var(--kivvie-line); color: var(--kivvie-ink); }
.btn-light { background: #fff; color: var(--kivvie-forest); }
.btn:hover { filter: brightness(1.05); }

/* HERO */
.hero { background: radial-gradient(1000px 500px at 70% 20%, #1c4b38, transparent), linear-gradient(140deg, #0d2b22, #123a2c); color: #fff; }
.hero-inner { width: min(1160px, calc(100% - 48px)); margin: 0 auto; padding: 82px 0 88px; display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: center; }
@media (max-width: 940px) { .hero-inner { grid-template-columns: 1fr; } }
.hero h1 { font-size: clamp(3rem, 6.4vw, 5.4rem); line-height: .98; margin: 22px 0 20px; font-weight: 800; }
.hero h1 em { font-style: normal; color: #9dd9b4; }
.hero-lead { color: #c3d4c9; font-size: 17px; line-height: 1.6; max-width: 46ch; }
.hero-actions { display: flex; gap: 12px; flex-wrap: wrap; margin: 30px 0 18px; }
.hero-note { color: #9bb4a5; font-size: 12px; }
.hero-visual { min-width: 0; }
.app-card { border: 1px solid rgb(255 255 255 / .12); border-radius: 20px; background: #14342a; overflow: hidden; box-shadow: 0 30px 70px rgb(0 0 0 / .3); }
.app-bar { display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: rgb(255 255 255 / .04); font-size: 12px; color: #b6cbbf; }
.app-bar .dots { color: #6f9c83; }
.app-badge { margin-left: auto; background: #1f4b3b; color: #bfe6cf; padding: 4px 10px; border-radius: 999px; font-size: 10px; }
.app-body { padding: 22px; }
.app-heading { display: flex; justify-content: space-between; align-items: start; gap: 10px; margin-bottom: 18px; }
.mini-label { font-size: 9px; letter-spacing: .16em; color: #8fbfa5; font-weight: 800; }
.app-heading h2 { font-size: 20px; line-height: 1.2; margin: 6px 0 0; }
.app-heading small { color: #9bb4a5; font-size: 11px; }
.channel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.channel-card { border: 1px solid rgb(255 255 255 / .08); border-radius: 14px; padding: 10px; background: rgb(255 255 255 / .03); }
.channel-art { height: 96px; border-radius: 10px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 34px; font-weight: 800; margin-bottom: 10px; }
.card-green .channel-art { background: linear-gradient(135deg,#57b98d,#8fd9a9); color: #14402f; }
.card-night .channel-art { background: linear-gradient(135deg,#2f5a49,#173a2e); color: #f5df9b; }
.card-gold .channel-art { background: linear-gradient(135deg,#d6a13c,#e8c778); color: #4a3210; }
.card-clay .channel-art { background: linear-gradient(135deg,#c46f4e,#e39b76); color: #fff4ea; }
.channel-card b, .channel-card small { display: block; }
.channel-card b { font-size: 12px; }
.channel-card small { color: #9bb4a5; font-size: 10px; margin-top: 2px; }

/* PROBLEM */
.mini-rows { margin-top: 26px; border-top: 1px solid var(--kivvie-line); }
.mini-rows div { padding: 14px 0; border-bottom: 1px solid var(--kivvie-line); }
.mini-rows b, .mini-rows span { display: block; }
.mini-rows b { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; }
.mini-rows span { color: var(--kivvie-muted); font-size: 13px; margin-top: 3px; }
.versus-card { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--kivvie-line); border-radius: 20px; overflow: hidden; background: #fff; box-shadow: 0 18px 50px rgb(28 59 44 / .06); }
.versus-col { padding: 24px; }
.versus-col:first-child { background: #e8ece4; }
.versus-col h3 { font-size: 18px; line-height: 1.25; margin: 0 0 18px; }
.versus-col ul { list-style: none; margin: 0; padding: 0; }
.versus-col li { padding: 12px 0; border-top: 1px solid var(--kivvie-line); font-size: 13px; line-height: 1.45; color: #45554c; }
.versus-col li::before { margin-right: 8px; font-weight: 800; }
.bad-list li::before { content: '×'; color: #c06a57; }
.good-list li::before { content: '✓'; color: var(--kivvie-green); }

/* WHY */
.cards-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.feature-card { background: #fff; border: 1px solid #cfdccb; border-radius: 20px; padding: 24px; box-shadow: 0 8px 28px rgb(30 60 42 / .05); }
.num-badge { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 11px; background: var(--kivvie-forest); color: #fff; font-size: 12px; font-weight: 800; margin-bottom: 24px; box-shadow: 0 6px 14px rgb(16 46 36 / .2); }
.feature-card h3 { font-size: 19px; line-height: 1.25; margin: 0 0 12px; }
.feature-card p { color: var(--kivvie-muted); font-size: 14px; line-height: 1.55; margin: 0; }

/* HOW */
.steps { list-style: none; margin: 0; padding: 0; }
.steps li { display: grid; grid-template-columns: 44px 1fr; gap: 18px; padding: 0 0 30px; position: relative; }
.steps li:not(:last-child)::before { content: ''; position: absolute; left: 21px; top: 46px; bottom: 0; width: 1px; background: #bcd4c3; }
.step-dot { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; border: 1px solid #8bb89c; color: var(--kivvie-green); font-weight: 800; background: var(--kivvie-cream); }
.steps h3 { font-size: 18px; margin: 6px 0 8px; }
.steps p { color: var(--kivvie-muted); font-size: 14px; line-height: 1.55; margin: 0; }

/* COMPARE */
.compare-table { border: 1px solid var(--kivvie-line); border-radius: 18px; overflow: hidden; background: #fff; }
.compare-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; padding: 18px 24px; border-top: 1px solid var(--kivvie-line); font-size: 14px; align-items: center; }
.compare-row:first-child { border-top: 0; }
.compare-head { background: #e8ece4; font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: #476052; }
.compare-row b { font-size: 14px; }
.compare-row strong { color: var(--kivvie-green); }

/* PRICING */
.price-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; align-items: stretch; }
.price-card { position: relative; background: #fff; border: 1px solid var(--kivvie-line); border-radius: 20px; padding: 26px; display: flex; flex-direction: column; }
.price-card.featured { border: 2px solid var(--kivvie-green); box-shadow: 0 18px 46px rgb(47 143 107 / .12); }
.ribbon { position: absolute; top: -12px; right: 18px; background: var(--kivvie-green); color: #fff; font-size: 10px; font-weight: 800; padding: 5px 10px; border-radius: 999px; }
.price-card h3 { font-size: 18px; margin: 0 0 10px; }
.price { font-size: 34px; font-weight: 800; letter-spacing: -.04em; }
.price small { font-size: 12px; font-weight: 600; color: var(--kivvie-muted); letter-spacing: 0; }
.price-card > p { color: var(--kivvie-muted); font-size: 13px; margin: 10px 0 18px; }
.price-card ul { list-style: none; padding: 0; margin: 0 0 22px; flex: 1; }
.price-card li { padding: 9px 0; border-top: 1px solid var(--kivvie-line); font-size: 13px; }
.price-card li::before { content: '✓'; color: var(--kivvie-green); font-weight: 800; margin-right: 8px; }
.price-card .btn { justify-content: center; }

/* FAQ */
.faq-layout { display: grid; grid-template-columns: .8fr 1.2fr; gap: 64px; align-items: start; }
.faq-list { display: flex; flex-direction: column; gap: 12px; }
.faq-item { background: #fff; border: 1px solid var(--kivvie-line); border-radius: 14px; padding: 18px 20px; }
.faq-item[open] { border-color: #9ec5ad; }
.faq-item summary { display: flex; justify-content: space-between; align-items: center; gap: 16px; cursor: pointer; list-style: none; font-weight: 750; font-size: 15px; }
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary:focus-visible { outline: 2px solid var(--kivvie-green); outline-offset: 4px; border-radius: 6px; }
.plus { flex: none; width: 26px; height: 26px; border-radius: 50%; background: var(--kivvie-sage); display: grid; place-items: center; color: var(--kivvie-green); font-size: 17px; transition: transform .2s; }
.faq-item[open] .plus { transform: rotate(45deg); }
.faq-item p { color: var(--kivvie-muted); font-size: 14px; line-height: 1.6; margin: 14px 0 2px; }

/* CTA + FOOTER */
.cta { background: linear-gradient(140deg, #0d2b22, #164334); color: #fff; text-align: center; padding: 88px 0; }
.cta h2 { font-size: clamp(2.4rem, 5vw, 4rem); margin: 20px 0 12px; letter-spacing: -.04em; }
.cta p { color: #bdd1c4; max-width: 50ch; margin: 0 auto 28px; }
.site-footer { background: #1c3229; color: #c7d6cc; padding: 54px 0 24px; }
.site-footer .brand { display: inline-flex; align-items: center; gap: 10px; color: #fff; }
.site-footer .brand-mark { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: #7fd0a8; color: #102e24; font-weight: 900; }
.site-footer .brand-name { font-size: 19px; font-weight: 800; letter-spacing: -.03em; }
.footer-inner { display: flex; justify-content: space-between; gap: 40px; flex-wrap: wrap; }
.footer-inner p { max-width: 40ch; font-size: 13px; }
.footer-inner nav { display: flex; flex-direction: column; gap: 10px; }
.footer-inner nav a { color: #c7d6cc; font-size: 13px; text-decoration: none; }
.footer-inner nav a:hover { color: #fff; }
.footer-bottom { margin-top: 38px; padding-top: 18px; border-top: 1px solid rgb(255 255 255 / .1); font-size: 12px; }
@media (max-width: 860px) { .faq-layout, .versus-card, .compare-row { grid-template-columns: 1fr; } }
</style>

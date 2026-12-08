<template>
  <div v-if="isOpen" class="sheet-backdrop" @click.self="close">
    <div class="sheet-modal" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <!-- Top Icon & Close -->
      <div class="sheet-top">
        <div class="sheet-icon-pill">
          <i class="ti ti-crown"></i>
        </div>
        <button class="sheet-close-btn" @click="close" aria-label="Close upgrade sheet">✕</button>
      </div>

      <!-- Headline & Dynamic Trigger Copy -->
      <div class="sheet-body">
        <h3 id="sheet-title">This one's a Household Monthly feature</h3>
        <p class="trigger-message">
          {{ triggerCopy }}
        </p>

        <!-- Feature Highlight Pills -->
        <div class="feature-bullets">
          <div class="bullet-item">
            <i class="ti ti-check"></i>
            <span>Unlimited child profiles &amp; channels</span>
          </div>
          <div class="bullet-item">
            <i class="ti ti-check"></i>
            <span>Permanent safe share links</span>
          </div>
          <div class="bullet-item">
            <i class="ti ti-check"></i>
            <span>Trusted helper &amp; nanny access</span>
          </div>
        </div>

        <!-- Primary Action -->
        <button @click="proceedUpgrade('monthly')" class="btn btn-primary btn-full upgrade-btn">
          <i class="ti ti-cash"></i>
          <span>Upgrade for KES 600/month</span>
        </button>

        <!-- Founding Pass Secondary Nudge -->
        <div class="annual-nudge">
          <span>Or save KES 1,200 with the </span>
          <button @click="proceedUpgrade('annual_limited')" class="annual-link">
            Tunza Annual founding pass →
          </button>
        </div>

        <!-- Secondary Dismiss -->
        <div class="sheet-dismiss">
          <button @click="close" class="dismiss-btn">
            Not now
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useAuthStore } from '../stores/authStore';

const authStore = useAuthStore();

const isOpen = computed(() => authStore.upgradeSheet.isOpen);
const trigger = computed(() => authStore.upgradeSheet.trigger);

const triggerCopyMap = {
  channels: "You've whitelisted 5 channels, the Free limit. Upgrade for unlimited channels across every kid's profile.",
  profiles: "Free covers one child. Upgrade to give each kid their own library, tailored to their age.",
  videos: "Your saved library is full. Upgrade for unlimited saves.",
  share_link: "Free share links expire after 24 hours. Upgrade to keep your links live for good.",
  guardians: "Free is single-guardian. Upgrade to give trusted family members their own approval access.",
  pacing: "Pacing and anti-brain-rot filtering is a Household feature. Upgrade to switch it on."
};

const triggerCopy = computed(() => {
  if (authStore.upgradeSheet.customMessage) {
    return authStore.upgradeSheet.customMessage;
  }
  return triggerCopyMap[trigger.value] || "Unlock full access for your family with Tunza Household.";
});

function close() {
  authStore.closeUpgradeSheet();
}

function proceedUpgrade(planId) {
  authStore.closeUpgradeSheet();
  authStore.openAuthWizard('mpesa', planId);
}
</script>

<style scoped>
.sheet-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(12, 36, 56, 0.72);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.sheet-modal {
  background: var(--card);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 20px;
  max-width: 460px;
  width: 100%;
  padding: 28px 24px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  animation: sheetPop 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes sheetPop {
  0% { transform: scale(0.95); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.sheet-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.sheet-icon-pill {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: rgba(29, 143, 118, 0.12);
  color: var(--teal);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.sheet-close-btn {
  background: transparent;
  border: 0;
  color: var(--ink-soft);
  font-size: 18px;
  cursor: pointer;
  padding: 4px;
}

.sheet-body h3 {
  margin: 0 0 10px;
  font-size: 21px;
  font-weight: 800;
  line-height: 1.25;
}

.trigger-message {
  font-size: 14px;
  color: var(--ink-soft);
  line-height: 1.6;
  margin: 0 0 20px;
}

.feature-bullets {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bullet-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.bullet-item i {
  color: var(--teal);
  font-size: 15px;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: 10px;
  font-weight: 800;
  font-size: 14.5px;
  border: 1px solid transparent;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s ease;
}

.btn-primary {
  background: var(--teal);
  color: #fff;
}
.btn-primary:hover {
  filter: brightness(1.1);
}

.btn-full {
  width: 100%;
  justify-content: center;
}

.annual-nudge {
  text-align: center;
  margin-top: 14px;
  font-size: 12.5px;
  color: var(--ink-soft);
}

.annual-link {
  background: transparent;
  border: 0;
  color: var(--coral);
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  padding: 0;
  text-decoration: underline;
}

.sheet-dismiss {
  text-align: center;
  margin-top: 16px;
}

.dismiss-btn {
  background: transparent;
  border: 0;
  color: var(--ink-soft);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 6px 12px;
}
.dismiss-btn:hover {
  color: var(--ink);
}
</style>

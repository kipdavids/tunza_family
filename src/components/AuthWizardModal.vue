<template>
  <div v-if="isOpen" class="modal-backdrop" @click.self="handleDismiss">
    <div class="wizard-card" role="dialog" aria-modal="true">
      <!-- Close Button -->
      <button class="modal-close-btn" @click="handleDismiss" aria-label="Close modal">✕</button>

      <!-- SCREEN 1: REGISTRATION -->
      <div v-if="currentStep === 'register'" class="wizard-pane">
        <div class="pane-header">
          <div class="step-pill">Account Setup</div>
          <h2>Create your family's Tunza account</h2>
          <p class="subhead">Takes under a minute. Add your kids once you're in.</p>
        </div>

        <!-- Google One-Tap Shortcut -->
        <button type="button" @click="handleGoogleSignIn" class="btn btn-google">
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.94H1.26v3.15C3.25 21.36 7.33 24 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.26c-.25-.72-.38-1.49-.38-2.26s.13-1.54.38-2.26V6.59H1.26C.46 8.18 0 9.97 0 12s.46 3.82 1.26 5.41l4.02-3.15z"/>
            <path fill="#EA4335" d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.64 1.26 6.59l4.02 3.15c.95-2.84 3.6-4.97 6.72-4.97z"/>
          </svg>
          <span>Continue with Google</span>
        </button>

        <div class="divider">
          <span>or sign up with phone</span>
        </div>

        <form @submit.prevent="submitRegistration" class="wizard-form">
          <div class="form-group">
            <label>Your Name</label>
            <input
              v-model="regForm.name"
              type="text"
              placeholder="e.g. Mama Liam / David"
              required
            />
          </div>

          <div class="form-group">
            <label>Phone Number (M-Pesa)</label>
            <input
              v-model="regForm.phone"
              type="tel"
              placeholder="0712 345 678"
              required
            />
            <span class="field-hint">
              We'll use this number for M-Pesa payments too, so use the one you pay with.
            </span>
          </div>

          <div class="form-group">
            <label>Email <span class="optional-tag">(Optional)</span></label>
            <input
              v-model="regForm.email"
              type="email"
              placeholder="you@domain.com"
            />
          </div>

          <div class="form-group">
            <label>Password</label>
            <input
              v-model="regForm.password"
              type="password"
              placeholder="At least 6 characters"
              required
              minlength="6"
            />
          </div>

          <div v-if="regError" class="auth-error-banner">
            <i class="ti ti-alert-triangle"></i>
            <span>{{ regError }}</span>
          </div>

          <button type="submit" class="btn btn-primary btn-full form-submit-btn" :disabled="isRegistering">
            <span v-if="isRegistering">Creating account...</span>
            <span v-else>Create account</span>
          </button>

          <p class="terms-text">
            By creating an account you agree to our Terms and Privacy Policy.
          </p>
        </form>

        <div class="pane-footer">
          <span>Already have an account? </span>
          <button @click="switchToLogin" class="link-btn">Log in</button>
        </div>
      </div>

      <!-- SCREEN 2: LOGIN -->
      <div v-else-if="currentStep === 'login'" class="wizard-pane">
        <div class="pane-header">
          <div class="step-pill">Sign In</div>
          <h2>Welcome back</h2>
          <p class="subhead">Log in to manage your child profiles and curated videos.</p>
        </div>

        <form @submit.prevent="submitLogin" class="wizard-form">
          <div v-if="loginError" class="auth-error-banner">
            <i class="ti ti-alert-triangle"></i>
            <span>{{ loginError }}</span>
          </div>

          <div class="form-group">
            <label>Phone or Email</label>
            <input
              v-model="loginForm.identifier"
              type="text"
              placeholder="0712345678 or parent@gmail.com"
              required
            />
          </div>

          <div class="form-group">
            <div class="label-with-action">
              <label>Password</label>
              <button type="button" @click="handleForgotPassword" class="forgot-link">
                Forgot password?
              </button>
            </div>
            <input
              v-model="loginForm.password"
              type="password"
              placeholder="Your password"
              required
            />
          </div>

          <button type="submit" class="btn btn-primary btn-full form-submit-btn" :disabled="isLoggingIn">
            <span v-if="isLoggingIn">Logging in...</span>
            <span v-else>Log in</span>
          </button>
        </form>

        <div class="pane-footer">
          <span>New here? </span>
          <button @click="switchToRegister" class="link-btn">Create an account</button>
        </div>
      </div>

      <!-- SCREEN 3: PLAN SELECTION -->
      <div v-else-if="currentStep === 'plan_selection'" class="wizard-pane">
        <div class="pane-header">
          <div class="step-pill">Choose Plan</div>
          <h2>Pick how you want to start</h2>
          <p class="subhead">No commitment. Start with whatever fits your family today.</p>
        </div>

        <div class="plan-options-grid">
          <!-- Free Explorer -->
          <div
            class="plan-select-card"
            :class="{ selected: selectedPlan === 'free' }"
            @click="selectedPlan = 'free'"
          >
            <div class="card-radio">
              <i :class="selectedPlan === 'free' ? 'ti ti-circle-check-filled text-teal' : 'ti ti-circle'"></i>
            </div>
            <div class="card-details">
              <div class="plan-header-line">
                <h4>Free Explorer</h4>
                <span class="price-pill">KES 0</span>
              </div>
              <p class="plan-sub-micro">Start free. Upgrade anytime, no commitment.</p>
              <ul class="mini-perks">
                <li>1 child profile</li>
                <li>Up to 5 channels</li>
                <li>24-hour safe share links</li>
              </ul>
            </div>
          </div>

          <!-- Household Monthly -->
          <div
            class="plan-select-card"
            :class="{ selected: selectedPlan === 'monthly' }"
            @click="selectedPlan = 'monthly'"
          >
            <div class="card-radio">
              <i :class="selectedPlan === 'monthly' ? 'ti ti-circle-check-filled text-teal' : 'ti ti-circle'"></i>
            </div>
            <div class="card-details">
              <div class="plan-header-line">
                <h4>Household Monthly</h4>
                <span class="price-pill highlight">KES 600/mo</span>
              </div>
              <p class="plan-sub-micro">Most families upgrade within a week of adding their second kid.</p>
              <ul class="mini-perks">
                <li>Unlimited child profiles &amp; channels</li>
                <li>Permanent safe share links</li>
                <li>Nanny &amp; helper access</li>
              </ul>
            </div>
          </div>

          <!-- Tunza Annual -->
          <div
            class="plan-select-card"
            :class="{ selected: selectedPlan === 'annual_limited' }"
            @click="selectedPlan = 'annual_limited'"
          >
            <div class="card-radio">
              <i :class="selectedPlan === 'annual_limited' ? 'ti ti-circle-check-filled text-coral' : 'ti ti-circle'"></i>
            </div>
            <div class="card-details">
              <div class="plan-header-line">
                <h4>Tunza Annual</h4>
                <span class="price-pill discount">KES 6,000/yr (Save 1,200)</span>
              </div>
              <p class="plan-sub-micro">Founding member pass. 12 months for the price of 10.</p>
              <ul class="mini-perks">
                <li>Everything in Household Monthly</li>
                <li>Priority WhatsApp parent support</li>
                <li>Early access to Smart TV apps</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="plan-actions">
          <button
            v-if="selectedPlan === 'free'"
            @click="proceedWithFreePlan"
            class="btn btn-primary btn-full"
          >
            Continue free
          </button>
          <div v-else class="paid-plan-actions-box">
            <button
              @click="proceedWithTrial"
              class="btn btn-primary btn-full trial-start-btn"
            >
              <i class="ti ti-sparkles"></i>
              <span>Start 7-Day Free Trial (KES 0 today)</span>
            </button>
            <button
              @click="proceedToMpesa"
              class="btn btn-ghost btn-full pay-now-btn"
            >
              Or pay now with M-Pesa (KES {{ getPlanCost(selectedPlan).toLocaleString() }})
            </button>
          </div>
        </div>
      </div>

      <!-- SCREEN 4: M-PESA PAYMENT SCREEN -->
      <div v-else-if="currentStep === 'mpesa'" class="wizard-pane">
        <!-- Idle State -->
        <div v-if="mpesaStatus === 'idle'">
          <div class="pane-header">
            <div class="step-pill green">M-Pesa STK Push</div>
            <h2>Pay with M-Pesa</h2>
            <p class="subhead">
              We'll send a payment prompt to <strong>{{ mpesaDisplayPhone }}</strong>. Enter your M-Pesa PIN to confirm.
            </p>
          </div>

          <div class="payment-summary-card">
            <div class="summary-line">
              <span>Selected Plan</span>
              <strong>{{ getPlanTitle(selectedPlan) }}</strong>
            </div>
            <div class="summary-line">
              <span>Amount Due</span>
              <strong class="text-teal">KES {{ getPlanCost(selectedPlan).toLocaleString() }}</strong>
            </div>
          </div>

          <div class="phone-edit-box">
            <div class="phone-label-row">
              <label>Safaricom Phone Number</label>
              <button
                type="button"
                @click="isEditingPhone = !isEditingPhone"
                class="edit-link"
              >
                {{ isEditingPhone ? 'Done' : 'Change phone' }}
              </button>
            </div>
            <input
              v-model="mpesaPhoneInput"
              type="tel"
              placeholder="0712 345 678"
              :readonly="!isEditingPhone"
              :class="{ editable: isEditingPhone }"
            />
          </div>

          <button
            @click="triggerStkPush"
            class="btn btn-primary btn-full"
            :disabled="!mpesaPhoneInput.trim() || isMpesaLoading"
          >
            <i v-if="isMpesaLoading" class="ti ti-loader animate-spin"></i>
            <span>{{ isMpesaLoading ? 'Connecting to Daraja...' : 'Send payment request' }}</span>
          </button>

          <div class="pane-footer">
            <button @click="continueFreeFromPayment" class="link-btn text-muted">
              Continue free instead
            </button>
          </div>
        </div>

        <!-- Waiting for PIN -->
        <div v-else-if="mpesaStatus === 'waiting'" class="wizard-status-pane">
          <div class="status-icon-bubble animate-bounce-subtle">📲</div>
          <h2>Check your phone!</h2>
          <p class="status-msg">
            An M-Pesa prompt has been sent to <strong>{{ mpesaPhoneInput }}</strong>. Enter your PIN to complete payment of <strong>KES {{ getPlanCost(selectedPlan).toLocaleString() }}</strong>.
          </p>
          <div class="waiting-indicator">
            <i class="ti ti-loader animate-spin text-teal"></i>
            <span>Check your phone for the M-Pesa prompt. This can take up to a minute.</span>
          </div>

          <div class="sandbox-help">
            <button @click="simulatePinSuccess" class="btn btn-ghost sim-btn">
              ⚡ Sandbox Simulation: Click to approve PIN payment
            </button>
            <button @click="simulatePinFailure" class="btn btn-ghost sim-fail-btn">
              Simulate Failure / Timeout
            </button>
          </div>
        </div>

        <!-- Success State -->
        <div v-else-if="mpesaStatus === 'success'" class="wizard-status-pane">
          <div class="status-icon-bubble success">🎉</div>
          <span class="badge-success">Payment received.</span>
          <h2>You're on {{ getPlanTitle(selectedPlan) }}. Welcome in.</h2>
          <p class="status-msg">
            Receipt: <strong>{{ mpesaReceipt }}</strong>. Your household account is upgraded with unlimited profiles and permanent links.
          </p>

          <button @click="currentStep = 'family_wizard'" class="btn btn-primary btn-full">
            Set up your kids →
          </button>
        </div>

        <!-- Failure State -->
        <div v-else-if="mpesaStatus === 'failure'" class="wizard-status-pane">
          <div class="status-icon-bubble failure">⚠️</div>
          <h2>That didn't go through.</h2>
          <p class="status-msg">
            No charge was made. Try again, or continue on the free plan for now.
          </p>

          <div class="fail-actions">
            <button @click="retryPayment" class="btn btn-primary btn-full">
              Try again
            </button>
            <button @click="continueFreeFromPayment" class="btn btn-outline btn-full">
              Continue free
            </button>
          </div>
        </div>
      </div>

      <!-- SCREEN 5: FAMILY SETUP WIZARD -->
      <div v-else-if="currentStep === 'family_wizard'" class="wizard-pane">
        <div class="pane-header">
          <div class="step-pill">Family Setup</div>
          <h2>Add your child's profile</h2>
          <p class="subhead">
            Tunza calibrates safe video pools to each child's developmental age.
          </p>
        </div>

        <form @submit.prevent="saveFamilyAndLaunch" class="wizard-form">
          <div class="form-group">
            <label>Child's Name or Nickname</label>
            <input
              v-model="kidForm.name"
              type="text"
              placeholder="e.g. Liam, Zuri, Maya"
              required
            />
          </div>

          <div class="form-group">
            <label>Developmental Age Band</label>
            <div class="age-bands-selector">
              <div
                v-for="band in ageBands"
                :key="band.id"
                class="age-band-card"
                :class="{ active: kidForm.ageBand === band.id }"
                @click="kidForm.ageBand = band.id"
              >
                <div class="band-emoji">{{ band.emoji }}</div>
                <div class="band-info">
                  <strong>{{ band.label }}</strong>
                  <span>{{ band.desc }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label>Choose Profile Avatar</label>
            <div class="avatar-palette">
              <button
                type="button"
                v-for="emoji in avatars"
                :key="emoji"
                class="avatar-btn"
                :class="{ selected: kidForm.avatar === emoji }"
                @click="kidForm.avatar = emoji"
              >
                {{ emoji }}
              </button>
            </div>
          </div>

          <!-- Parent PIN for locking Curator Mode -->
          <div class="form-group">
            <label>Parent Curator 4-Digit PIN</label>
            <input
              v-model="kidForm.pin"
              type="password"
              maxlength="4"
              placeholder="e.g. 1234"
              pattern="[0-9]{4}"
              required
            />
            <span class="field-hint">
              Required to access curator mode and whitelist channels so your child cannot alter settings.
            </span>
          </div>

          <!-- Tariff info / notice -->
          <div v-if="!authStore.isPremium" class="plan-cap-notice">
            <i class="ti ti-info-circle"></i>
            <span>
              1 child profile included on Free plan.
              <a href="javascript:void(0)" @click="handleUpgradeFromWizard" class="text-teal font-bold">Upgrade to Household</a>
              for unlimited child profiles.
            </span>
          </div>

          <button type="submit" class="btn btn-primary btn-full form-submit-btn">
            Save Profile &amp; Launch Tunza →
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/authStore';

const router = useRouter();
const authStore = useAuthStore();

const isOpen = computed(() => authStore.authWizard.isOpen);
const currentStep = ref('register');
const selectedPlan = ref('free');

// Watch store state to initialize wizard
watch(
  () => authStore.authWizard,
  (val) => {
    if (val.isOpen) {
      currentStep.value = val.step || 'register';
      selectedPlan.value = val.targetPlan || 'free';
      if (val.initialPhone) {
        regForm.value.phone = val.initialPhone;
        mpesaPhoneInput.value = val.initialPhone;
      }
    }
  },
  { deep: true, immediate: true }
);

// Forms State
const regForm = ref({
  name: '',
  phone: '',
  email: '',
  password: ''
});

const loginForm = ref({
  identifier: '',
  password: ''
});

// M-Pesa State
const isEditingPhone = ref(false);
const mpesaPhoneInput = ref('');
const isMpesaLoading = ref(false);
const mpesaStatus = ref('idle'); // 'idle' | 'waiting' | 'success' | 'failure'
const mpesaReceipt = ref('');
const checkoutRequestId = ref('');

const mpesaDisplayPhone = computed(() => mpesaPhoneInput.value || regForm.value.phone || '0712345678');

// Family Wizard State
const ageBands = [
  { id: '0-4', emoji: '🧸', label: '0–4 yrs (Toddler)', desc: 'Lullabies, calm sensory, simple songs' },
  { id: '5-8', emoji: '🎨', label: '5–8 yrs (Early Reader)', desc: 'Phonics, storybooks, animals, basic science' },
  { id: '9-12', emoji: '🚀', label: '9–12 yrs (Tween Explorer)', desc: 'Science experiments, robotics, crafts' },
  { id: '13+', emoji: '🔬', label: '13+ yrs (Teen Academy)', desc: 'Advanced tutorials, coding, documentary' }
];

const avatars = ['🦁', '🚀', '🐼', '🐬', '🌟', '🎨', '🦄', '🦖'];

const kidForm = ref({
  name: '',
  ageBand: '0-4',
  avatar: '🦁',
  pin: '1234'
});

function handleDismiss() {
  authStore.closeAuthWizard();
}

function getPlanTitle(plan) {
  if (plan === 'annual_limited' || plan === 'annual') return 'Tunza Annual (Founding Pass)';
  if (plan === 'monthly') return 'Household Monthly';
  return 'Free Explorer';
}

function getPlanCost(plan) {
  if (plan === 'annual_limited' || plan === 'annual') return 6000;
  if (plan === 'monthly') return 600;
  return 0;
}

const regError = ref('');
const isRegistering = ref(false);
const loginError = ref('');
const isLoggingIn = ref(false);
const isSavingFamily = ref(false);

function switchToLogin() {
  regError.value = '';
  loginError.value = '';
  currentStep.value = 'login';
}

function switchToRegister() {
  regError.value = '';
  loginError.value = '';
  currentStep.value = 'register';
}

// Handlers
async function handleGoogleSignIn() {
  try {
    regError.value = '';
    const isTrial = authStore.authWizard.isTrial || selectedPlan.value !== 'free';
    await authStore.loginWithGoogle(selectedPlan.value, isTrial);

    if (selectedPlan.value === 'free') {
      currentStep.value = 'family_wizard';
    } else if (isTrial) {
      currentStep.value = 'family_wizard';
    } else {
      currentStep.value = 'mpesa';
    }
  } catch (err) {
    regError.value = err.message || 'Google Sign-in failed. Please try again.';
  }
}

async function submitRegistration() {
  if (!regForm.value.name || !regForm.value.phone) return;
  regError.value = '';
  isRegistering.value = true;
  try {
    await authStore.registerUser(regForm.value, selectedPlan.value);
    mpesaPhoneInput.value = regForm.value.phone;

    if (authStore.authWizard.isTrial && selectedPlan.value !== 'free') {
      await authStore.startFreeTrial(selectedPlan.value);
      currentStep.value = 'family_wizard';
    } else if (selectedPlan.value === 'monthly' || selectedPlan.value === 'annual_limited') {
      currentStep.value = 'mpesa';
    } else if (authStore.authWizard.step === 'plan_selection') {
      currentStep.value = 'plan_selection';
    } else {
      currentStep.value = 'family_wizard';
    }
  } catch (err) {
    regError.value = err.message || 'Registration failed. Please check your details.';
  } finally {
    isRegistering.value = false;
  }
}

async function proceedWithTrial() {
  await authStore.startFreeTrial(selectedPlan.value);
  currentStep.value = 'family_wizard';
}

async function submitLogin() {
  if (!loginForm.value.identifier) return;
  loginError.value = '';
  isLoggingIn.value = true;
  try {
    await authStore.loginUser(loginForm.value);
    authStore.lockCurator();
    authStore.closeAuthWizard();
    router.push('/profiles');
  } catch (err) {
    loginError.value = err.message || 'Login failed. Please check your credentials.';
  } finally {
    isLoggingIn.value = false;
  }
}

function handleForgotPassword() {
  alert('A password reset link will be sent to your registered phone or email.');
}

function proceedWithFreePlan() {
  selectedPlan.value = 'free';
  authStore.downgradePlan();
  currentStep.value = 'family_wizard';
}

function proceedToMpesa() {
  mpesaPhoneInput.value = regForm.value.phone || authStore.user?.phone || '0712345678';
  mpesaStatus.value = 'idle';
  currentStep.value = 'mpesa';
}

async function triggerStkPush() {
  isMpesaLoading.value = true;
  try {
    const res = await fetch('/api/mpesa/stkpush', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone_number: mpesaPhoneInput.value,
        plan_id: selectedPlan.value
      })
    });
    const data = await res.json();
    checkoutRequestId.value = data.checkout_request_id || ('ws_CO_SIM_' + Date.now());
  } catch (e) {
    checkoutRequestId.value = 'ws_CO_SIM_' + Date.now();
  } finally {
    isMpesaLoading.value = false;
    mpesaStatus.value = 'waiting';
  }
}

function simulatePinSuccess() {
  mpesaReceipt.value = 'TZ' + Math.floor(100000 + Math.random() * 900000);
  authStore.upgradePlan(selectedPlan.value, mpesaReceipt.value);
  mpesaStatus.value = 'success';
}

function simulatePinFailure() {
  authStore.recordPaymentFailure();
  mpesaStatus.value = 'failure';
}

function retryPayment() {
  mpesaStatus.value = 'idle';
}

function continueFreeFromPayment() {
  authStore.downgradePlan();
  currentStep.value = 'family_wizard';
}

function handleUpgradeFromWizard() {
  authStore.openUpgradeSheet('profiles', "Free covers one child. Upgrade to give each kid their own library, tailored to their age.");
}

async function saveFamilyAndLaunch() {
  isSavingFamily.value = true;
  try {
    // 1. Create Child Profile
    await authStore.addProfile({
      name: kidForm.value.name || 'Child',
      avatar: kidForm.value.avatar || '🦁',
      type: 'child',
      age_band: kidForm.value.ageBand || '5-8',
      pin: ''
    });

    // 2. Create Adult Guardian Profile
    await authStore.addProfile({
      name: regForm.value.name || authStore.user?.name || 'Guardian',
      avatar: '🛡️',
      type: 'adult',
      age_band: 'all',
      pin: kidForm.value.pin || '1234'
    });

    authStore.closeAuthWizard();
    router.push('/profiles');
  } catch (err) {
    console.error('Failed to create initial family profiles:', err);
    authStore.closeAuthWizard();
    router.push('/profiles');
  } finally {
    isSavingFamily.value = false;
  }
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(12, 36, 56, 0.76);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.wizard-card {
  background: var(--card);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 20px;
  max-width: 500px;
  width: 100%;
  position: relative;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
}

.modal-close-btn {
  position: absolute;
  top: 18px;
  right: 18px;
  background: transparent;
  border: 0;
  color: var(--ink-soft);
  font-size: 19px;
  cursor: pointer;
  z-index: 10;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}
.modal-close-btn:hover {
  background: var(--paper);
}

.wizard-pane {
  padding: 32px 28px;
  overflow-y: auto;
}

.auth-error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(220, 38, 38, 0.12);
  border: 1px solid rgba(220, 38, 38, 0.35);
  color: #ef4444;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 16px;
}

.pane-header {
  margin-bottom: 22px;
}

.step-pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: rgba(29, 143, 118, 0.12);
  color: var(--teal);
  padding: 3px 10px;
  border-radius: 999px;
  margin-bottom: 10px;
}
.step-pill.green {
  background: rgba(37, 211, 102, 0.15);
  color: #128c7e;
}

.pane-header h2 {
  font-size: 22px;
  font-weight: 800;
  margin: 0 0 6px;
  line-height: 1.25;
}

.subhead {
  font-size: 13.5px;
  color: var(--ink-soft);
  margin: 0;
  line-height: 1.5;
}

/* Form Styles */
.wizard-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink);
}

.optional-tag {
  font-weight: 500;
  color: var(--ink-soft);
  font-size: 11.5px;
}

.form-group input {
  background: var(--paper);
  border: 1px solid var(--line);
  color: var(--ink);
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 14.5px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.2s;
}

.form-group input:focus {
  border-color: var(--teal);
}

.field-hint {
  font-size: 11.5px;
  color: var(--ink-soft);
  line-height: 1.4;
}

.terms-text {
  font-size: 11px;
  color: var(--ink-soft);
  text-align: center;
  margin: 4px 0 0;
  line-height: 1.4;
}

.label-with-action {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.forgot-link {
  background: transparent;
  border: 0;
  color: var(--teal);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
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

.btn-google {
  width: 100%;
  justify-content: center;
  background: var(--paper);
  border: 1px solid var(--line);
  color: var(--ink);
  font-weight: 700;
}
.btn-google:hover {
  background: var(--card);
}

.divider {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 18px 0;
}
.divider::before, .divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid var(--line);
}
.divider span {
  padding: 0 10px;
  color: var(--ink-soft);
  font-size: 12px;
}

.pane-footer {
  text-align: center;
  margin-top: 20px;
  font-size: 13px;
  color: var(--ink-soft);
}

.link-btn {
  background: transparent;
  border: 0;
  color: var(--teal);
  font-weight: 800;
  cursor: pointer;
  padding: 0;
}

/* Plan Selection Cards */
.plan-options-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 22px;
}

.plan-select-card {
  display: flex;
  gap: 14px;
  padding: 16px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.plan-select-card:hover {
  border-color: var(--teal);
}
.plan-select-card.selected {
  border: 2px solid var(--teal);
  background: rgba(29, 143, 118, 0.04);
}

.card-radio i {
  font-size: 20px;
  color: var(--ink-soft);
  margin-top: 2px;
}
.text-teal { color: var(--teal) !important; }
.text-coral { color: var(--coral) !important; }

.card-details {
  flex: 1;
}

.plan-header-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.plan-header-line h4 {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
}

.price-pill {
  font-size: 12px;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--card);
  border: 1px solid var(--line);
}
.price-pill.highlight {
  background: rgba(29, 143, 118, 0.12);
  color: var(--teal);
  border-color: transparent;
}
.price-pill.discount {
  background: rgba(217, 104, 63, 0.12);
  color: var(--coral);
  border-color: transparent;
}

.plan-sub-micro {
  font-size: 12px;
  color: var(--ink-soft);
  margin: 0 0 8px;
  line-height: 1.4;
}

.mini-perks {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 11.5px;
  color: var(--ink-soft);
}
.mini-perks li::after {
  content: " •";
}
.mini-perks li:last-child::after {
  content: "";
}

/* M-Pesa Screen Styles */
.payment-summary-card {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 18px;
}
.summary-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13.5px;
  margin-bottom: 6px;
}
.summary-line:last-child {
  margin-bottom: 0;
}

.phone-edit-box {
  margin-bottom: 20px;
}
.phone-label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.phone-label-row label {
  font-size: 12.5px;
  font-weight: 700;
}
.edit-link {
  background: transparent;
  border: 0;
  color: var(--teal);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.phone-edit-box input {
  width: 100%;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 16px;
  font-family: inherit;
  color: var(--ink);
  box-sizing: border-box;
}
.phone-edit-box input.editable {
  border-color: var(--teal);
  background: var(--card);
}

.wizard-status-pane {
  padding: 24px 12px;
  text-align: center;
}
.status-icon-bubble {
  font-size: 44px;
  margin-bottom: 14px;
}
.status-icon-bubble.success {
  animation: bounce-subtle 2s infinite ease-in-out;
}
.badge-success {
  display: inline-block;
  background: #194437;
  color: #8fd6c2;
  font-size: 12px;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 999px;
  margin-bottom: 10px;
}
.status-msg {
  font-size: 14px;
  color: var(--ink-soft);
  line-height: 1.55;
  margin: 0 0 20px;
}
.waiting-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px;
  font-size: 12.5px;
  color: var(--ink-soft);
  margin-bottom: 24px;
}

.sandbox-help {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sim-btn {
  color: var(--teal);
  border-color: var(--teal);
  font-size: 12.5px;
}
.sim-fail-btn {
  color: var(--coral);
  border-color: var(--line);
  font-size: 12px;
}

.fail-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.btn-outline {
  background: transparent;
  border: 1px solid var(--line);
  color: var(--ink);
}

/* Family Setup Styles */
.age-bands-selector {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}
.age-band-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.age-band-card:hover {
  border-color: var(--teal);
}
.age-band-card.active {
  border: 2px solid var(--teal);
  background: rgba(29, 143, 118, 0.05);
}
.band-emoji {
  font-size: 22px;
}
.band-info {
  display: flex;
  flex-direction: column;
}
.band-info strong {
  font-size: 13.5px;
}
.band-info span {
  font-size: 11.5px;
  color: var(--ink-soft);
}

.avatar-palette {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.avatar-btn {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: var(--paper);
  border: 1px solid var(--line);
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.avatar-btn.selected {
  border: 2px solid var(--teal);
  background: rgba(29, 143, 118, 0.1);
}

.plan-cap-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(29, 143, 118, 0.08);
  border: 1px solid rgba(29, 143, 118, 0.2);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 12px;
  color: var(--ink);
  line-height: 1.4;
}
</style>

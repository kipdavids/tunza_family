<template>
  <div class="min-h-screen bg-[#061a14] text-[#edf5f1] flex flex-col pb-16">
    
    <!-- Top Navigation Header -->
    <header class="sticky top-0 z-30 bg-[#0a241c]/90 border-b border-[#123528] backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <span class="text-2xl">👑</span>
        <div>
          <div class="flex items-center space-x-2">
            <h1 class="text-base sm:text-lg font-bold text-white tracking-tight">Tunza Admin Board</h1>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Owner Superadmin
            </span>
          </div>
          <p class="text-xs text-[#8fb0a3] hidden sm:block">Executive Subscription &amp; Household Control</p>
        </div>
      </div>

      <div class="flex items-center space-x-2 sm:space-x-3">
        <!-- PalettePicker in Admin Header -->
        <PalettePicker />

        <router-link
          to="/curator"
          class="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-[#123528] hover:bg-[#1b4a38] text-xs font-semibold text-[#bfd4cc] border border-[#1b4a38] transition"
        >
          <span>🛡️</span>
          <span class="hidden sm:inline">Curator Mode</span>
        </router-link>

        <button
          @click="refreshData"
          class="p-2 rounded-xl bg-[#123528] hover:bg-[#1b4a38] text-[#bfd4cc] transition"
          title="Refresh Data"
        >
          🔄
        </button>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-8 pt-6 w-full flex-1 space-y-6">
      
      <!-- EXECUTIVE METRICS GRID -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <!-- MRR -->
        <div class="bg-[#0a241c]/80 border border-[#123528] rounded-2xl p-4 shadow">
          <p class="text-[10px] font-bold uppercase tracking-wider text-[#8fb0a3]">Monthly Revenue</p>
          <p class="text-lg sm:text-xl font-black text-emerald-400 mt-1">KES {{ (metrics.mrr_kes || 0).toLocaleString() }}</p>
          <p class="text-[10px] text-[#5f8778] mt-0.5">Est. MRR</p>
        </div>

        <!-- Total Revenue Collected -->
        <div class="bg-[#0a241c]/80 border border-[#123528] rounded-2xl p-4 shadow">
          <p class="text-[10px] font-bold uppercase tracking-wider text-[#8fb0a3]">Total Collected</p>
          <p class="text-lg sm:text-xl font-black text-white mt-1">KES {{ (metrics.total_revenue_collected_kes || 0).toLocaleString() }}</p>
          <p class="text-[10px] text-emerald-400 mt-0.5">Via M-Pesa STK</p>
        </div>

        <!-- Active Paid Subs -->
        <div class="bg-[#0a241c]/80 border border-[#123528] rounded-2xl p-4 shadow">
          <p class="text-[10px] font-bold uppercase tracking-wider text-[#8fb0a3]">Active Paid</p>
          <p class="text-lg sm:text-xl font-black text-[#4dd0b1] mt-1">{{ metrics.active_paid_subscriptions || 0 }}</p>
          <p class="text-[10px] text-[#5f8778] mt-0.5">{{ metrics.monthly_subscribers || 0 }} Mo / {{ metrics.annual_subscribers || 0 }} Yr</p>
        </div>

        <!-- Free Trials -->
        <div class="bg-[#0a241c]/80 border border-[#123528] rounded-2xl p-4 shadow">
          <p class="text-[10px] font-bold uppercase tracking-wider text-[#8fb0a3]">Active Trials</p>
          <p class="text-lg sm:text-xl font-black text-cyan-400 mt-1">{{ metrics.trialing_count || 0 }}</p>
          <p class="text-[10px] text-[#5f8778] mt-0.5">7-Day Free Trials</p>
        </div>

        <!-- Grace Period -->
        <div class="bg-[#0a241c]/80 border border-[#123528] rounded-2xl p-4 shadow">
          <p class="text-[10px] font-bold uppercase tracking-wider text-[#8fb0a3]">In Grace Period</p>
          <p class="text-lg sm:text-xl font-black text-amber-400 mt-1">{{ metrics.in_grace_period_count || 0 }}</p>
          <p class="text-[10px] text-[#5f8778] mt-0.5">48hr Soft Lock</p>
        </div>

        <!-- Total Households -->
        <div class="bg-[#0a241c]/80 border border-[#123528] rounded-2xl p-4 shadow">
          <p class="text-[10px] font-bold uppercase tracking-wider text-[#8fb0a3]">Households</p>
          <p class="text-lg sm:text-xl font-black text-purple-400 mt-1">{{ metrics.total_accounts || 0 }}</p>
          <p class="text-[10px] text-[#5f8778] mt-0.5">{{ metrics.total_curated_videos || 0 }} Curated Vids</p>
        </div>
      </div>

      <!-- TAB NAVIGATION -->
      <div class="flex items-center space-x-2 border-b border-[#123528] pb-3">
        <button
          @click="activeTab = 'accounts'"
          :class="[
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition',
            activeTab === 'accounts'
              ? 'bg-[#1d8f76] text-white shadow-md shadow-[#1d8f76]/30'
              : 'text-[#8fb0a3] hover:text-white hover:bg-[#123528]/60'
          ]"
        >
          👥 Households Directory ({{ accounts.length }})
        </button>

        <button
          @click="activeTab = 'transactions'"
          :class="[
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition',
            activeTab === 'transactions'
              ? 'bg-[#1d8f76] text-white shadow-md shadow-[#1d8f76]/30'
              : 'text-[#8fb0a3] hover:text-white hover:bg-[#123528]/60'
          ]"
        >
          📲 M-Pesa Transactions Stream
        </button>

        <button
          @click="activeTab = 'churn'"
          :class="[
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition',
            activeTab === 'churn'
              ? 'bg-[#1d8f76] text-white shadow-md shadow-[#1d8f76]/30'
              : 'text-[#8fb0a3] hover:text-white hover:bg-[#123528]/60'
          ]"
        >
          💬 Retention &amp; Exit Surveys
        </button>
      </div>

      <!-- TAB 1: HOUSEHOLDS DIRECTORY -->
      <div v-if="activeTab === 'accounts'" class="space-y-4">
        <!-- Search and Filters Bar -->
        <div class="bg-[#0a241c] border border-[#123528] rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div class="flex-1 relative">
            <input
              v-model="searchQuery"
              @input="loadAccounts"
              type="text"
              placeholder="Search by household name, phone, email, or M-Pesa receipt..."
              class="w-full pl-9 pr-4 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-xs text-white placeholder-[#5f8778] focus:outline-none focus:border-[#25a386]"
            />
            <span class="absolute left-3 top-2.5 text-xs text-[#5f8778]">🔍</span>
          </div>

          <div class="flex items-center space-x-2">
            <select
              v-model="selectedPlanFilter"
              @change="loadAccounts"
              class="px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-xs text-[#bfd4cc] focus:outline-none"
            >
              <option value="all">All Plans</option>
              <option value="monthly">Monthly (KES 600)</option>
              <option value="annual_limited">Annual Limited (KES 6,000)</option>
              <option value="free">Free Explorer</option>
            </select>

            <select
              v-model="selectedStatusFilter"
              @change="loadAccounts"
              class="px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-xs text-[#bfd4cc] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="trialing">Trialing</option>
              <option value="cancelling">Cancelling</option>
              <option value="in_grace_period">In Grace Period</option>
              <option value="expired">Expired / Free</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        <!-- Accounts Table -->
        <div class="overflow-x-auto rounded-2xl border border-[#123528] bg-[#0a241c]">
          <table class="w-full text-left text-xs">
            <thead class="bg-[#061a14]/80 text-[#8fb0a3] border-b border-[#123528]">
              <tr>
                <th class="p-4">Household</th>
                <th class="p-4">Owner &amp; Billing</th>
                <th class="p-4">Plan &amp; Status</th>
                <th class="p-4">Content Footprint</th>
                <th class="p-4">Total Paid</th>
                <th class="p-4">Period Ends</th>
                <th class="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#123528]/80">
              <tr v-for="acc in accounts" :key="acc.id" class="hover:bg-[#123528]/40 transition">
                <td class="p-4">
                  <p class="font-bold text-white text-sm">{{ acc.household_name || acc.name }}</p>
                  <p class="text-[11px] font-mono text-[#5f8778]">{{ acc.id }}</p>
                </td>
                <td class="p-4">
                  <p class="text-[#dce9e3]">{{ acc.name }}</p>
                  <p class="text-[#8fb0a3] text-[11px]">{{ acc.billing_phone || 'No phone' }}</p>
                  <p class="text-[#5f8778] text-[11px]">{{ acc.billing_email || '' }}</p>
                </td>
                <td class="p-4">
                  <span :class="[
                    'px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize mr-1',
                    acc.plan_id.includes('annual') ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                    acc.plan_id === 'monthly' ? 'bg-[#25a386]/20 text-[#86d9c7] border border-[#25a386]/30' :
                    'bg-[#123528] text-[#8fb0a3]'
                  ]">
                    {{ acc.plan_id.replace('_', ' ') }}
                  </span>
                  <span :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize',
                    acc.sub_status === 'active' ? 'bg-emerald-500/20 text-emerald-300' :
                    acc.sub_status === 'trialing' ? 'bg-cyan-500/20 text-cyan-300' :
                    acc.sub_status === 'cancelling' ? 'bg-amber-500/20 text-amber-300' :
                    'bg-[#123528] text-[#5f8778]'
                  ]">
                    {{ acc.sub_status }}
                  </span>
                </td>
                <td class="p-4 text-[#bfd4cc]">
                  <p>{{ acc.profile_count }} Profile(s)</p>
                  <p class="text-[#5f8778] text-[11px]">{{ acc.video_count }} Saved Video(s)</p>
                </td>
                <td class="p-4 font-bold text-emerald-400">
                  KES {{ acc.total_paid_kes.toLocaleString() }}
                </td>
                <td class="p-4 text-[#8fb0a3]">
                  {{ formatDate(acc.current_period_ends_at) }}
                </td>
                <td class="p-4 text-right">
                  <div class="flex items-center justify-end space-x-1.5">
                    <button
                      @click="openOverrideModal(acc)"
                      class="px-2.5 py-1 rounded-lg bg-[#1d8f76]/30 hover:bg-[#1d8f76] text-[#86d9c7] hover:text-white transition text-[11px] font-semibold"
                      title="Override plan or grant free days"
                    >
                      ⚡ Override
                    </button>
                    <button
                      @click="toggleAccountStatus(acc)"
                      :class="[
                        'px-2 py-1 rounded-lg text-[11px] font-semibold transition',
                        acc.account_status === 'suspended' ? 'bg-emerald-600/30 text-emerald-300' : 'bg-rose-600/20 text-rose-300 hover:bg-rose-600/40'
                      ]"
                    >
                      {{ acc.account_status === 'suspended' ? 'Activate' : 'Suspend' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 2: M-PESA TRANSACTIONS STREAM -->
      <div v-else-if="activeTab === 'transactions'" class="space-y-4">
        <div class="overflow-x-auto rounded-2xl border border-[#123528] bg-[#0a241c]">
          <table class="w-full text-left text-xs">
            <thead class="bg-[#061a14]/80 text-[#8fb0a3] border-b border-[#123528]">
              <tr>
                <th class="p-4">Date</th>
                <th class="p-4">Household</th>
                <th class="p-4">Phone Number</th>
                <th class="p-4">Amount (KES)</th>
                <th class="p-4">Plan Target</th>
                <th class="p-4">M-Pesa Receipt</th>
                <th class="p-4">Result / Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#123528]/80">
              <tr v-for="t in transactions" :key="t.checkout_request_id" class="hover:bg-[#123528]/40 transition">
                <td class="p-4 text-[#8fb0a3]">{{ formatDate(t.created_at) }}</td>
                <td class="p-4 font-bold text-white">{{ t.household_name || t.account_id }}</td>
                <td class="p-4 font-mono text-[#bfd4cc]">{{ t.phone_number }}</td>
                <td class="p-4 font-bold text-emerald-400">KES {{ (t.amount_kes || 0).toLocaleString() }}</td>
                <td class="p-4 text-[#bfd4cc] capitalize">{{ t.plan_id }}</td>
                <td class="p-4 font-mono font-bold text-[#86d9c7]">{{ t.mpesa_receipt_number || 'N/A' }}</td>
                <td class="p-4">
                  <span :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-bold capitalize',
                    t.status === 'success' || t.result_code === 0 ? 'bg-emerald-500/20 text-emerald-300' :
                    t.status === 'pending' ? 'bg-amber-500/20 text-amber-300' :
                    'bg-rose-500/20 text-rose-300'
                  ]">
                    {{ t.status }}
                  </span>
                  <p class="text-[10px] text-[#5f8778] mt-0.5 max-w-xs truncate">{{ t.result_desc }}</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 3: RETENTION & EXIT SURVEYS -->
      <div v-else-if="activeTab === 'churn'" class="space-y-4">
        <div class="overflow-x-auto rounded-2xl border border-[#123528] bg-[#0a241c]">
          <table class="w-full text-left text-xs">
            <thead class="bg-[#061a14]/80 text-[#8fb0a3] border-b border-[#123528]">
              <tr>
                <th class="p-4">Date Cancelled</th>
                <th class="p-4">Household</th>
                <th class="p-4">Contact</th>
                <th class="p-4">Primary Reason</th>
                <th class="p-4">Parent Feedback / Suggestions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#123528]/80">
              <tr v-for="c in cancellations" :key="c.account_id" class="hover:bg-[#123528]/40 transition">
                <td class="p-4 text-[#8fb0a3]">{{ formatDate(c.cancelled_at) }}</td>
                <td class="p-4 font-bold text-white">{{ c.household_name || c.account_id }}</td>
                <td class="p-4 text-[#bfd4cc]">
                  <p>{{ c.billing_phone || 'N/A' }}</p>
                  <p class="text-[#5f8778] text-[11px]">{{ c.billing_email || '' }}</p>
                </td>
                <td class="p-4">
                  <span class="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[11px] font-semibold">
                    {{ c.cancel_reason || 'Not specified' }}
                  </span>
                </td>
                <td class="p-4 text-[#bfd4cc] italic">
                  {{ c.cancel_feedback || 'No written feedback' }}
                </td>
              </tr>
              <tr v-if="cancellations.length === 0">
                <td colspan="5" class="p-8 text-center text-[#5f8778]">
                  🎉 No customer churn or cancellations recorded yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </main>

    <!-- ADMIN SUBSCRIPTION OVERRIDE MODAL -->
    <div v-if="overrideModal.isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" @click.self="overrideModal.isOpen = false">
      <div class="bg-[#0a241c] border border-[#123528] rounded-3xl max-w-md w-full p-6 shadow-2xl text-[#edf5f1] space-y-4">
        <div class="flex items-center space-x-2">
          <span class="text-xl">⚡</span>
          <h3 class="text-base font-bold text-white">Override Subscription: {{ overrideModal.account?.household_name }}</h3>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block text-[#8fb0a3] mb-1 font-semibold">Select Plan Tier:</label>
            <select v-model="overrideModal.plan_id" class="w-full px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-white focus:outline-none">
              <option value="monthly">Tunza Monthly (KES 600)</option>
              <option value="annual_limited">Tunza Annual Limited (KES 6,000)</option>
              <option value="free">Free Explorer</option>
            </select>
          </div>

          <div>
            <label class="block text-[#8fb0a3] mb-1 font-semibold">Subscription Status:</label>
            <select v-model="overrideModal.status" class="w-full px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-white focus:outline-none">
              <option value="active">Active (Paid)</option>
              <option value="trialing">Trialing (Free Trial)</option>
              <option value="in_grace_period">In Grace Period</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div>
            <label class="block text-[#8fb0a3] mb-1 font-semibold">Days to Extend:</label>
            <input
              v-model="overrideModal.extend_days"
              type="number"
              class="w-full px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-white focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-[#8fb0a3] mb-1 font-semibold">Admin Internal Note:</label>
            <input
              v-model="overrideModal.note"
              type="text"
              placeholder="e.g. VIP founding family compliment"
              class="w-full px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-white focus:outline-none"
            />
          </div>
        </div>

        <div class="flex items-center justify-end space-x-2 pt-3 border-t border-[#123528]">
          <button
            @click="overrideModal.isOpen = false"
            class="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#8fb0a3] hover:text-white"
          >
            Cancel
          </button>
          <button
            @click="submitOverride"
            class="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#1d8f76] hover:bg-[#25a386] text-white shadow shadow-[#1d8f76]/30"
          >
            Apply Override
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../services/api';
import PalettePicker from '../components/PalettePicker.vue';

const activeTab = ref('accounts');
const searchQuery = ref('');
const selectedPlanFilter = ref('all');
const selectedStatusFilter = ref('all');

const metrics = ref({});
const accounts = ref([]);
const transactions = ref([]);
const cancellations = ref([]);

const overrideModal = ref({
  isOpen: false,
  account: null,
  plan_id: 'monthly',
  status: 'active',
  extend_days: 30,
  note: ''
});

onMounted(() => {
  refreshData();
});

async function refreshData() {
  await Promise.all([
    loadMetrics(),
    loadAccounts(),
    loadTransactions(),
    loadCancellations()
  ]);
}

async function loadMetrics() {
  try {
    const data = await api.getAdminMetrics();
    metrics.value = data.metrics || {};
  } catch (err) {
    console.error('Error loading admin metrics:', err);
  }
}

async function loadAccounts() {
  try {
    const data = await api.getAdminAccounts({
      search: searchQuery.value,
      plan: selectedPlanFilter.value,
      status: selectedStatusFilter.value
    });
    accounts.value = data || [];
  } catch (err) {
    console.error('Error loading admin accounts:', err);
  }
}

async function loadTransactions() {
  try {
    const data = await api.getAdminTransactions();
    transactions.value = data || [];
  } catch (err) {
    console.error('Error loading transactions:', err);
  }
}

async function loadCancellations() {
  try {
    const data = await api.getAdminCancellations();
    cancellations.value = data || [];
  } catch (err) {
    console.error('Error loading cancellations:', err);
  }
}

function openOverrideModal(acc) {
  overrideModal.value = {
    isOpen: true,
    account: acc,
    plan_id: acc.plan_id === 'free' ? 'monthly' : acc.plan_id,
    status: 'active',
    extend_days: 30,
    note: 'Admin compliment'
  };
}

async function submitOverride() {
  if (!overrideModal.value.account) return;
  try {
    await api.overrideAdminSubscription(overrideModal.value.account.id, {
      plan_id: overrideModal.value.plan_id,
      status: overrideModal.value.status,
      extend_days: overrideModal.value.extend_days,
      note: overrideModal.value.note
    });
    overrideModal.value.isOpen = false;
    await refreshData();
    alert('Subscription updated successfully!');
  } catch (err) {
    alert('Error updating subscription: ' + err.message);
  }
}

async function toggleAccountStatus(acc) {
  const newStatus = acc.account_status === 'suspended' ? 'active' : 'suspended';
  if (!confirm(`Are you sure you want to mark ${acc.household_name} as ${newStatus}?`)) return;
  try {
    await api.setAdminAccountStatus(acc.id, newStatus, 'Admin manual toggle');
    await loadAccounts();
  } catch (err) {
    alert('Error updating status: ' + err.message);
  }
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}
</script>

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
          @click="activeTab = 'support'; loadAdminUsers()"
          :class="[
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition',
            activeTab === 'support'
              ? 'bg-[#1d8f76] text-white shadow-md shadow-[#1d8f76]/30'
              : 'text-[#8fb0a3] hover:text-white hover:bg-[#123528]/60'
          ]"
        >
          🛟 Client Support ({{ adminUsers.length }})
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
              aria-label="Search households"
              placeholder="Search by household name, phone, email, or M-Pesa receipt..."
              class="w-full pl-9 pr-4 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-xs text-white placeholder-[#5f8778] focus:outline-none focus:border-[#25a386]"
            />
            <span class="absolute left-3 top-2.5 text-xs text-[#5f8778]">🔍</span>
          </div>

          <div class="flex items-center space-x-2">
            <select
              v-model="selectedPlanFilter"
              @change="loadAccounts"
              aria-label="Filter by plan"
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
              aria-label="Filter by subscription status"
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

      <!-- TAB: CLIENT LOGIN SUPPORT -->
      <div v-else-if="activeTab === 'support'" class="space-y-4">
        <div class="rounded-2xl border border-[#123528] bg-[#0a241c] p-4 space-y-2">
          <h2 class="text-sm font-bold text-white">Client login support</h2>
          <p class="text-xs text-[#8fb0a3]">Create a one-time reset link for a parent login. It expires after one hour; the client chooses their own password.</p>
          <input v-model="supportSearch" @input="loadAdminUsers" type="search" aria-label="Search parent logins" placeholder="Search name, email, phone, or household" class="w-full rounded-xl border border-[#123528] bg-[#061a14] px-3 py-2 text-xs text-white placeholder-[#5f8778] focus:outline-none focus:border-[#25a386]" />
        </div>
        <div class="overflow-x-auto rounded-2xl border border-[#123528] bg-[#0a241c]">
          <table class="w-full text-left text-xs">
            <thead class="bg-[#061a14]/80 text-[#8fb0a3] border-b border-[#123528]"><tr>
              <th class="p-4">Parent login</th><th class="p-4">Household</th><th class="p-4">Account status</th><th class="p-4">Joined</th><th class="p-4 text-right">Support</th>
            </tr></thead>
            <tbody class="divide-y divide-[#123528]/80">
              <tr v-for="user in adminUsers" :key="user.id" class="hover:bg-[#123528]/40 transition">
                <td class="p-4"><p class="font-bold text-white">{{ user.name }}</p><p class="text-[#8fb0a3]">{{ user.email || user.phone || 'No login contact' }}</p></td>
                <td class="p-4 text-[#bfd4cc]">{{ user.household_name || user.account_id }}</td>
                <td class="p-4"><span :class="user.account_status === 'suspended' ? 'text-rose-300' : 'text-emerald-300'">{{ user.account_status || 'active' }}</span></td>
                <td class="p-4 text-[#8fb0a3]">{{ formatDate(user.created_at) }}</td>
                <td class="p-4 text-right"><button @click="issuePasswordReset(user)" :disabled="resetBusyUserId === user.id || !user.email" class="rounded-lg bg-[#1d8f76]/30 px-3 py-1.5 font-semibold text-[#86d9c7] hover:bg-[#1d8f76] hover:text-white disabled:opacity-40">{{ resetBusyUserId === user.id ? 'Creating…' : 'Reset login' }}</button></td>
              </tr>
              <tr v-if="adminUsers.length === 0"><td colspan="5" class="p-8 text-center text-[#8fb0a3]">No client logins found.</td></tr>
            </tbody>
          </table>
        </div>
        <p v-if="supportError" role="alert" class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">{{ supportError }}</p>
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

    <!-- ONE-TIME PASSWORD RESET LINK -->
    <div v-if="resetLinkModal.isOpen" class="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4" @click.self="closeResetLink">
      <section class="w-full max-w-lg space-y-4 rounded-3xl border border-[#123528] bg-[#0a241c] p-6 text-[#edf5f1] shadow-2xl">
        <div>
          <h3 class="text-base font-bold text-white">Reset link for {{ resetLinkModal.user?.name }}</h3>
          <p class="mt-1 text-xs text-[#8fb0a3]">Send this link to {{ resetLinkModal.user?.email }} through your trusted support channel. It expires at {{ new Date(resetLinkModal.expiresAt).toLocaleString() }} and works once.</p>
        </div>
        <input id="reset-link-url" readonly aria-label="Password reset link" :value="resetLinkModal.url" class="w-full rounded-xl border border-[#123528] bg-[#061a14] px-3 py-2.5 text-xs text-white" />
        <p v-if="resetLinkCopied" role="status" class="text-xs text-emerald-300">Link copied. It will no longer be shown after this window closes.</p>
        <div class="flex justify-end gap-2"><button @click="closeResetLink" class="rounded-xl px-3 py-2 text-xs text-[#8fb0a3] hover:text-white">Close</button><button @click="copyResetLink" class="rounded-xl bg-[#1d8f76] px-4 py-2 text-xs font-bold text-white">Copy reset link</button></div>
      </section>
    </div>

    <!-- ADMIN SUBSCRIPTION OVERRIDE MODAL -->
    <div v-if="overrideModal.isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" @click.self="overrideModal.isOpen = false">
      <div class="bg-[#0a241c] border border-[#123528] rounded-3xl max-w-md w-full p-6 shadow-2xl text-[#edf5f1] space-y-4">
        <div class="flex items-center space-x-2">
          <span class="text-xl">⚡</span>
          <h3 class="text-base font-bold text-white">Override Subscription: {{ overrideModal.account?.household_name }}</h3>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label for="override-plan" class="block text-[#8fb0a3] mb-1 font-semibold">Select Plan Tier:</label>
            <select id="override-plan" v-model="overrideModal.plan_id" class="w-full px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-white focus:outline-none">
              <option value="monthly">Tunza Monthly (KES 600)</option>
              <option value="annual_limited">Tunza Annual Limited (KES 6,000)</option>
              <option value="free">Free Explorer</option>
            </select>
          </div>

          <div>
            <label for="override-status" class="block text-[#8fb0a3] mb-1 font-semibold">Subscription Status:</label>
            <select id="override-status" v-model="overrideModal.status" class="w-full px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-white focus:outline-none">
              <option value="active">Active (Paid)</option>
              <option value="trialing">Trialing (Free Trial)</option>
              <option value="in_grace_period">In Grace Period</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div>
            <label for="override-days" class="block text-[#8fb0a3] mb-1 font-semibold">Days to Extend:</label>
            <input
              id="override-days"
              v-model="overrideModal.extend_days"
              type="number"
              class="w-full px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-white focus:outline-none"
            />
          </div>

          <div>
            <label for="override-note" class="block text-[#8fb0a3] mb-1 font-semibold">Admin Internal Note:</label>
            <input
              id="override-note"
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
const adminUsers = ref([]);
const supportSearch = ref('');
const supportError = ref('');
const resetBusyUserId = ref('');
const resetLinkCopied = ref(false);
const resetLinkModal = ref({ isOpen: false, user: null, url: '', expiresAt: '' });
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
  refreshData().catch(() => {});
});

async function refreshData() {
  await Promise.all([
    loadMetrics(),
    loadAccounts(),
    loadAdminUsers(),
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

async function loadAdminUsers() {
  try {
    supportError.value = '';
    adminUsers.value = await api.getAdminUsers(supportSearch.value);
  } catch (err) {
    supportError.value = err.message || 'Could not load client logins.';
  }
}

async function issuePasswordReset(user) {
  if (!user?.email || resetBusyUserId.value) return;
  resetBusyUserId.value = user.id;
  supportError.value = '';
  try {
    const result = await api.createAdminPasswordReset(user.id);
    const appBasePath = window.location.pathname.toLowerCase().includes('/tunza') ? '/tunza/' : '/';
    resetLinkModal.value = {
      isOpen: true,
      user: result.user || user,
      url: `${window.location.origin}${appBasePath}#/reset-password?token=${encodeURIComponent(result.token)}`,
      expiresAt: result.expires_at
    };
    resetLinkCopied.value = false;
  } catch (err) {
    supportError.value = err.message || 'Could not create a reset link.';
  } finally {
    resetBusyUserId.value = '';
  }
}

async function copyResetLink() {
  try {
    await navigator.clipboard.writeText(resetLinkModal.value.url);
    resetLinkCopied.value = true;
  } catch (_) {
    supportError.value = 'Clipboard access was blocked. Select and copy the reset link manually.';
  }
}

function closeResetLink() {
  resetLinkModal.value = { isOpen: false, user: null, url: '', expiresAt: '' };
  resetLinkCopied.value = false;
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

<template>
  <div
    class="min-h-screen flex font-sans transition-colors duration-300"
    :style="{
      backgroundColor: 'var(--bg-app, #faf8f3)',
      color: 'var(--ink, #12233a)'
    }"
    @click="handleGlobalClick"
  >
    <!-- LEFT SIDEBAR -->
    <div v-if="mobileMenuOpen" class="fixed inset-0 bg-black/40 z-30 md:hidden" @click="mobileMenuOpen = false"></div>
    <aside
      class="w-72 md:w-64 flex-shrink-0 border-r flex flex-col justify-between p-4 h-screen transition-transform duration-200 z-40 fixed md:sticky top-0 left-0 overflow-y-auto"
      :class="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'"
      :style="{
        backgroundColor: 'var(--bg-sidebar, #0c2438)',
        borderColor: 'var(--line, rgba(255,255,255,0.1))',
        color: 'var(--sidebar-ink, #d8e8f0)'
      }"
    >
      <!-- Top Brand & Household Info -->
      <div class="space-y-6">
        <div class="flex items-center space-x-3 px-2 pt-2">
          <div
            class="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shadow-lg border"
            :style="{
              background: 'linear-gradient(135deg, var(--teal, #1d8f76) 0%, var(--accent-primary, #7c5cf5) 100%)',
              borderColor: 'var(--sidebar-accent, #1d8f76)'
            }"
          >
            <img v-if="brandLogo" :src="brandLogo" alt="Household logo" class="w-full h-full rounded-2xl object-cover" />
            <span v-else>{{ brandEmoji }}</span>
          </div>
          <div>
            <div class="flex items-center space-x-1.5">
              <h1 class="font-black text-base tracking-tight text-white">Tunza</h1>
              <span class="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Curator
              </span>
            </div>
            <p class="text-[11px] opacity-75 truncate max-w-[140px]" :style="{ color: 'var(--sidebar-ink-soft, #789ab0)' }">
              {{ billingForm.household_name || 'Family Sanctuary' }}
            </p>
          </div>
        </div>

        <!-- Primary Action: Add Video -->
        <button
          @click="handleAddVideoClick"
          class="w-full py-2.5 px-4 rounded-xl text-xs font-bold shadow-lg transition-all flex items-center justify-center space-x-2 text-white active:scale-95"
          :style="{
            backgroundColor: 'var(--accent-primary, #1d8f76)',
            boxShadow: '0 8px 20px var(--accent-glow, rgba(29,143,118,0.3))'
          }"
        >
          <Plus class="w-4 h-4" />
          <span>Add New Video</span>
        </button>

        <!-- Main Navigation Links -->
        <nav class="space-y-1 text-xs font-semibold">
          <button
            @click="activeViewTab = 'library'"
            :class="[
              'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition',
              activeViewTab === 'library' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-80 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'library' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <div class="flex items-center space-x-2.5"><span>🎬</span><span>Library</span></div>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/15">{{ videos.length }}</span>
          </button>

          <button
            @click="activeViewTab = 'profiles'"
            :class="[
              'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition',
              activeViewTab === 'profiles' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-80 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'profiles' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <div class="flex items-center space-x-2.5"><span>👥</span><span>Profiles</span></div>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/15">{{ profiles.length }}</span>
          </button>

          <button
            @click="openNotificationsTab"
            :class="[
              'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition',
              activeViewTab === 'notifications' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-80 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'notifications' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <div class="flex items-center space-x-2.5"><span>🔔</span><span>Notifications</span></div>
            <span v-if="notifications.length" class="px-2 py-0.5 rounded-full text-[10px] bg-rose-500/30 text-rose-200 font-bold">{{ notifications.length }}</span>
            <span v-else class="px-2 py-0.5 rounded-full text-[10px] bg-white/15">0</span>
          </button>

          <div class="pt-3 pb-1 px-2 text-[10px] font-bold uppercase tracking-wider opacity-60">Manage</div>

          <button
            @click="openReportsTab"
            :class="[
              'w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl transition',
              activeViewTab === 'reports' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-80 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'reports' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <span>📊</span><span>Reports</span>
          </button>

          <button
            @click="openScreenTimeTab"
            :class="[
              'w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl transition',
              activeViewTab === 'screentime' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-80 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'screentime' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <span>⏱️</span><span>Screen time</span>
          </button>

          <button
            @click="showKidPreview"
            class="w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl transition opacity-80 hover:opacity-100 hover:bg-white/5"
          >
            <span>👁️</span><span>View as a kid</span>
          </button>

          <router-link to="/adult" class="w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl transition opacity-80 hover:opacity-100 hover:bg-white/5" @click="mobileMenuOpen = false">
            <span>▶️</span><span>Watch Mode</span>
          </router-link>

          <router-link to="/kids" class="w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl transition opacity-80 hover:opacity-100 hover:bg-white/5" @click="mobileMenuOpen = false">
            <span>🦁</span><span>Tunza Kids App</span>
          </router-link>

          <button v-if="false"
            @click="activeViewTab = 'pools'"
            :class="[
              'w-full flex items-center justify-between px-3.5 py-2 rounded-xl transition',
              activeViewTab === 'pools' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-75 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'pools' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <div class="flex items-center space-x-2.5"><span>📂</span><span>Pools</span></div>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/15">{{ pools.length }}</span>
          </button>

          <button
            @click="activeViewTab = 'categories'"
            :class="[
              'w-full flex items-center justify-between px-3.5 py-2 rounded-xl transition',
              activeViewTab === 'categories' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-75 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'categories' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <div class="flex items-center space-x-2.5"><span>🏷️</span><span>Categories</span></div>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/15">{{ categories.length }}</span>
          </button>

          <button
            @click="openBillingTab"
            :class="[
              'w-full flex items-center justify-between px-3.5 py-2 rounded-xl transition',
              activeViewTab === 'billing' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-75 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'billing' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <div class="flex items-center space-x-2.5"><span>💳</span><span>Billing</span></div>
            <span v-if="authStore.isPremium" class="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/20 text-emerald-300">Active</span>
            <span v-else class="px-1.5 py-0.5 rounded text-[9px] bg-amber-500/20 text-amber-300">Free</span>
          </button>

          <button
            @click="openSettingsTab"
            :class="[
              'w-full flex items-center justify-between px-3.5 py-2 rounded-xl transition',
              activeViewTab === 'settings' ? 'bg-white/15 text-white font-bold shadow-sm' : 'opacity-75 hover:opacity-100 hover:bg-white/5'
            ]"
            :style="activeViewTab === 'settings' ? { borderLeft: '3px solid var(--sidebar-accent, #1d8f76)' } : {}"
          >
            <div class="flex items-center space-x-2.5"><span>⚙️</span><span>Settings</span></div>
          </button>

          <router-link v-if="authStore.canAccessAdmin" to="/admin" class="w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl text-amber-300 transition hover:bg-white/5" @click="mobileMenuOpen = false">
            <span>👑</span><span>Admin Console</span>
          </router-link>
        </nav>
      </div>

      <!-- Bottom Tools & Profile Switcher -->
      <div class="space-y-3 pt-4 border-t" :style="{ borderColor: 'var(--line, rgba(255,255,255,0.1))' }">
        <!-- Active Parent Profile & Lock -->
        <div class="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/10">
          <div class="flex items-center space-x-2">
            <div
              class="w-8 h-8 rounded-lg flex items-center justify-center text-base border"
              :style="{
                backgroundColor: 'var(--sidebar-active, rgba(29,143,118,0.2))',
                borderColor: 'var(--sidebar-accent, #1d8f76)'
              }"
            >
              {{ activeProfile?.avatar || '👨‍💻' }}
            </div>
            <div class="leading-none">
              <span class="text-xs font-bold block text-white">{{ activeProfile?.name || 'Parent' }}</span>
              <span class="text-[10px] opacity-70" :style="{ color: 'var(--sidebar-ink-soft, #789ab0)' }">Curator Active</span>
            </div>
          </div>
          <button
            @click="logoutToProfiles"
            class="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition text-white"
            title="Lock & Switch Profile"
          >
            <LogOut class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>

    <!-- MAIN WORKSPACE -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Top Search & Quick Stats Bar -->
      <header
        class="sticky top-0 z-20 backdrop-blur-md px-4 md:px-6 py-3.5 border-b flex items-center justify-between gap-3 transition-colors duration-300"
        :style="{
          backgroundColor: 'var(--card, #ffffff)',
          borderColor: 'var(--line, #e2e8f0)',
          color: 'var(--ink, #12233a)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }"
      >
        <div class="flex items-center gap-3 flex-1 min-w-0 max-w-lg">
          <button class="md:hidden p-2 -ml-1 rounded-lg border" :style="{ borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }" @click="mobileMenuOpen = !mobileMenuOpen" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
          <div class="relative w-full min-w-0">
            <Search
              class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              :style="{ color: 'var(--ink-soft, #64748b)' }"
            />
            <input
              v-model="searchQuery"
              type="text"
              aria-label="Search videos"
              placeholder="Quick search videos by title, author, or tag..."
              class="w-full rounded-xl pl-10 pr-3 py-2 text-xs outline-none border transition-all"
              :style="{
                backgroundColor: 'var(--paper, #f8fafc)',
                borderColor: 'var(--line, #cbd5e1)',
                color: 'var(--ink, #0f172a)'
              }"
            />
          </div>
        </div>

        <div class="hidden sm:flex items-center space-x-3 shrink-0">
          <div
            v-if="!authStore.isPremium"
            class="flex items-center space-x-2 px-3 py-1.5 rounded-full border text-xs"
            :style="{
              backgroundColor: 'var(--accent-soft, rgba(201,138,44,0.1))',
              borderColor: 'var(--amber, #c98a2c)'
            }"
          >
            <span class="font-semibold" :style="{ color: 'var(--ink, #12233a)' }">Free Plan ({{ videos.length }}/25 videos)</span>
            <button @click="authStore.openUpgradeSheet('channels')" class="text-teal-600 font-bold hover:underline">
              Upgrade
            </button>
          </div>
          <button
            @click="loadAllData"
            class="p-2 rounded-xl border transition hover:opacity-80"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
            title="Refresh Data"
          >
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin text-teal-600" />
            <span v-else class="text-xs">🔄</span>
          </button>
        </div>
      </header>

      <!-- Main Section Area -->
      <main class="p-6 sm:p-8 flex-1 overflow-y-auto">
        <!-- VIEW 1: VIDEO LIBRARY -->
        <div v-if="activeViewTab === 'library'" class="space-y-6">
          <!-- Fast Add Bar -->
          <div class="rounded-2xl border p-4 shadow-sm" :style="{ backgroundColor: 'var(--card, #ffffff)', borderColor: 'var(--line, #e2e8f0)' }">
            <div class="flex flex-col sm:flex-row gap-3 sm:items-center">
              <div class="flex-1">
                <label for="quick-add-input" class="block text-[11px] font-bold uppercase tracking-wider mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Quick add a safe video</label>
                <div class="flex gap-2">
                  <input
                    id="quick-add-input"
                    v-model="quickAddInput"
                    type="url"
                    inputmode="url"
                    placeholder="Paste a YouTube, Vimeo, or TikTok link…"
                    class="flex-1 rounded-xl px-3.5 py-2.5 text-sm border outline-none transition"
                    :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
                    @keydown.enter.prevent="openAddVideoWithUrl(quickAddInput); quickAddInput = ''"
                  />
                  <button
                    type="button"
                    @click="openAddVideoWithUrl(quickAddInput); quickAddInput = ''"
                    class="px-4 py-2.5 rounded-xl text-sm font-bold text-white shadow-sm active:scale-95 transition"
                    :style="{ backgroundColor: 'var(--accent-primary, #1d8f76)' }"
                  >
                    Add
                  </button>
                </div>
              </div>
              <div class="text-[11px] sm:max-w-[220px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Paste a link, review details, then add simple tags so the right children can find it.
              </div>
            </div>
          </div>

          <!-- Filter Controls: Autocomplete Dropdowns for Pools and Categories -->
          <div class="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
            <div class="flex flex-wrap items-center gap-2.5">
              <!-- POOL DROPDOWN SELECTOR -->
              <div v-if="false" class="relative" ref="poolDropdownRef">
                <button
                  type="button"
                  @click.stop="togglePoolDropdown"
                  class="px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center space-x-2 transition shadow-sm hover:shadow"
                  :style="{
                    backgroundColor: 'var(--card, #ffffff)',
                    borderColor: isPoolDropdownOpen ? 'var(--accent-primary, #1d8f76)' : 'var(--line, #e2e8f0)',
                    color: 'var(--ink, #12233a)'
                  }"
                >
                  <span>📂</span>
                  <span class="font-bold">{{ currentPoolLabel }}</span>
                  <span
                    class="px-1.5 py-0.5 rounded-full text-[10px]"
                    :style="{
                      backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                      color: 'var(--teal, #1d8f76)'
                    }"
                  >
                    {{ currentPoolCount }}
                  </span>
                  <ChevronDown class="w-3.5 h-3.5 opacity-60 ml-1 transition-transform" :class="{ 'rotate-180': isPoolDropdownOpen }" />
                </button>

                <!-- Pool Dropdown Popover (Showing max 6 items with scroll) -->
                <div
                  v-if="isPoolDropdownOpen"
                  @click.stop
                  class="absolute left-0 mt-1.5 w-64 rounded-2xl border shadow-2xl z-40 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                  :style="{
                    backgroundColor: 'var(--card, #ffffff)',
                    borderColor: 'var(--line, #e2e8f0)',
                    color: 'var(--ink, #12233a)'
                  }"
                >
                  <!-- Autocomplete Search Input -->
                  <div class="p-2 border-b" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
                    <div class="relative">
                      <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
                      <input
                        v-model="poolSearchTerm"
                        type="text"
                        aria-label="Search pools"
                        placeholder="Search pools..."
                        class="w-full rounded-lg pl-8 pr-2.5 py-1.5 text-xs outline-none border transition"
                        :style="{
                          backgroundColor: 'var(--paper, #f8fafc)',
                          borderColor: 'var(--line, #cbd5e1)',
                          color: 'var(--ink, #12233a)'
                        }"
                      />
                    </div>
                  </div>

                  <!-- Options List (Max 6 visible at a time) -->
                  <div class="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                    <!-- All Pools Option -->
                    <button
                      type="button"
                      @click="selectPool('all')"
                      :class="[
                        'w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold text-left transition',
                        selectedPoolFilter === 'all' ? 'font-bold' : 'hover:opacity-80'
                      ]"
                      :style="{
                        backgroundColor: selectedPoolFilter === 'all' ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'transparent',
                        color: selectedPoolFilter === 'all' ? 'var(--teal, #1d8f76)' : 'var(--ink, #12233a)'
                      }"
                    >
                      <div class="flex items-center space-x-2">
                        <span>🌟</span>
                        <span>All Pools</span>
                      </div>
                      <span class="text-[10px] opacity-75 font-mono">({{ videos.length }})</span>
                    </button>

                    <!-- Individual Pools -->
                    <button
                      v-for="pool in filteredPoolOptions"
                      :key="pool.id"
                      type="button"
                      @click="selectPool(pool.id)"
                      :class="[
                        'w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold text-left transition',
                        selectedPoolFilter === pool.id ? 'font-bold' : 'hover:opacity-80'
                      ]"
                      :style="{
                        backgroundColor: selectedPoolFilter === pool.id ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'transparent',
                        color: selectedPoolFilter === pool.id ? 'var(--teal, #1d8f76)' : 'var(--ink, #12233a)'
                      }"
                    >
                      <div class="flex items-center space-x-2 min-w-0 pr-2">
                        <span>{{ pool.is_shared ? '🌍' : pool.is_personal ? '🔒' : '📁' }}</span>
                        <span class="truncate">{{ pool.name }}</span>
                      </div>
                      <span class="text-[10px] opacity-75 font-mono">({{ pool.video_count || 0 }})</span>
                    </button>

                    <div v-if="filteredPoolOptions.length === 0 && poolSearchTerm" class="p-3 text-center text-xs opacity-60">
                      No matching pools
                    </div>
                  </div>
                </div>
              </div>

              <!-- CATEGORY DROPDOWN SELECTOR -->
              <div class="relative" ref="categoryDropdownRef">
                <button
                  type="button"
                  @click.stop="toggleCategoryDropdown"
                  class="px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center space-x-2 transition shadow-sm hover:shadow"
                  :style="{
                    backgroundColor: 'var(--card, #ffffff)',
                    borderColor: isCategoryDropdownOpen ? 'var(--accent-primary, #1d8f76)' : 'var(--line, #e2e8f0)',
                    color: 'var(--ink, #12233a)'
                  }"
                >
                  <span>{{ currentCategoryIcon }}</span>
                  <span class="font-bold">{{ currentCategoryLabel }}</span>
                  <span
                    class="px-1.5 py-0.5 rounded-full text-[10px]"
                    :style="{
                      backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                      color: 'var(--teal, #1d8f76)'
                    }"
                  >
                    {{ currentCategoryCount }}
                  </span>
                  <ChevronDown class="w-3.5 h-3.5 opacity-60 ml-1 transition-transform" :class="{ 'rotate-180': isCategoryDropdownOpen }" />
                </button>

                <!-- Category Dropdown Popover (Showing max 6 items with scroll) -->
                <div
                  v-if="isCategoryDropdownOpen"
                  @click.stop
                  class="absolute left-0 mt-1.5 w-64 rounded-2xl border shadow-2xl z-40 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                  :style="{
                    backgroundColor: 'var(--card, #ffffff)',
                    borderColor: 'var(--line, #e2e8f0)',
                    color: 'var(--ink, #12233a)'
                  }"
                >
                  <!-- Autocomplete Search Input -->
                  <div class="p-2 border-b" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
                    <div class="relative">
                      <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
                      <input
                        v-model="categorySearchTerm"
                        type="text"
                        aria-label="Search categories"
                        placeholder="Search categories..."
                        class="w-full rounded-lg pl-8 pr-2.5 py-1.5 text-xs outline-none border transition"
                        :style="{
                          backgroundColor: 'var(--paper, #f8fafc)',
                          borderColor: 'var(--line, #cbd5e1)',
                          color: 'var(--ink, #12233a)'
                        }"
                      />
                    </div>
                  </div>

                  <!-- Options List (Max 6 visible at a time) -->
                  <div class="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                    <!-- All Categories Option -->
                    <button
                      type="button"
                      @click="selectCategory('all')"
                      :class="[
                        'w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold text-left transition',
                        selectedCategory === 'all' ? 'font-bold' : 'hover:opacity-80'
                      ]"
                      :style="{
                        backgroundColor: selectedCategory === 'all' ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'transparent',
                        color: selectedCategory === 'all' ? 'var(--teal, #1d8f76)' : 'var(--ink, #12233a)'
                      }"
                    >
                      <div class="flex items-center space-x-2">
                        <span>🏷️</span>
                        <span>All Categories</span>
                      </div>
                      <span class="text-[10px] opacity-75 font-mono">({{ videos.length }})</span>
                    </button>

                    <!-- Individual Categories -->
                    <button
                      v-for="cat in filteredCategoryOptions"
                      :key="cat.id"
                      type="button"
                      @click="selectCategory(cat.slug || cat.id)"
                      :class="[
                        'w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold text-left transition',
                        selectedCategory === (cat.slug || cat.id) ? 'font-bold' : 'hover:opacity-80'
                      ]"
                      :style="{
                        backgroundColor: selectedCategory === (cat.slug || cat.id) ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'transparent',
                        color: selectedCategory === (cat.slug || cat.id) ? 'var(--teal, #1d8f76)' : 'var(--ink, #12233a)'
                      }"
                    >
                      <div class="flex items-center space-x-2 min-w-0 pr-2">
                        <span>{{ cat.icon || '🏷️' }}</span>
                        <span class="truncate">{{ cat.name }}</span>
                      </div>
                      <span class="text-[10px] opacity-75 font-mono">({{ cat.video_count || 0 }})</span>
                    </button>

                    <div v-if="filteredCategoryOptions.length === 0 && categorySearchTerm" class="p-3 text-center text-xs opacity-60">
                      No matching categories
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Quick Action: Manage Categories Link -->
            <button
              @click="activeViewTab = 'categories'"
              class="text-xs font-bold transition flex items-center space-x-1.5 self-end sm:self-center"
              :style="{ color: 'var(--teal, #1d8f76)' }"
            >
              <span>🏷️</span>
              <span>Manage Categories →</span>
            </button>
          </div>

          <!-- Video Cards Grid -->
          <div v-if="loading" class="flex justify-center py-24">
            <Loader2 class="w-8 h-8 animate-spin" :style="{ color: 'var(--teal, #1d8f76)' }" />
          </div>

          <!-- Empty / First-run State -->
          <div
            v-else-if="filteredVideos.length === 0"
            class="py-12 px-6 sm:px-8 rounded-3xl border max-w-3xl mx-auto shadow-sm transition-colors"
            :style="{
              backgroundColor: 'var(--card, #ffffff)',
              borderColor: 'var(--line, #e2e8f0)',
              color: 'var(--ink, #12233a)'
            }"
          >
            <template v-if="videos.length === 0 && !searchQuery && selectedPoolFilter === 'all' && selectedCategory === 'all'">
              <div class="text-center mb-8">
                <div class="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-4 border"
                  :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)' }">🎬</div>
                <h4 class="text-xl font-bold mb-1">Set up your family library</h4>
                <p class="text-sm max-w-md mx-auto" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  Add a few approved videos and your child gets a safe, calm feed — no algorithm, no surprises.
                </p>
              </div>
              <div class="grid sm:grid-cols-3 gap-3 text-left">
                <div class="rounded-2xl border p-4" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)' }">
                  <div class="text-xs font-bold mb-1" :style="{ color: profiles.some(p => p.type === 'child') ? 'var(--teal, #1d8f76)' : 'var(--ink-soft, #64748b)' }">
                    {{ profiles.some(p => p.type === 'child') ? '✓' : '1' }} Child profile
                  </div>
                  <p class="text-xs mb-3" :style="{ color: 'var(--ink-soft, #64748b)' }">Create a profile so each child gets their own safe stream.</p>
                  <button type="button" @click="activeViewTab = 'profiles'" class="text-xs font-bold underline" :style="{ color: 'var(--teal, #1d8f76)' }">Manage profiles</button>
                </div>
                <div class="rounded-2xl border p-4" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)' }">
                  <div class="text-xs font-bold mb-1" :style="{ color: 'var(--teal, #1d8f76)' }">2 Tags and age</div>
                  <p class="text-xs mb-3" :style="{ color: 'var(--ink-soft, #64748b)' }">Simple video tags and each child’s age settings shape their stream.</p>
                </div>
                <div class="rounded-2xl border p-4" :style="{ borderColor: 'var(--teal, #1d8f76)', backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.08))' }">
                  <div class="text-xs font-bold mb-1" :style="{ color: 'var(--teal, #1d8f76)' }">3 Add first video</div>
                  <p class="text-xs mb-3" :style="{ color: 'var(--ink-soft, #64748b)' }">Paste any YouTube/Vimeo/TikTok link. You review before it goes live.</p>
                  <button type="button" @click="handleAddVideoClick" class="text-xs font-bold underline" :style="{ color: 'var(--teal, #1d8f76)' }">Add a video</button>
                </div>
              </div>
            </template>
            <template v-else>
              <div class="text-center">
                <div class="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-4 border"
                  :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)' }">🎬</div>
                <h4 class="text-lg font-bold mb-1">No videos found in this view</h4>
                <p class="text-xs mb-6 max-w-sm mx-auto" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  Try adjusting your filters or search query.
                </p>
                <div class="flex items-center justify-center space-x-3">
                  <button @click="resetFilters" class="px-4 py-2 text-xs font-semibold rounded-xl border transition hover:opacity-80"
                    :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }">Reset Filters</button>
                  <button @click="handleAddVideoClick" class="px-5 py-2.5 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center space-x-1.5 active:scale-95"
                    :style="{ backgroundColor: 'var(--accent-primary, #1d8f76)', boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))' }">
                    <Plus class="w-4 h-4" /><span>Add Video</span>
                  </button>
                </div>
              </div>
            </template>
          </div>

          <!-- Video Cards Grid -->
          <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            <div
              v-for="video in filteredVideos"
              :key="video.id"
              class="rounded-2xl overflow-hidden border transition flex flex-col group shadow-sm hover:shadow-xl hover:-translate-y-1 duration-200"
              :style="{
                backgroundColor: 'var(--card, #ffffff)',
                borderColor: 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <!-- Thumbnail & Platform -->
              <div class="relative aspect-video bg-black overflow-hidden cursor-pointer" @click="playVideo(video)">
                <img
                  :src="video.thumbnail"
                  :alt="video.title"
                  class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <span class="absolute top-2 left-2 px-2 py-0.5 bg-black/75 rounded text-[10px] font-mono text-white backdrop-blur-xs">
                  {{ video.platform?.toUpperCase() }}
                </span>
                <span v-if="video.duration" class="absolute bottom-2 right-2 px-2 py-0.5 bg-black/80 rounded text-[11px] font-mono text-white backdrop-blur-xs">
                  {{ video.duration }}
                </span>
                <div class="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                  <div
                    class="w-10 h-10 rounded-full text-white flex items-center justify-center shadow-lg"
                    :style="{ backgroundColor: 'var(--accent-primary, #1d8f76)' }"
                  >
                    <Play class="w-5 h-5 ml-0.5" />
                  </div>
                </div>
              </div>

              <!-- Video Details -->
              <div class="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h4 class="text-sm font-bold line-clamp-2 mb-1 group-hover:text-teal-600 transition" :style="{ color: 'var(--ink, #12233a)' }">
                    {{ video.title }}
                  </h4>
                  <p class="text-xs mb-2.5 truncate" :style="{ color: 'var(--ink-soft, #64748b)' }">By {{ video.author || 'Curator' }}</p>

                  <!-- Assigned Pools & Categories -->
                  <div class="flex flex-wrap gap-1 mb-2">
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-bold border"
                      :style="{
                        backgroundColor: video.target_audience === 'adult' ? 'rgba(99,102,241,0.12)' : video.target_audience === 'kid' ? 'rgba(16,185,129,0.12)' : 'var(--paper, #f8fafc)',
                        color: video.target_audience === 'adult' ? '#4f46e5' : video.target_audience === 'kid' ? '#059669' : 'var(--ink-soft, #64748b)',
                        borderColor: 'var(--line, #e2e8f0)'
                      }"
                    >
                      {{ video.target_audience === 'adult' ? '🛡️ Parent' : video.target_audience === 'kid' ? '🧒 Kid' : '🌍 Shared' }}
                    </span>
                    <span
                      v-for="p in video.pools"
                      :key="p.id"
                      class="px-2 py-0.5 rounded text-[10px] font-semibold border"
                      :style="{
                        backgroundColor: p.is_shared ? 'rgba(16, 185, 129, 0.12)' : 'var(--accent-soft, rgba(29,143,118,0.12))',
                        color: p.is_shared ? '#059669' : 'var(--teal, #1d8f76)',
                        borderColor: p.is_shared ? 'rgba(16, 185, 129, 0.3)' : 'var(--line, #e2e8f0)'
                      }"
                    >
                      {{ p.name }}
                    </span>
                    <span
                      v-for="tag in (video.category_tags || [])"
                      :key="tag"
                      class="px-2 py-0.5 rounded text-[10px] font-medium border"
                      :style="{
                        backgroundColor: 'var(--paper, #f8fafc)',
                        borderColor: 'var(--line, #e2e8f0)',
                        color: 'var(--ink-soft, #64748b)'
                      }"
                    >
                      #{{ tag }}
                    </span>
                  </div>
                </div>

                <!-- Card Actions -->
                <div class="mt-3 pt-2.5 border-t flex items-center justify-between" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
                  <button
                    @click="playVideo(video)"
                    class="text-xs font-bold flex items-center space-x-1 transition hover:opacity-80"
                    :style="{ color: 'var(--teal, #1d8f76)' }"
                  >
                    <Play class="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  <div class="flex items-center space-x-1">
                    <button
                      @click="shareVideo(video)"
                      class="p-1.5 rounded transition hover:opacity-75"
                      :style="{ color: 'var(--ink-soft, #64748b)' }"
                      title="Share Tunza link"
                    >
                      <Share2 class="w-3.5 h-3.5" />
                    </button>
                    <button
                      @click="openEditVideo(video)"
                      class="p-1.5 rounded transition hover:opacity-75"
                      :style="{ color: 'var(--ink-soft, #64748b)' }"
                      title="Edit video"
                    >
                      <Pencil class="w-3.5 h-3.5" />
                    </button>
                    <button
                      @click="deleteVideo(video)"
                      class="p-1.5 text-rose-500 hover:text-rose-600 rounded transition"
                      title="Delete video"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- VIEW 2: CATEGORIES CRUD MANAGEMENT (NEW) -->
        <div v-else-if="activeViewTab === 'categories'" class="space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 class="text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">
                🏷️ Content Categories &amp; Curriculum Tags
              </h3>
              <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Create custom taxonomy tags tailored to CBC subjects, hobbies, bedtime routines, and age brackets
              </p>
            </div>
            <button
              @click="openCreateCategory"
              class="px-4 py-2 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center space-x-1.5 active:scale-95"
              :style="{
                backgroundColor: 'var(--accent-primary, #1d8f76)',
                boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
              }"
            >
              <Plus class="w-3.5 h-3.5" />
              <span>Add New Category</span>
            </button>
          </div>

          <!-- Category Cards Grid -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div
              v-for="cat in categories"
              :key="cat.id"
              class="rounded-2xl border p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition duration-200"
              :style="{
                backgroundColor: 'var(--card, #ffffff)',
                borderColor: 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <div>
                <div class="flex items-center justify-between mb-3">
                  <div class="flex items-center space-x-2.5">
                    <span class="text-2xl">{{ cat.icon || '🏷️' }}</span>
                    <div>
                      <h4 class="text-base font-bold" :style="{ color: 'var(--ink, #12233a)' }">
                        {{ cat.name }}
                      </h4>
                      <span class="text-[11px] font-mono" :style="{ color: 'var(--ink-soft, #64748b)' }">
                        #{{ cat.slug }}
                      </span>
                    </div>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                    :style="{
                      backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                      color: 'var(--teal, #1d8f76)',
                      borderColor: 'var(--line, #e2e8f0)'
                    }"
                  >
                    {{ cat.video_count || 0 }} videos
                  </span>
                </div>

                <p class="text-xs mb-4 line-clamp-2" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  {{ cat.description || 'Custom category tag for family curation.' }}
                </p>

                <div class="flex items-center space-x-2 mb-2">
                  <span
                    class="px-2 py-0.5 rounded-lg text-[10px] font-semibold border"
                    :style="{
                      backgroundColor: 'var(--paper, #f8fafc)',
                      borderColor: 'var(--line, #e2e8f0)',
                      color: 'var(--ink, #12233a)'
                    }"
                  >
                    Age: {{ cat.age_band || 'all' }}
                  </span>
                  <span
                    v-if="cat.is_system"
                    class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-purple-500/10 text-purple-600 border border-purple-500/20"
                  >
                    Core System
                  </span>
                  <span
                    v-else
                    class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                  >
                    Custom Tag
                  </span>
                </div>
              </div>

              <!-- Card Bottom Actions -->
              <div class="pt-3.5 border-t flex items-center justify-between" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
                <button
                  @click="filterByThisCategory(cat.slug || cat.id)"
                  class="text-xs font-bold transition hover:underline"
                  :style="{ color: 'var(--teal, #1d8f76)' }"
                >
                  View Videos →
                </button>
                <div class="flex items-center space-x-1">
                  <button
                    @click="openEditCategory(cat)"
                    class="p-1.5 rounded text-xs font-semibold flex items-center space-x-1 border transition hover:opacity-80"
                    :style="{
                      backgroundColor: 'var(--paper, #f8fafc)',
                      borderColor: 'var(--line, #e2e8f0)',
                      color: 'var(--ink, #12233a)'
                    }"
                    title="Edit category"
                  >
                    <Pencil class="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    @click="deleteCategory(cat)"
                    class="p-1.5 text-rose-600 hover:text-rose-700 rounded text-xs font-semibold flex items-center space-x-1 border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 transition"
                    title="Delete category"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- VIEW 3: MANAGE POOLS -->
        <div v-else-if="false && activeViewTab === 'pools'" class="space-y-6">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">
                Household Video Pools
              </h3>
              <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Organize safe video streams calibrated for each child's age band
              </p>
            </div>
            <button
              @click="openCreatePool"
              class="px-4 py-2 text-white text-xs font-bold rounded-xl shadow transition flex items-center space-x-1.5 active:scale-95"
              :style="{
                backgroundColor: 'var(--accent-primary, #1d8f76)',
                boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
              }"
            >
              <Plus class="w-3.5 h-3.5" />
              <span>Create New Pool</span>
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div
              v-for="pool in pools"
              :key="pool.id"
              class="rounded-2xl border p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
              :style="{
                backgroundColor: 'var(--card, #ffffff)',
                borderColor: 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <div>
                <div class="flex items-center justify-between mb-2">
                  <span
                    class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border"
                    :style="{
                      backgroundColor: pool.is_shared ? 'rgba(16, 185, 129, 0.12)' : pool.is_personal ? 'rgba(201, 138, 44, 0.12)' : 'var(--accent-soft, rgba(29,143,118,0.12))',
                      color: pool.is_shared ? '#059669' : pool.is_personal ? '#b45309' : 'var(--teal, #1d8f76)',
                      borderColor: 'var(--line, #e2e8f0)'
                    }"
                  >
                    {{ pool.is_shared ? 'Shared Pool' : pool.is_personal ? 'Private Playlist' : 'Age Band Pool' }}
                  </span>
                  <span class="text-xs font-mono" :style="{ color: 'var(--ink-soft, #64748b)' }">
                    {{ pool.video_count || 0 }} videos
                  </span>
                </div>
                <h4 class="text-base font-bold mb-1" :style="{ color: 'var(--ink, #12233a)' }">
                  {{ pool.name }}
                </h4>
                <p class="text-xs mb-4" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  {{ pool.description || 'No description provided.' }}
                </p>

                <!-- Assigned Profiles -->
                <div class="mb-4">
                  <span class="text-[11px] font-semibold uppercase tracking-wider block mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">
                    Assigned Viewers
                  </span>
                  <div class="flex flex-wrap gap-1.5">
                    <span
                      v-for="prof in pool.assigned_profiles"
                      :key="prof.id"
                      class="px-2 py-1 rounded-lg border text-xs flex items-center space-x-1"
                      :style="{
                        backgroundColor: 'var(--paper, #f8fafc)',
                        borderColor: 'var(--line, #e2e8f0)',
                        color: 'var(--ink, #12233a)'
                      }"
                    >
                      <span>{{ prof.avatar }}</span>
                      <span>{{ prof.name }}</span>
                    </span>
                    <span v-if="!pool.assigned_profiles || pool.assigned_profiles.length === 0" class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
                      All Household
                    </span>
                  </div>
                </div>
              </div>

              <div class="pt-3 border-t flex items-center justify-between" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
                <button
                  @click="filterByThisPool(pool.id)"
                  class="text-xs font-bold hover:underline"
                  :style="{ color: 'var(--teal, #1d8f76)' }"
                >
                  View Videos →
                </button>
                <div class="flex items-center space-x-1">
                  <button
                    @click="openEditPool(pool)"
                    class="p-1.5 rounded border transition hover:opacity-80 text-xs flex items-center space-x-1"
                    :style="{
                      backgroundColor: 'var(--paper, #f8fafc)',
                      borderColor: 'var(--line, #e2e8f0)',
                      color: 'var(--ink, #12233a)'
                    }"
                    title="Edit pool"
                  >
                    <Pencil class="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    v-if="!pool.is_shared"
                    @click="deletePool(pool)"
                    class="p-1.5 text-rose-500 hover:text-rose-600 rounded border border-rose-500/20 bg-rose-500/5 transition text-xs flex items-center space-x-1"
                    title="Delete pool"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- VIEW 4: HOUSEHOLD PROFILES -->
        <div v-else-if="activeViewTab === 'profiles'" class="space-y-6">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">
                Family Profiles
              </h3>
              <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Configure child age brackets and parent guardian PIN protections
              </p>
            </div>
            <button
              @click="openCreateProfile"
              class="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold shadow transition active:scale-95"
              :style="{
                backgroundColor: 'var(--accent-primary, #1d8f76)',
                boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
              }"
            >
              <Plus class="w-3.5 h-3.5" />
              <span>Add Family Profile</span>
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div
              v-for="p in profiles"
              :key="p.id"
              class="rounded-2xl border p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
              :style="{
                backgroundColor: 'var(--card, #ffffff)',
                borderColor: 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <div>
                <div class="flex items-center space-x-3 mb-3">
                  <div
                    class="w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shadow-sm"
                    :style="{
                      backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                      borderColor: 'var(--teal, #1d8f76)'
                    }"
                  >
                    {{ p.avatar }}
                  </div>
                  <div>
                    <h4 class="text-base font-bold flex items-center space-x-1.5" :style="{ color: 'var(--ink, #12233a)' }">
                      <span>{{ p.name }}</span>
                      <span v-if="p.status === 'dormant_locked'" class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-600 border border-rose-500/30">
                        🔒 Dormant
                      </span>
                    </h4>
                    <div class="flex flex-wrap gap-1 mt-1">
                      <span v-if="p.role === 'primary_owner'" class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 border border-amber-500/30">
                        👑 Account Owner
                      </span>
                      <span v-else-if="p.role === 'secondary_guardian'" class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-700 border border-purple-500/30">
                        🛡️ Co-Guardian
                      </span>
                      <span v-else class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-700">
                        Child ({{ p.age_band || 'any' }} yrs)
                      </span>
                    </div>
                  </div>
                </div>

                <div class="space-y-2 text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  <p><strong>Accessible Pools:</strong></p>
                  <div class="flex flex-wrap gap-1">
                    <span
                      v-for="pool in (p.pools || [])"
                      :key="pool.id"
                      class="px-2 py-0.5 rounded border text-[11px]"
                      :style="{
                        backgroundColor: 'var(--paper, #f8fafc)',
                        borderColor: 'var(--line, #e2e8f0)',
                        color: 'var(--ink, #12233a)'
                      }"
                    >
                      {{ pool.name }}
                    </span>
                    <span v-if="!(p.pools || []).length" class="text-[11px] opacity-70">No pools assigned</span>
                  </div>
                  <p v-if="p.notes" class="mt-2 text-[11px] leading-relaxed" :style="{ color: 'var(--ink-soft, #64748b)' }">
                    <strong>Note:</strong> {{ p.notes }}
                  </p>
                </div>
              </div>

              <div class="mt-4 pt-3 border-t flex items-center justify-between text-xs" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
                <span :style="{ color: 'var(--ink-soft, #64748b)' }">{{ p.type === 'adult' ? 'PIN Protected' : 'Safe Kid Stream' }}</span>
                <div class="flex items-center space-x-1">
                  <button
                    v-if="p.type === 'child'"
                    @click="createAccessLinkFor({ profile_id: p.id, profile_name: p.name })"
                    :disabled="accessLinkBusyId === p.id"
                    class="p-1.5 rounded border transition hover:opacity-80 text-xs flex items-center space-x-1 disabled:opacity-50"
                    :style="{ backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))', borderColor: 'var(--teal, #1d8f76)', color: 'var(--teal, #1d8f76)' }"
                    title="Create an access link for this kid"
                  >
                    <span>🔗</span>
                    <span>{{ accessLinkBusyId === p.id ? '…' : 'Link' }}</span>
                  </button>
                  <button
                    @click="openEditProfile(p)"
                    class="p-1.5 rounded border transition hover:opacity-80 text-xs flex items-center space-x-1"
                    :style="{
                      backgroundColor: 'var(--paper, #f8fafc)',
                      borderColor: 'var(--line, #e2e8f0)',
                      color: 'var(--ink, #12233a)'
                    }"
                    title="Edit profile"
                  >
                    <Pencil class="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    v-if="p.id !== 'prof_admin' && p.id !== 'prof_david'"
                    @click="deleteProfile(p)"
                    class="p-1.5 text-rose-500 hover:text-rose-600 rounded border border-rose-500/20 bg-rose-500/5 transition text-xs flex items-center space-x-1"
                    title="Delete profile"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- VIEW 5: SUBSCRIPTION & BILLING -->
        <div v-else-if="activeViewTab === 'billing'" class="space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 class="text-lg font-bold flex items-center space-x-2" :style="{ color: 'var(--ink, #12233a)' }">
                <span>💳</span>
                <span>Household Subscription &amp; Billing</span>
              </h3>
              <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Manage plan tier, M-Pesa statements, and official tax invoices
              </p>
            </div>
            <div class="flex items-center space-x-2">
              <button
                @click="authStore.openUpgradeSheet('channels')"
                class="px-3.5 py-2 rounded-xl text-white text-xs font-bold shadow-lg transition flex items-center space-x-1.5 active:scale-95"
                :style="{
                  backgroundColor: 'var(--accent-primary, #1d8f76)',
                  boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
                }"
              >
                <span>⭐</span>
                <span>{{ authStore.isPremium ? 'Change / Renew Plan' : 'Upgrade to Premium' }}</span>
              </button>
            </div>
          </div>

          <!-- Subscription Card & Billing Form -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div
              class="rounded-2xl border p-5 space-y-4 shadow-sm"
              :style="{
                backgroundColor: 'var(--card, #ffffff)',
                borderColor: 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  Current Plan
                </span>
                <span
                  class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                  :style="{
                    backgroundColor: authStore.subscriptionStatus === 'active' ? 'rgba(16,185,129,0.15)' : 'var(--accent-soft, rgba(29,143,118,0.12))',
                    color: authStore.subscriptionStatus === 'active' ? '#059669' : 'var(--teal, #1d8f76)',
                    borderColor: 'var(--line, #e2e8f0)'
                  }"
                >
                  {{ authStore.subscriptionStatus }}
                </span>
              </div>

              <div>
                <h4 class="text-xl font-black" :style="{ color: 'var(--ink, #12233a)' }">
                  {{ subDetails?.plan?.name || (authStore.isPremium ? 'Tunza Premium Monthly' : 'Free Explorer') }}
                </h4>
                <p class="text-xs mt-1" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  {{ subDetails?.plan?.price_formatted || (authStore.isPremium ? 'KES 600/month' : 'KES 0 Free') }}
                </p>
              </div>

              <div
                class="rounded-xl p-3 border text-xs space-y-1.5"
                :style="{
                  backgroundColor: 'var(--paper, #f8fafc)',
                  borderColor: 'var(--line, #e2e8f0)'
                }"
              >
                <div class="flex justify-between">
                  <span :style="{ color: 'var(--ink-soft, #64748b)' }">Days Remaining:</span>
                  <span class="font-bold" :style="{ color: 'var(--ink, #12233a)' }">
                    {{ subDetails?.subscription?.days_remaining ?? authStore.trialDaysRemaining }} day(s)
                  </span>
                </div>
                <div class="flex justify-between">
                  <span :style="{ color: 'var(--ink-soft, #64748b)' }">Valid Through:</span>
                  <span :style="{ color: 'var(--ink, #12233a)' }">
                    {{ formatSubDate(subDetails?.subscription?.current_period_ends_at || authStore.trialEndsAt) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Household Billing Form -->
            <div
              class="rounded-2xl border p-5 space-y-4 shadow-sm"
              :style="{
                backgroundColor: 'var(--card, #ffffff)',
                borderColor: 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  Billing Information
                </span>
                <span class="text-[10px]" :style="{ color: 'var(--ink-soft, #64748b)' }">Official Receipts</span>
              </div>

              <div class="space-y-3 text-xs">
                <div>
                  <label for="billing-household-name" class="block mb-1 font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">Household Name</label>
                  <input
                    id="billing-household-name"
                    v-model="billingForm.household_name"
                    type="text"
                    placeholder="e.g. The Kimutai Household"
                    class="w-full px-3 py-2 rounded-xl border outline-none transition"
                    :style="{
                      backgroundColor: 'var(--paper, #f8fafc)',
                      borderColor: 'var(--line, #cbd5e1)',
                      color: 'var(--ink, #12233a)'
                    }"
                  />
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label for="billing-phone" class="block mb-1 font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">M-Pesa Phone</label>
                    <input
                      id="billing-phone"
                      v-model="billingForm.billing_phone"
                      type="text"
                      placeholder="0712345678"
                      class="w-full px-3 py-2 rounded-xl border outline-none transition"
                      :style="{
                        backgroundColor: 'var(--paper, #f8fafc)',
                        borderColor: 'var(--line, #cbd5e1)',
                        color: 'var(--ink, #12233a)'
                      }"
                    />
                  </div>
                  <div>
                    <label for="billing-kra-pin" class="block mb-1 font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">KRA PIN (Optional)</label>
                    <input
                      id="billing-kra-pin"
                      v-model="billingForm.kra_pin"
                      type="text"
                      placeholder="A012345678Z"
                      class="w-full px-3 py-2 rounded-xl uppercase border outline-none transition"
                      :style="{
                        backgroundColor: 'var(--paper, #f8fafc)',
                        borderColor: 'var(--line, #cbd5e1)',
                        color: 'var(--ink, #12233a)'
                      }"
                    />
                  </div>
                </div>

                <div>
                  <label for="billing-email" class="block mb-1 font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">Receipt Email</label>
                  <input
                    id="billing-email"
                    v-model="billingForm.billing_email"
                    type="email"
                    placeholder="parent@example.com"
                    class="w-full px-3 py-2 rounded-xl border outline-none transition"
                    :style="{
                      backgroundColor: 'var(--paper, #f8fafc)',
                      borderColor: 'var(--line, #cbd5e1)',
                      color: 'var(--ink, #12233a)'
                    }"
                  />
                </div>
              </div>

              <div class="flex justify-end pt-1">
                <button
                  @click="saveBillingInfo"
                  :disabled="savingBilling"
                  class="px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80 active:scale-95"
                  :style="{
                    backgroundColor: 'var(--accent-primary, #1d8f76)',
                    borderColor: 'var(--teal, #1d8f76)',
                    color: '#ffffff'
                  }"
                >
                  <span v-if="savingBilling">Saving...</span>
                  <span v-else>Save Billing Details</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Payment & Invoices Ledger -->
          <div
            class="rounded-2xl border p-5 space-y-4 shadow-sm"
            :style="{
              backgroundColor: 'var(--card, #ffffff)',
              borderColor: 'var(--line, #e2e8f0)',
              color: 'var(--ink, #12233a)'
            }"
          >
            <h4 class="text-sm font-bold" :style="{ color: 'var(--ink, #12233a)' }">Payment &amp; Invoicing Ledger</h4>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="border-b" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink-soft, #64748b)' }">
                  <tr>
                    <th class="p-3">Invoice Number</th>
                    <th class="p-3">Date</th>
                    <th class="p-3">M-Pesa Receipt</th>
                    <th class="p-3">Amount</th>
                    <th class="p-3">Status</th>
                    <th class="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
                  <tr v-for="inv in billingInvoices" :key="inv.id" class="hover:opacity-80 transition">
                    <td class="p-3 font-mono font-bold" :style="{ color: 'var(--ink, #12233a)' }">{{ inv.invoice_number }}</td>
                    <td class="p-3" :style="{ color: 'var(--ink-soft, #64748b)' }">{{ formatSubDate(inv.created_at) }}</td>
                    <td class="p-3 font-mono font-bold text-emerald-600">{{ inv.mpesa_receipt || 'STK Push' }}</td>
                    <td class="p-3 font-bold" :style="{ color: 'var(--ink, #12233a)' }">KES {{ Number(inv.amount_kes).toLocaleString() }}</td>
                    <td class="p-3">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 border border-emerald-500/30 uppercase">
                        {{ inv.status }}
                      </span>
                    </td>
                    <td class="p-3 text-right">
                      <button
                        @click="viewInvoice(inv.id)"
                        class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition hover:opacity-80"
                        :style="{
                          backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                          borderColor: 'var(--teal, #1d8f76)',
                          color: 'var(--teal, #1d8f76)'
                        }"
                      >
                        View Receipt →
                      </button>
                    </td>
                  </tr>
                  <tr v-if="billingInvoices.length === 0">
                    <td colspan="6" class="p-6 text-center" :style="{ color: 'var(--ink-soft, #64748b)' }">
                      No payment invoices yet. Upgrading will automatically generate itemized receipts here.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ================= SETTINGS ================= -->
        <div v-else-if="activeViewTab === 'settings'" class="space-y-6">
          <div>
            <h3 class="text-lg font-bold flex items-center space-x-2" :style="{ color: 'var(--ink, #12233a)' }">
              <span>⚙️</span>
              <span>Household Settings</span>
            </h3>
            <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Personalize your parent workspace and manage household controls.
            </p>
          </div>

          <!-- Household branding -->
          <section class="rounded-2xl border p-5 space-y-4 shadow-sm" :style="{ backgroundColor: 'var(--card, #ffffff)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }">
            <div>
              <h4 class="text-sm font-bold">Curator logo</h4>
              <p class="mt-1 text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Choose an icon or upload a logo image for your household.</p>
            </div>
            <div class="flex items-center gap-3">
              <div class="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl border text-3xl" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)' }">
                <img v-if="brandLogo" :src="brandLogo" alt="Logo preview" class="h-full w-full object-cover" />
                <span v-else>{{ brandEmoji }}</span>
              </div>
              <div class="min-w-0">
                <p class="text-xs font-semibold">{{ billingForm.household_name || 'Your household' }}</p>
                <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">This appears at the top of the parent sidebar.</p>
              </div>
            </div>
            <div class="flex flex-wrap gap-2" aria-label="Choose a logo icon">
              <button v-for="emoji in brandEmojiOptions" :key="emoji" type="button" @click="brandEmoji = emoji; brandLogo = ''" :aria-pressed="brandEmoji === emoji && !brandLogo" class="grid h-10 w-10 place-items-center rounded-xl border text-xl transition hover:scale-105" :style="{ borderColor: brandEmoji === emoji && !brandLogo ? 'var(--teal, #1d8f76)' : 'var(--line, #e2e8f0)', backgroundColor: brandEmoji === emoji && !brandLogo ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'var(--paper, #f8fafc)' }">{{ emoji }}</button>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <input ref="brandLogoInput" id="brand-logo-input" aria-label="Brand logo image" class="hidden" type="file" accept="image/png,image/jpeg,image/webp" @change="handleBrandLogoFile" />
              <button type="button" @click="brandLogoInput?.click()" class="rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-80" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)' }">Upload logo</button>
              <button v-if="brandLogo" type="button" @click="brandLogo = ''" class="rounded-xl border px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50" :style="{ borderColor: 'var(--line, #e2e8f0)' }">Use icon instead</button>
              <span class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">PNG, JPG, or WebP · up to 1 MB</span>
            </div>
            <p v-if="brandError" role="alert" class="text-xs text-rose-600">{{ brandError }}</p>
            <div class="flex items-center gap-3">
              <button type="button" @click="saveBranding" :disabled="savingBranding" class="rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60" :style="{ backgroundColor: 'var(--accent-primary, #1d8f76)' }">{{ savingBranding ? 'Saving…' : 'Save logo' }}</button>
              <span v-if="brandingSaved" role="status" class="text-xs font-semibold text-emerald-600">Saved ✓</span>
            </div>
          </section>

          <!-- Parent PIN for leaving child mode -->
          <section class="rounded-2xl border p-5 space-y-4 shadow-sm" :style="{ backgroundColor: 'var(--card, #ffffff)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }">
            <div>
              <h4 class="text-sm font-bold">Parent PIN</h4>
              <p class="mt-1 text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Use this 4-digit PIN on the child screen to open parent controls or switch back to the parent account. It is separate from your sign-in password.</p>
              <p class="mt-2 text-[11px] font-semibold" :class="parentPinHasPin ? 'text-emerald-600' : 'text-amber-600'">{{ parentPinHasPin ? 'PIN is set' : 'PIN is not set yet' }}</p>
            </div>
            <label v-if="parentPinHasPin" class="block text-xs font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Confirm with your account password
              <input v-model="parentPinForm.currentPassword" :type="showParentPinValues ? 'text' : 'password'" autocomplete="current-password" :required="parentPinHasPin" class="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }" />
            </label>
            <p v-else class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">No account password needed for first-time PIN setup.</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label class="block text-xs font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">
                New 4-digit PIN
                <input v-model="parentPinForm.newPin" :type="showParentPinValues ? 'text' : 'password'" inputmode="numeric" pattern="\d{4,8}" minlength="4" maxlength="8" autocomplete="new-password" required class="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm tracking-[0.3em]" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }" />
              </label>
              <label class="block text-xs font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Confirm new PIN
                <input v-model="parentPinForm.confirmPin" :type="showParentPinValues ? 'text' : 'password'" inputmode="numeric" pattern="\d{4,8}" minlength="4" maxlength="8" autocomplete="new-password" required class="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm tracking-[0.3em]" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }" />
              </label>
            </div>
            <label class="flex items-center gap-2 text-xs cursor-pointer" :style="{ color: 'var(--ink-soft, #64748b)' }">
              <input v-model="showParentPinValues" type="checkbox" class="rounded" />
              {{ parentPinHasPin ? 'Show password and PIN' : 'Show PIN' }}
            </label>
            <p v-if="parentPinError" role="alert" class="text-xs text-rose-600">{{ parentPinError }}</p>
            <div class="flex items-center gap-3">
              <button type="button" @click="saveParentPin" :disabled="savingParentPin" class="rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60" :style="{ backgroundColor: 'var(--accent-primary, #1d8f76)' }">{{ savingParentPin ? 'Saving…' : parentPinHasPin ? 'Update parent PIN' : 'Set parent PIN' }}</button>
              <span v-if="parentPinSaved" role="status" class="text-xs font-semibold text-emerald-600">Saved ✓</span>
            </div>
          </section>

          <!-- Appearance and parent tools -->
          <section class="rounded-2xl border p-5 space-y-4 shadow-sm" :style="{ backgroundColor: 'var(--card, #ffffff)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }">
            <div>
              <h4 class="text-sm font-bold">Appearance &amp; tools</h4>
              <p class="mt-1 text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Choose your workspace colors and open the browser extension setup.</p>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <PalettePicker />
              <button type="button" @click="showTokenModal = true" class="rounded-xl border px-4 py-2 text-xs font-semibold transition hover:opacity-80" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)' }">🧩 Set up extension</button>
            </div>
          </section>

          <!-- Toddler Screen Lock -->
          <div
            class="rounded-2xl border p-5 space-y-4 shadow-sm"
            :style="{
              backgroundColor: 'var(--card, #ffffff)',
              borderColor: 'var(--line, #e2e8f0)',
              color: 'var(--ink, #12233a)'
            }"
          >
            <div class="flex items-start justify-between gap-4">
              <div>
                <h4 class="text-sm font-bold flex items-center space-x-2">
                  <span>🔒</span>
                  <span>Toddler Screen Lock</span>
                </h4>
                <p class="text-xs mt-1" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  After this many seconds with no touch, the kid feed and video player lock themselves and show a
                  padlock at the top of the screen. Unlock by <strong>pressing &amp; holding the padlock for 1.5 seconds</strong>.
                </p>
              </div>
              <span
                class="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 border"
                :class="kidLockSetting > 0 ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' : 'bg-slate-400/15 text-slate-500 border-slate-400/30'"
              >
                {{ kidLockSetting > 0 ? `Locks at ${kidLockSetting}s` : 'Off' }}
              </span>
            </div>

            <div class="flex flex-col sm:flex-row sm:items-center gap-3">
              <label for="kid-lock-range" class="text-xs font-semibold shrink-0">Lock after</label>
              <input
                id="kid-lock-range"
                v-model.number="kidLockSetting"
                type="range"
                min="0"
                max="60"
                step="1"
                class="flex-1 accent-emerald-600"
              />
              <div class="flex items-center gap-1.5">
                <input
                  v-model.number="kidLockSetting"
                  type="number"
                  min="0"
                  max="600"
                  step="1"
                  aria-label="Lock idle seconds"
                  class="w-20 px-2.5 py-1.5 rounded-lg border text-xs font-bold text-center"
                  :style="{ borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }"
                />
                <span class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">sec</span>
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
              <button
                v-for="preset in [0, 3, 5, 10, 15, 30, 60]"
                :key="preset"
                type="button"
                @click="kidLockSetting = preset"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition"
                :class="kidLockSetting === preset
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow'
                  : 'hover:opacity-80'"
                :style="kidLockSetting === preset ? {} : { borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink-soft, #64748b)' }"
              >
                {{ preset === 0 ? 'Off' : preset + 's' }}
              </button>
            </div>

            <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Applies only while a video is playing (normal or fullscreen). It clears when playback is paused
              or when browsing the video list. Any touch resets the timer, so an adult
              actively using the screen will not get locked out. Saved per household — every kid device picks it up.
            </p>

            <div class="flex items-center gap-3 pt-1">
              <button
                type="button"
                @click="saveKidLockSetting"
                :disabled="savingKidLock"
                class="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-lg transition active:scale-95 disabled:opacity-60 flex items-center space-x-1.5"
                :style="{ backgroundColor: 'var(--accent-primary, #1d8f76)' }"
              >
                <Loader2 v-if="savingKidLock" class="w-3.5 h-3.5 animate-spin" />
                <span>{{ savingKidLock ? 'Saving…' : 'Save Screen Lock' }}</span>
              </button>
              <span v-if="kidLockSaved" class="text-xs font-semibold text-emerald-600">Saved ✓</span>
            </div>
          </div>

          <!-- Household join code for kid devices -->
          <div
            class="rounded-2xl border p-5 space-y-3 shadow-sm"
            :style="{
              backgroundColor: 'var(--card, #ffffff)',
              borderColor: 'var(--line, #e2e8f0)',
              color: 'var(--ink, #12233a)'
            }"
          >
            <div>
              <h4 class="text-sm font-bold flex items-center space-x-2">
                <span>🏡</span>
                <span>Household Join Code</span>
              </h4>
              <p class="text-xs mt-1" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Your child types this code <strong>once</strong> on their device when they sign in to Tunza Kids,
                together with their username and password. After that the device stays signed in.
              </p>
            </div>

            <div class="flex items-center gap-3">
              <span class="px-4 py-2 rounded-xl border font-mono text-lg font-black tracking-[0.25em]" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)' }">
                {{ householdCode || '——————' }}
              </span>
              <button
                type="button"
                class="px-3.5 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80"
                :style="{ borderColor: 'var(--line, #e2e8f0)', color: 'var(--teal, #1d8f76)' }"
                @click="copyHouseholdCode"
              >
                {{ householdCodeCopied ? 'Copied ✓' : 'Copy code' }}
              </button>
            </div>
            <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Keep it inside the family: anyone with this code can see the kid profiles on the sign-in screen.
            </p>
          </div>
        </div>

        <!-- NOTIFICATIONS -->
        <div v-else-if="activeViewTab === 'notifications'" class="space-y-6">
          <div class="flex items-center justify-between gap-3">
            <div>
              <h3 class="text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">🔔 Notifications</h3>
              <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Requests from kid devices and the links they need.</p>
            </div>
            <button type="button" @click="loadNotifications" class="px-3.5 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80" :style="{ borderColor: 'var(--line, #e2e8f0)', color: 'var(--teal, #1d8f76)' }">Refresh</button>
          </div>

          <div v-if="notificationsLoading" class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Loading…</div>
          <div v-else-if="notifications.length === 0" class="rounded-2xl border p-8 text-center text-xs" :style="{ borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink-soft, #64748b)', backgroundColor: 'var(--card, #ffffff)' }">
            You're all caught up. Kid requests will appear here.
          </div>
          <div v-else class="space-y-3">
            <div v-for="n in notifications" :key="n.id" class="rounded-2xl border p-4 flex items-center gap-3" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--card, #ffffff)' }">
              <span class="text-2xl">{{ n.avatar || '🧒' }}</span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold" :style="{ color: 'var(--ink, #12233a)' }">{{ n.profile_name }}</p>
                <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  {{ n.request_type === 'access_link' ? 'Lost their link and wants a new one' : 'Wants to log in' }}
                  · {{ formatSubDate(n.created_at) }}
                </p>
              </div>
              <button type="button" @click="createAccessLinkFor(n)" :disabled="accessLinkBusyId === n.profile_id" class="px-3.5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50" :style="{ backgroundColor: 'var(--accent-primary, #1d8f76)' }">
                {{ accessLinkBusyId === n.profile_id ? '…' : 'Create link' }}
              </button>
            </div>
          </div>

          <div v-if="accessLinkResult" class="rounded-2xl border p-5 space-y-3" :style="{ borderColor: 'var(--teal, #1d8f76)', backgroundColor: 'var(--card, #ffffff)' }">
            <div class="flex items-center justify-between gap-2">
              <h4 class="text-sm font-bold" :style="{ color: 'var(--ink, #12233a)' }">Access link for {{ accessLinkResult.profile?.name }}</h4>
              <button type="button" class="text-xs opacity-60 hover:opacity-100" aria-label="Dismiss link" @click="accessLinkResult = null">✕</button>
            </div>
            <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">Send this to your child. It works until {{ formatSubDate(accessLinkResult.expires_at) }} and can be replaced at any time.</p>
            <div class="flex items-center gap-2">
              <input id="access-link-url" readonly :value="accessLinkFullUrl" aria-label="Kid access link" class="flex-1 min-w-0 rounded-xl border px-3 py-2 text-xs font-mono" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)', color: 'var(--ink, #12233a)' }" />
              <button type="button" @click="copyAccessLink" class="px-3.5 py-2 rounded-xl text-xs font-bold border" :style="{ borderColor: 'var(--line, #e2e8f0)', color: 'var(--teal, #1d8f76)' }">{{ accessLinkCopied ? 'Copied ✓' : 'Copy' }}</button>
            </div>
            <p class="font-mono text-base font-black tracking-[0.25em]" :style="{ color: 'var(--ink, #12233a)' }">{{ accessLinkResult.code }}</p>
          </div>
        </div>

        <!-- REPORTS -->
        <div v-else-if="activeViewTab === 'reports'" class="space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 class="text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">📊 Watch reports</h3>
              <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Watch time, frequency and top categories per profile.</p>
            </div>
            <div class="flex gap-1 p-1 rounded-xl" role="tablist" aria-label="Report period" :style="{ backgroundColor: 'var(--paper, #f8fafc)' }">
              <button v-for="p in ['daily', 'weekly', 'monthly']" :key="p" type="button" role="tab" :aria-selected="reportPeriod === p" @click="setReportPeriod(p)" class="px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition" :style="reportPeriod === p ? { backgroundColor: 'var(--accent-primary, #1d8f76)', color: '#fff' } : { color: 'var(--ink-soft, #64748b)' }">{{ p }}</button>
            </div>
          </div>

          <div v-if="reportLoading" class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Building report…</div>
          <div v-else-if="reportData && reportData.report.length === 0" class="rounded-2xl border p-8 text-center text-xs" :style="{ borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink-soft, #64748b)' }">No profiles yet.</div>
          <div v-else-if="reportData" class="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div v-for="row in reportData.report" :key="row.profile.id" class="rounded-2xl border p-5 space-y-4" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--card, #ffffff)' }">
              <div class="flex items-center gap-3">
                <span class="text-2xl">{{ row.profile.avatar || '👤' }}</span>
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-bold truncate" :style="{ color: 'var(--ink, #12233a)' }">{{ row.profile.name }}</p>
                  <p class="text-[10px] uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">{{ row.profile.type === 'adult' ? 'Parent' : (row.profile.age_band || 'Kid') + ' yrs' }}</p>
                </div>
                <span class="text-lg font-black" :style="{ color: 'var(--teal, #1d8f76)' }">{{ formatMinutes(row.total_minutes) }}</span>
              </div>

              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="rounded-xl py-2" :style="{ backgroundColor: 'var(--paper, #f8fafc)' }"><b class="block text-sm">{{ row.total_minutes }}</b><span class="text-[10px]" :style="{ color: 'var(--ink-soft, #64748b)' }">minutes</span></div>
                <div class="rounded-xl py-2" :style="{ backgroundColor: 'var(--paper, #f8fafc)' }"><b class="block text-sm">{{ row.sessions }}</b><span class="text-[10px]" :style="{ color: 'var(--ink-soft, #64748b)' }">sessions</span></div>
                <div class="rounded-xl py-2" :style="{ backgroundColor: 'var(--paper, #f8fafc)' }"><b class="block text-sm">{{ row.videos }}</b><span class="text-[10px]" :style="{ color: 'var(--ink-soft, #64748b)' }">videos</span></div>
              </div>

              <div>
                <div class="flex items-end gap-1 h-24" role="img" :aria-label="reportSummary(row)">
                  <div v-for="b in row.series" :key="b.key" class="flex-1 rounded-t transition-all" :style="{ height: barHeight(b.seconds, row.series), backgroundColor: 'var(--teal, #1d8f76)', opacity: b.seconds ? 0.85 : 0.18 }" :title="formatBucketLabel(b.key) + ': ' + formatMinutes(Math.round(b.seconds / 60))"></div>
                </div>
                <div class="flex justify-between text-[9px] mt-1" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  <span>{{ formatBucketLabel(row.series[0]?.key) }}</span>
                  <span>{{ formatBucketLabel(row.series[row.series.length - 1]?.key) }}</span>
                </div>
              </div>

              <div v-if="row.category_ranking.length" class="space-y-1.5">
                <p class="text-[10px] font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">Top categories</p>
                <div v-for="(c, i) in row.category_ranking.slice(0, 6)" :key="c.tag" class="flex items-center gap-2 text-[11px]">
                  <span class="w-3 text-right opacity-60">{{ i + 1 }}</span>
                  <span class="w-24 truncate capitalize" :style="{ color: 'var(--ink, #12233a)' }">{{ c.tag }}</span>
                  <div class="flex-1 h-2 rounded-full overflow-hidden" :style="{ backgroundColor: 'var(--paper, #f8fafc)' }">
                    <div class="h-full rounded-full" :style="{ width: categoryPct(c.seconds, row.category_ranking), backgroundColor: 'var(--teal, #1d8f76)' }"></div>
                  </div>
                  <span class="w-10 text-right" :style="{ color: 'var(--ink-soft, #64748b)' }">{{ formatMinutes(Math.round(c.seconds / 60)) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- SCREEN TIME -->
        <div v-else-if="activeViewTab === 'screentime'" class="space-y-5">
          <div>
            <h3 class="text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">⏱️ Screen time</h3>
            <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Set daily, weekly and monthly allowances per profile. Leave a field empty for no limit. A kid is locked out as soon as any limit is reached.</p>
          </div>

          <div v-if="limitsLoading" class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">Loading…</div>
          <div v-else class="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div v-for="row in limitRows" :key="row.profile.id" class="rounded-2xl border p-5 space-y-3" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--card, #ffffff)' }">
              <div class="flex items-center gap-3">
                <span class="text-2xl">{{ row.profile.avatar || '👤' }}</span>
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-bold truncate" :style="{ color: 'var(--ink, #12233a)' }">{{ row.profile.name }}</p>
                  <p class="text-[10px] uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">{{ row.profile.type === 'adult' ? 'Parent' : 'Kid' }}</p>
                </div>
                <span v-if="row.usage?.blocked" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600">Limit reached</span>
              </div>
              <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Used today {{ formatMinutes(Math.round((row.usage?.used_seconds?.today || 0) / 60)) }}
                · this week {{ formatMinutes(Math.round((row.usage?.used_seconds?.week || 0) / 60)) }}
                · this month {{ formatMinutes(Math.round((row.usage?.used_seconds?.month || 0) / 60)) }}
              </p>
              <div class="grid grid-cols-3 gap-2">
                <label class="block text-[10px] font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  Daily (min)
                  <input v-model.number="row.daily_minutes" type="number" min="0" max="1440" placeholder="No limit" class="mt-1 w-full rounded-lg border px-2 py-1.5 text-xs" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)', color: 'var(--ink, #12233a)' }" />
                </label>
                <label class="block text-[10px] font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  Weekly (min)
                  <input v-model.number="row.weekly_minutes" type="number" min="0" max="10080" placeholder="No limit" class="mt-1 w-full rounded-lg border px-2 py-1.5 text-xs" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)', color: 'var(--ink, #12233a)' }" />
                </label>
                <label class="block text-[10px] font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  Monthly (min)
                  <input v-model.number="row.monthly_minutes" type="number" min="0" max="44640" placeholder="No limit" class="mt-1 w-full rounded-lg border px-2 py-1.5 text-xs" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)', color: 'var(--ink, #12233a)' }" />
                </label>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-[10px]" :style="{ color: 'var(--ink-soft, #64748b)' }">Changes apply the next time the kid opens Tunza.</span>
                <button type="button" @click="saveLimitRow(row)" :disabled="limitsSavingId === row.profile.id" class="px-3.5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50" :style="{ backgroundColor: 'var(--accent-primary, #1d8f76)' }">
                  {{ limitsSavingId === row.profile.id ? 'Saving…' : 'Save limits' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>

    <!-- Modals -->
    <QuickAddModal
      v-if="showAddModal"
      :pools="pools"
      :profiles="profiles"
      :initialUrl="addVideoInitialUrl"
      @close="showAddModal = false; addVideoInitialUrl = ''"
      @added="loadAllData"
    />

    <EditVideoModal
      v-if="showEditVideoModal && editingVideo"
      :video="editingVideo"
      :pools="pools"
      :profiles="profiles"
      @close="showEditVideoModal = false"
      @saved="onChildSaved('Video updated')"
    />

    <PoolModal
      v-if="showPoolModal"
      :pool="editingPool"
      :profiles="profiles"
      @close="showPoolModal = false"
      @saved="onChildSaved(editingPool ? 'Pool updated' : 'Pool created')"
    />

    <ProfileModal
      v-if="showProfileModal"
      :profile="editingProfile"
      :pools="pools"
      @close="showProfileModal = false"
      @saved="onChildSaved(editingProfile ? 'Profile updated' : 'Profile created')"
    />

    <CategoryModal
      v-if="showCategoryModal"
      :category="editingCategory"
      @close="showCategoryModal = false"
      @saved="onChildSaved(editingCategory ? 'Category updated' : 'Category created')"
    />

    <ExtensionTokenModal
      v-if="showTokenModal"
      @close="showTokenModal = false"
    />

    <VideoPlayer
      v-if="activePlayingVideo"
      :video="activePlayingVideo"
      :playlist="activeAccountPlaylist"
      :account-name="activePlayingVideo.author || 'Curated Account'"
      :all-videos="filteredVideos"
      @close="activePlayingVideo = null"
      @next="playNext"
      @prev="playPrev"
      @select="playSelect"
      @share="shareVideo"
    />

    <!-- Global Modals for Upgrades and Auth -->
    <UpgradeSheetModal />
    <AuthWizardModal />

    <!-- Billing & Compliance Modals -->
    <InvoiceModal
      :is-open="showInvoiceModal"
      :invoice-id="selectedInvoiceId"
      @close="showInvoiceModal = false"
    />

    <CancelSubscriptionModal
      :is-open="showCancelModal"
      @close="showCancelModal = false"
      @cancelled="onSubscriptionUpdated"
      @paused="onSubscriptionUpdated"
    />

    <DeleteAccountModal
      :is-open="showDeleteAccountModal"
      @close="showDeleteAccountModal = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Plus, Search, Play, Trash2, LogOut, Loader2, Pencil, ChevronDown, Share2 } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';
import { showToast } from '../services/mwg';
import QuickAddModal from '../components/QuickAddModal.vue';
import EditVideoModal from '../components/EditVideoModal.vue';
import PoolModal from '../components/PoolModal.vue';
import ProfileModal from '../components/ProfileModal.vue';
import CategoryModal from '../components/CategoryModal.vue';
import ExtensionTokenModal from '../components/ExtensionTokenModal.vue';
import VideoPlayer from '../components/VideoPlayer.vue';
import PalettePicker from '../components/PalettePicker.vue';
import UpgradeSheetModal from '../components/UpgradeSheetModal.vue';
import AuthWizardModal from '../components/AuthWizardModal.vue';
import InvoiceModal from '../components/InvoiceModal.vue';
import CancelSubscriptionModal from '../components/CancelSubscriptionModal.vue';
import DeleteAccountModal from '../components/DeleteAccountModal.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

function handleAddVideoClick() {
  if (!authStore.isPremium && videos.value.length >= 25) {
    authStore.openUpgradeSheet('videos');
    return;
  }
  addVideoInitialUrl.value = '';
  showAddModal.value = true;
}
function openAddVideoWithUrl(raw) {
  const u = (raw || '').trim();
  if (!u) { handleAddVideoClick(); return; }
  if (!authStore.isPremium && videos.value.length >= 25) {
    authStore.openUpgradeSheet('videos');
    return;
  }
  addVideoInitialUrl.value = u;
  showAddModal.value = true;
}

const activeProfile = computed(() => authStore.activeProfile);

const activeViewTab = ref('library'); // 'library' | 'pools' | 'categories' | 'profiles' | 'billing' | 'settings'
const selectedPoolFilter = ref('all');
const selectedCategory = ref('all');
const searchQuery = ref('');
const mobileMenuOpen = ref(false);
watch(activeViewTab, () => { mobileMenuOpen.value = false; });

// Autocomplete Dropdowns state
const isPoolDropdownOpen = ref(false);
const isCategoryDropdownOpen = ref(false);
const poolSearchTerm = ref('');
const categorySearchTerm = ref('');

const poolDropdownRef = ref(null);
const categoryDropdownRef = ref(null);

function togglePoolDropdown() {
  isPoolDropdownOpen.value = !isPoolDropdownOpen.value;
  if (isPoolDropdownOpen.value) {
    isCategoryDropdownOpen.value = false;
    poolSearchTerm.value = '';
  }
}

function toggleCategoryDropdown() {
  isCategoryDropdownOpen.value = !isCategoryDropdownOpen.value;
  if (isCategoryDropdownOpen.value) {
    isPoolDropdownOpen.value = false;
    categorySearchTerm.value = '';
  }
}

function handleGlobalClick() {
  isPoolDropdownOpen.value = false;
  isCategoryDropdownOpen.value = false;
}

function selectPool(poolId) {
  selectedPoolFilter.value = poolId;
  isPoolDropdownOpen.value = false;
}

function selectCategory(catSlug) {
  selectedCategory.value = catSlug;
  isCategoryDropdownOpen.value = false;
}

function resetFilters() {
  selectedPoolFilter.value = 'all';
  selectedCategory.value = 'all';
  searchQuery.value = '';
}

const videos = ref([]);
const pools = ref([]);
const categories = ref([]);
const profiles = ref([]);
const brandEmojiOptions = ['🛡️', '🦁', '🌿', '⭐', '🧩', '🎨', '📚', '🌈', '🐘', '🦉'];
const brandEmoji = ref('🛡️');
const brandLogo = ref('');
const brandLogoInput = ref(null);
const savingBranding = ref(false);
const brandingSaved = ref(false);
const brandError = ref('');
const parentPinHasPin = ref(false);
const parentPinForm = ref({ currentPassword: '', newPin: '', confirmPin: '' });
const showParentPinValues = ref(false);
const savingParentPin = ref(false);
const parentPinSaved = ref(false);
const parentPinError = ref('');
const loading = ref(true);

const showAddModal = ref(false);
const addVideoInitialUrl = ref('');
const quickAddInput = ref('');
const showTokenModal = ref(false);
const activePlayingVideo = ref(null);

const showEditVideoModal = ref(false);
const editingVideo = ref(null);

const showPoolModal = ref(false);
const editingPool = ref(null);

const showCategoryModal = ref(false);
const editingCategory = ref(null);

const showProfileModal = ref(false);
const editingProfile = ref(null);

// Billing & Subscription State
const showInvoiceModal = ref(false);
const selectedInvoiceId = ref(null);
const showCancelModal = ref(false);
const showDeleteAccountModal = ref(false);

const subDetails = ref(null);
const billingInvoices = ref([]);
const savingBilling = ref(false);
const billingForm = ref({
  household_name: '',
  billing_phone: '',
  billing_email: '',
  kra_pin: ''
});

// Dropdown Computed Helpers
const currentPoolLabel = computed(() => {
  if (selectedPoolFilter.value === 'all') return 'All Pools';
  const match = pools.value.find(p => p.id === selectedPoolFilter.value);
  return match ? match.name : 'All Pools';
});

const currentPoolCount = computed(() => {
  if (selectedPoolFilter.value === 'all') return videos.value.length;
  const match = pools.value.find(p => p.id === selectedPoolFilter.value);
  return match?.video_count || 0;
});

const filteredPoolOptions = computed(() => {
  if (!poolSearchTerm.value.trim()) return pools.value;
  const q = poolSearchTerm.value.toLowerCase().trim();
  return pools.value.filter(p => p.name.toLowerCase().includes(q));
});

const currentCategoryLabel = computed(() => {
  if (selectedCategory.value === 'all') return 'All Categories';
  const match = categories.value.find(c => (c.slug || c.id) === selectedCategory.value);
  return match ? match.name : selectedCategory.value;
});

const currentCategoryIcon = computed(() => {
  if (selectedCategory.value === 'all') return '🏷️';
  const match = categories.value.find(c => (c.slug || c.id) === selectedCategory.value);
  return match?.icon || '🏷️';
});

const currentCategoryCount = computed(() => {
  if (selectedCategory.value === 'all') return videos.value.length;
  const match = categories.value.find(c => (c.slug || c.id) === selectedCategory.value);
  return match?.video_count || 0;
});

const filteredCategoryOptions = computed(() => {
  if (!categorySearchTerm.value.trim()) return categories.value;
  const q = categorySearchTerm.value.toLowerCase().trim();
  return categories.value.filter(c => c.name.toLowerCase().includes(q) || (c.slug && c.slug.includes(q)));
});

async function openBillingTab() {
  activeViewTab.value = 'billing';
  await loadBillingData();
}

// ---- Settings: toddler screen lock (kid feed + player idle auto-lock) ----
const kidLockSetting = ref(3);
const savingKidLock = ref(false);
const kidLockSaved = ref(false);

async function openSettingsTab() {
  activeViewTab.value = 'settings';
  await Promise.all([loadKidLockSetting(), loadHouseholdCode(), loadBranding(), loadParentPinStatus()]);
}

async function loadParentPinStatus() {
  try {
    const result = await api.getParentPinStatus();
    parentPinHasPin.value = Boolean(result?.has_pin);
  } catch (err) {
    parentPinError.value = err.message || 'Could not load parent PIN settings.';
  }
}

async function saveParentPin() {
  parentPinError.value = '';
  parentPinSaved.value = false;
  if (!/^\d{4,8}$/.test(parentPinForm.value.newPin)) {
    parentPinError.value = 'Choose exactly 4 digits for the parent PIN.';
    return;
  }
  if (parentPinForm.value.newPin !== parentPinForm.value.confirmPin) {
    parentPinError.value = 'The new PINs do not match.';
    return;
  }
  savingParentPin.value = true;
  try {
    await api.saveParentPin(parentPinForm.value.currentPassword, parentPinForm.value.newPin);
    parentPinHasPin.value = true;
    parentPinSaved.value = true;
    parentPinForm.value = { currentPassword: '', newPin: '', confirmPin: '' };
    showToast({ title: 'Parent PIN saved', body: 'Use it to return from the child screen.', tone: 'success' });
  } catch (err) {
    parentPinError.value = err.message || 'Could not save parent PIN.';
  } finally {
    savingParentPin.value = false;
  }
}

async function loadBranding() {
  try {
    const result = await api.getAccountBranding();
    brandEmoji.value = brandEmojiOptions.includes(result?.brand_emoji) ? result.brand_emoji : '🛡️';
    brandLogo.value = result?.brand_logo || '';
  } catch (err) {
    console.error('Error loading account branding:', err);
  }
}

function handleBrandLogoFile(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    brandError.value = 'Choose a PNG, JPG, or WebP image.';
    return;
  }
  if (file.size > 1024 * 1024) {
    brandError.value = 'Choose an image smaller than 1 MB.';
    return;
  }
  brandError.value = '';
  brandingSaved.value = false;
  const reader = new FileReader();
  reader.onload = () => { brandLogo.value = String(reader.result || ''); };
  reader.onerror = () => { brandError.value = 'Could not read this image. Try another file.'; };
  reader.readAsDataURL(file);
}

async function saveBranding() {
  savingBranding.value = true;
  brandError.value = '';
  brandingSaved.value = false;
  try {
    const result = await api.saveAccountBranding({ brand_emoji: brandEmoji.value, brand_logo: brandLogo.value || null });
    brandEmoji.value = result.brand_emoji || '🛡️';
    brandLogo.value = result.brand_logo || '';
    brandingSaved.value = true;
    showToast({ title: 'Curator logo saved', tone: 'success' });
  } catch (err) {
    brandError.value = err.message || 'Could not save your logo.';
  } finally {
    savingBranding.value = false;
  }
}

const householdCode = ref('');
const householdCodeCopied = ref(false);

async function loadHouseholdCode() {
  try {
    const res = await api.getHouseholdCode();
    householdCode.value = res?.household_code || '';
  } catch (err) {
    console.error('Error loading household code:', err);
  }
}

async function copyHouseholdCode() {
  if (!householdCode.value) return;
  try {
    await navigator.clipboard.writeText(householdCode.value);
    householdCodeCopied.value = true;
    setTimeout(() => { householdCodeCopied.value = false; }, 2000);
  } catch (_) {}
}

async function loadKidLockSetting() {
  try {
    const res = await api.getKidLockSeconds();
    const s = Number(res?.seconds);
    if (Number.isFinite(s) && s >= 0) kidLockSetting.value = s;
  } catch (err) {
    console.error('Error loading screen lock setting:', err);
  }
}

async function saveKidLockSetting() {
  const secs = Number.parseInt(kidLockSetting.value, 10);
  if (!Number.isFinite(secs) || secs < 0 || secs > 600) {
    showToast({ title: 'Invalid lock time', body: 'Enter a whole number of seconds between 0 and 600 (0 = off).', tone: 'error' });
    return;
  }
  savingKidLock.value = true;
  kidLockSaved.value = false;
  try {
    await api.saveKidLockSeconds(secs);
    kidLockSetting.value = secs;
    kidLockSaved.value = true;
    showToast({ title: secs === 0 ? 'Screen lock turned off' : `Screen lock set to ${secs}s`, tone: 'success' });
    setTimeout(() => { kidLockSaved.value = false; }, 2500);
  } catch (err) {
    showToast({ title: 'Could not save screen lock', body: err.message, tone: 'error' });
  } finally {
    savingKidLock.value = false;
  }
}

// ── Notifications & kid access links ────────────────────────────────────────
const notifications = ref([]);
const notificationsLoading = ref(false);
const accessLinkBusyId = ref('');
const accessLinkResult = ref(null);
const accessLinkCopied = ref(false);
const accessLinkFullUrl = computed(() => accessLinkResult.value
  ? `${window.location.origin}${window.location.pathname}#/kid-access?code=${encodeURIComponent(accessLinkResult.value.code)}`
  : '');

async function loadNotifications() {
  notificationsLoading.value = true;
  try { notifications.value = await api.getLoginRequests(); }
  catch (_) { notifications.value = []; }
  finally { notificationsLoading.value = false; }
}

function openNotificationsTab() {
  activeViewTab.value = 'notifications';
  void loadNotifications();
}

async function createAccessLinkFor(n) {
  if (!n?.profile_id) return;
  accessLinkBusyId.value = n.profile_id;
  try {
    const res = await api.createKidAccessLink(n.profile_id, 7);
    accessLinkResult.value = res;
    accessLinkCopied.value = false;
    activeViewTab.value = 'notifications';
    await loadNotifications();
    showToast({ title: 'Access link ready', body: `Send it to ${n.profile_name}.`, tone: 'success' });
  } catch (err) {
    showToast({ title: 'Could not create the link', body: err.message, tone: 'error' });
  } finally {
    accessLinkBusyId.value = '';
  }
}

async function copyAccessLink() {
  if (!accessLinkFullUrl.value) return;
  try {
    await navigator.clipboard.writeText(accessLinkFullUrl.value);
    accessLinkCopied.value = true;
    setTimeout(() => { accessLinkCopied.value = false; }, 2000);
  } catch (_) {}
}

// ── Reports ────────────────────────────────────────────────────────────────
const reportPeriod = ref('daily');
const reportLoading = ref(false);
const reportData = ref(null);

function openReportsTab() {
  activeViewTab.value = 'reports';
  void loadReport();
}

async function loadReport() {
  reportLoading.value = true;
  try { reportData.value = await api.getWatchReport({ period: reportPeriod.value }); }
  catch (_) { reportData.value = null; }
  finally { reportLoading.value = false; }
}

async function setReportPeriod(p) {
  reportPeriod.value = p;
  await loadReport();
}

const formatMinutes = (mins) => {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  if (m < 60) return m + 'm';
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return h + 'h' + (rest ? ' ' + rest + 'm' : '');
};

function formatBucketLabel(key) {
  if (!key) return '';
  const [y, m, d] = String(key).split('-');
  if (!m) return String(key);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return d ? `${Number(d)} ${months[Number(m) - 1]}` : `${months[Number(m) - 1]} ${y}`;
}

function barHeight(seconds, series) {
  const max = Math.max(1, ...series.map(s => Number(s.seconds) || 0));
  const pct = Math.round(((Number(seconds) || 0) / max) * 100);
  return Math.max(seconds ? 6 : 2, pct) + '%';
}

function categoryPct(seconds, ranking) {
  const max = Math.max(1, ...ranking.map(r => Number(r.seconds) || 0));
  return Math.round(((Number(seconds) || 0) / max) * 100) + '%';
}

function reportSummary(row) {
  return `${row.profile.name}: ${row.total_minutes} minutes over ${row.sessions} sessions`;
}

// ── Screen time ────────────────────────────────────────────────────────────
const limitRows = ref([]);
const limitsLoading = ref(false);
const limitsSavingId = ref('');

function openScreenTimeTab() {
  activeViewTab.value = 'screentime';
  void loadLimits();
}

async function loadLimits() {
  limitsLoading.value = true;
  try {
    const rows = await api.getWatchLimits();
    limitRows.value = (rows || []).map(r => ({ ...r, usage: null }));
    await Promise.all(limitRows.value.map(async (row) => {
      try { row.usage = await api.getWatchUsage(row.profile.id); } catch (_) {}
    }));
  } catch (err) {
    showToast({ title: 'Could not load screen time', body: err.message, tone: 'error' });
  } finally {
    limitsLoading.value = false;
  }
}

async function saveLimitRow(row) {
  limitsSavingId.value = row.profile.id;
  try {
    await api.saveWatchLimits(row.profile.id, {
      daily_minutes: row.daily_minutes,
      weekly_minutes: row.weekly_minutes,
      monthly_minutes: row.monthly_minutes
    });
    showToast({ title: 'Screen time saved', body: row.profile.name, tone: 'success' });
    await loadLimits();
  } catch (err) {
    showToast({ title: 'Could not save', body: err.message, tone: 'error' });
  } finally {
    limitsSavingId.value = '';
  }
}

async function loadBillingData() {
  try {
    const [sub, history] = await Promise.all([
      api.getSubscription(),
      api.getBillingHistory()
    ]);
    subDetails.value = sub;
    billingInvoices.value = history.invoices || [];
    if (sub.account) {
      billingForm.value = {
        household_name: sub.account.household_name || '',
        billing_phone: sub.account.billing_phone || '',
        billing_email: sub.account.billing_email || '',
        kra_pin: sub.account.kra_pin || ''
      };
    }
  } catch (err) {
    console.error('Error loading billing data:', err);
  }
}

async function saveBillingInfo() {
  savingBilling.value = true;
  try {
    await authStore.updateBillingDetails(billingForm.value);
    showToast({ title: 'Billing details saved', tone: 'success' });
  } catch (err) {
    showToast({ title: 'Could not save billing details', body: err.message, tone: 'error' });
  } finally {
    savingBilling.value = false;
  }
}

function viewInvoice(id) {
  selectedInvoiceId.value = id;
  showInvoiceModal.value = true;
}

async function onSubscriptionUpdated() {
  await loadBillingData();
}

function formatSubDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

onMounted(async () => {
  if (!authStore.isCuratorUnlocked) {
    router.push('/');
    return;
  }
  if (route.query.setup === 'pin') await openSettingsTab();
  await loadAllData();
  void loadNotifications();
});

const onChildSaved = async (msg = 'Saved') => {
  await loadAllData();
  showToast({ title: msg, tone: 'success' });
};

const loadAllData = async () => {
  loading.value = true;
  try {
    const [vidsData, poolsData, profsData, catsData, brandingData] = await Promise.all([
      api.getVideos(),
      api.getPools(),
      api.getProfiles(),
      api.getCategories().catch(() => []),
      api.getAccountBranding().catch(() => null)
    ]);
    videos.value = vidsData;
    pools.value = poolsData;
    profiles.value = profsData;
    brandEmoji.value = brandEmojiOptions.includes(brandingData?.brand_emoji) ? brandingData.brand_emoji : '🛡️';
    brandLogo.value = brandingData?.brand_logo || '';
    categories.value = catsData && catsData.length > 0 ? catsData : [
      { id: 'cat_stem', name: 'STEM & Tech', slug: 'stem', icon: '🔬', video_count: 0 },
      { id: 'cat_cartoons', name: 'Stories & Animation', slug: 'cartoons', icon: '🎨', video_count: 0 },
      { id: 'cat_nature', name: 'Animals & Nature', slug: 'nature', icon: '🦁', video_count: 0 },
      { id: 'cat_coding', name: 'Coding & Robotics', slug: 'coding', icon: '💻', video_count: 0 },
      { id: 'cat_documentary', name: 'History & Culture', slug: 'documentary', icon: '🌍', video_count: 0 },
      { id: 'cat_bedtime', name: 'Calm & Bedtime', slug: 'bedtime', icon: '🌙', video_count: 0 },
      { id: 'cat_music', name: 'Music & Dance', slug: 'music', icon: '🎵', video_count: 0 },
      { id: 'cat_manners', name: 'Values & Manners', slug: 'manners', icon: '🤝', video_count: 0 },
      { id: 'cat_phonics', name: 'Phonics & Reading', slug: 'phonics', icon: '🔤', video_count: 0 },
      { id: 'cat_math', name: 'Math Adventures', slug: 'math', icon: '📐', video_count: 0 },
      { id: 'cat_sensory', name: 'Sensory & Toddler', slug: 'sensory', icon: '🌈', video_count: 0 }
    ];
  } catch (err) {
    console.error('Error loading curator data:', err);
  } finally {
    loading.value = false;
  }
};

const filteredVideos = computed(() => {
  let list = videos.value;

  if (selectedPoolFilter.value !== 'all') {
    list = list.filter(v => (v.pools || []).some(p => p.id === selectedPoolFilter.value));
  }

  if (selectedCategory.value !== 'all') {
    const targetSlug = selectedCategory.value.toLowerCase();
    list = list.filter(v => {
      const tags = (v.category_tags || []).map(t => String(t).toLowerCase());
      return tags.includes(targetSlug);
    });
  }

  if (searchQuery.value && searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase();
    list = list.filter(v =>
      (v.title || '').toLowerCase().includes(q) ||
      (v.author || '').toLowerCase().includes(q) ||
      (v.category_tags || []).some(t => String(t).toLowerCase().includes(q))
    );
  }

  return list;
});

const activeAccountPlaylist = computed(() => {
  if (!activePlayingVideo.value) return filteredVideos.value;
  const author = activePlayingVideo.value.author?.trim();
  if (author) {
    const authorMatches = filteredVideos.value.filter(v => v.author?.trim() === author);
    if (authorMatches.length > 0) return authorMatches;
  }
  return filteredVideos.value;
});

const playVideo = (video) => {
  activePlayingVideo.value = video;
};

const playNext = () => {
  const list = activeAccountPlaylist.value;
  if (!activePlayingVideo.value || list.length <= 1) return;
  const idx = list.findIndex(v => v.id === activePlayingVideo.value.id);
  const nextIdx = (idx + 1) % list.length;
  activePlayingVideo.value = list[nextIdx];
};

const playPrev = () => {
  const list = activeAccountPlaylist.value;
  if (!activePlayingVideo.value || list.length <= 1) return;
  const idx = list.findIndex(v => v.id === activePlayingVideo.value.id);
  const prevIdx = (idx - 1 + list.length) % list.length;
  activePlayingVideo.value = list[prevIdx];
};

const playSelect = (video) => {
  activePlayingVideo.value = video;
};

const shareVideo = async (video) => {
  try {
    const duration = authStore.shareLinkDuration === 'permanent' ? 'permanent' : 'user_24h';
    const res = await api.createShareLink({
      url: video.source_url,
      duration_type: duration,
      created_by_name: authStore.user?.name || 'A Tunza Parent'
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}#${res.share_path.replace(/^#/, '')}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: video.title || 'Tunza video', text: 'Watch this safe Tunza link', url: shareUrl });
        showToast({ title: 'Share link ready', body: duration === 'permanent' ? 'Permanent link shared.' : '24-hour link shared.', tone: 'success' });
        return;
      } catch (e) {
        // User cancelled or share failed - fall back to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    showToast({ title: 'Share link copied', body: duration === 'permanent' ? 'Permanent Tunza link copied.' : '24-hour Tunza link copied.', tone: 'success' });
  } catch (err) {
    showToast({ title: 'Could not create share link', body: err.message, tone: 'error' });
  }
};

const deleteVideo = async (video) => {
  if (!confirm(`Are you sure you want to remove "${video.title}" from Tunza?`)) return;
  try {
    await api.deleteVideo(video.id);
    await loadAllData();
    showToast({ title: 'Video removed', body: video.title, tone: 'success' });
  } catch (err) {
    showToast({ title: 'Could not remove video', body: err.message, tone: 'error' });
  }
};

const filterByThisPool = (poolId) => {
  selectedPoolFilter.value = poolId;
  activeViewTab.value = 'library';
};

const filterByThisCategory = (catSlug) => {
  selectedCategory.value = catSlug;
  activeViewTab.value = 'library';
};

const deletePool = async (pool) => {
  if (!confirm(`Are you sure you want to delete pool "${pool.name}"?`)) return;
  try {
    await api.deletePool(pool.id);
    await loadAllData();
    showToast({ title: 'Pool deleted', body: pool.name, tone: 'success' });
  } catch (err) {
    showToast({ title: 'Could not delete pool', body: err.message, tone: 'error' });
  }
};

const openEditVideo = (video) => {
  editingVideo.value = video;
  showEditVideoModal.value = true;
};

const openCreatePool = () => {
  editingPool.value = null;
  showPoolModal.value = true;
};

const openEditPool = (pool) => {
  editingPool.value = pool;
  showPoolModal.value = true;
};

const openCreateCategory = () => {
  editingCategory.value = null;
  showCategoryModal.value = true;
};

const openEditCategory = (category) => {
  editingCategory.value = category;
  showCategoryModal.value = true;
};

const deleteCategory = async (cat) => {
  if (!confirm(`Are you sure you want to delete category "${cat.name}"?`)) return;
  try {
    await api.deleteCategory(cat.id);
    if (selectedCategory.value === cat.slug || selectedCategory.value === cat.id) {
      selectedCategory.value = 'all';
    }
    await loadAllData();
    showToast({ title: 'Category deleted', body: cat.name, tone: 'success' });
  } catch (err) {
    showToast({ title: 'Could not delete category', body: err.message, tone: 'error' });
  }
};

const openCreateProfile = () => {
  editingProfile.value = null;
  showProfileModal.value = true;
};

const openEditProfile = (profile) => {
  editingProfile.value = profile;
  showProfileModal.value = true;
};

const deleteProfile = async (profile) => {
  if (profile.id === 'prof_david' || profile.id === 'prof_admin') {
    showToast({ title: 'Cannot delete this profile', body: 'The primary adult profile must remain.', tone: 'error' });
    return;
  }
  if (!confirm(`Are you sure you want to remove profile "${profile.name}"?`)) return;
  try {
    await api.deleteProfile(profile.id);
    await loadAllData();
    showToast({ title: 'Profile removed', body: profile.name, tone: 'success' });
  } catch (err) {
    showToast({ title: 'Could not remove profile', body: err.message, tone: 'error' });
  }
};

const showKidPreview = () => {
  const child = profiles.value.find(p => p.type === 'child');
  if (!child) {
    activeViewTab.value = 'profiles';
    showToast({ title: 'Add a child profile first', tone: 'info' });
    return;
  }
  authStore.selectProfile(child);
  router.push('/kid');
};

const logoutToProfiles = () => {
  authStore.lockCurator();
  router.push('/profiles');
};
</script>

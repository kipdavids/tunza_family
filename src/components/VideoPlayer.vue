<template>
  <dialog
    v-if="video"
    ref="dialogRef"
    class="tunza-player-dialog fixed inset-0 z-50 m-0 h-full max-h-none w-full max-w-none overflow-y-auto bg-[#061a14]/95 backdrop-blur-md p-2 sm:p-6 flex flex-col items-center"
    aria-labelledby="tunza-player-title"
    tabindex="-1"
    @cancel.prevent="closePlayer"
    @click="handleDialogBackdropClick"
  >
    <div ref="playerScrollRoot" class="w-full flex flex-col items-center">
    <!-- Top Action Bar -->
    <div class="w-full max-w-5xl flex items-center justify-between mb-3 z-30 flex-shrink-0">
      <div class="flex items-center space-x-3 bg-[#0a241c]/85 px-4 py-2 rounded-full border border-[#1b4a38]/50 backdrop-blur max-w-[70%]">
        <span class="text-xl">{{ video.platform === 'youtube' ? '▶️' : video.platform === 'vimeo' ? '🌀' : '🎬' }}</span>
        <div class="min-w-0">
          <h3 id="tunza-player-title" class="text-xs sm:text-sm font-semibold text-white truncate">{{ video.title }}</h3>
          <div class="flex items-center space-x-2 text-[11px] text-[#8fb0a3]">
            <span class="text-[#4dd0b1] font-medium truncate flex items-center space-x-1">
              <span>📺</span>
              <span>Account: {{ activeAccountName }}</span>
            </span>
            <span v-if="playlist.length > 0" class="text-[#5f8778]">
              ({{ currentVideoIndex + 1 }}/{{ playlist.length }})
            </span>
          </div>
        </div>
      </div>

      <div class="flex items-center space-x-2">
        <!-- Video list quick toggle -->
        <button
          @click="showVideoList = !showVideoList"
          :class="[
            'px-3 py-2 rounded-full text-xs font-medium border flex items-center space-x-1.5 transition-all',
            showVideoList
              ? 'bg-[#1d8f76] border-[#25a386] text-white shadow-lg shadow-[#1d8f76]/30'
              : 'bg-[#123528]/80 border-[#1b4a38] text-[#bfd4cc] hover:bg-[#1b4a38]'
          ]"
          :title="`Toggle Video List (${displayedVideos.length} videos)`"
        >
          <ChevronDown v-if="!showVideoList" class="w-4 h-4" />
          <ChevronUp v-else class="w-4 h-4" />
          <span class="hidden sm:inline">Videos ({{ playlist.length }})</span>
        </button>

        <!-- Share button -->
        <button
          @click="emit('share', props.video)"
          class="px-3 py-2 rounded-full text-xs font-medium border flex items-center space-x-1.5 transition-all bg-[#123528]/80 border-[#1b4a38] text-[#bfd4cc] hover:bg-[#1b4a38]"
          title="Share Tunza link"
          aria-label="Share video"
        >
          <Share2 class="w-4 h-4" />
          <span class="hidden sm:inline">Share</span>
        </button>

        <!-- Loop button -->
        <button
          @click="toggleLoop"
          :class="[
            'px-3 py-2 rounded-full text-xs font-medium border flex items-center space-x-1.5 transition-all',
            isLooping ? 'bg-[#1d8f76] border-[#25a386] text-white shadow-lg shadow-[#1d8f76]/30' : 'bg-[#123528]/80 border-[#1b4a38] text-[#bfd4cc] hover:bg-[#1b4a38]'
          ]"
          title="Loop Video"
        >
          <RotateCcw class="w-4 h-4" />
          <span class="hidden sm:inline">Loop</span>
        </button>

        <!-- Close button -->
        <button
          @click="closePlayer"
          class="p-2.5 rounded-full bg-[#123528]/90 border border-[#1b4a38] text-[#dce9e3] hover:bg-rose-600 hover:text-white transition-all shadow-lg"
          title="Close player (Esc)"
          aria-label="Close player"
        >
          <X class="w-5 h-5" />
        </button>
      </div>
    </div>

    <!-- Main Player Frame Container -->
    <div
      ref="playerContainer"
      class="w-full max-w-5xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-[#123528] relative flex items-center justify-center flex-shrink-0 group select-none"
      @mousemove="handleUserActivity"
      @mouseleave="handleMouseLeave"
      @touchstart="handleUserActivity"
    >
      <!-- 1. YouTube Container (Rendered via YouTube IFrame API with controls=0) -->
      <div
        v-show="video.platform === 'youtube'"
        class="w-full h-full relative"
      >
        <div id="tunza-yt-target" class="w-full h-full"></div>

        <!-- Transparent Click Shield: captures clicks so user never clicks internal YouTube links -->
        <div
          v-if="!hasEnded && !isPreloading"
          class="absolute inset-0 z-10 cursor-pointer"
          @click="togglePlay"
          @dblclick="toggleFullscreen"
        ></div>
      </div>

      <!-- 2. Vimeo Embed (Fallback for Vimeo) -->
      <iframe
        v-if="video.platform === 'vimeo'"
        :key="`${video.id}-${playerKey}`"
        :src="embedSrc"
        class="w-full h-full border-0"
        allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen
      ></iframe>

      <!-- 3. TikTok / Facebook / Generic Embed -->
      <iframe
        v-else-if="video.platform !== 'youtube'"
        :key="`${video.id}-${playerKey}`"
        :src="embedSrc"
        class="w-full h-full border-0"
        :sandbox="video.platform === 'facebook' ? 'allow-scripts allow-same-origin allow-presentation' : null"
        allowfullscreen
      ></iframe>

      <!-- A. HIGH-QUALITY STREAM PRELOADER -->
      <div
        v-if="isPreloading && !hasEnded"
        class="absolute inset-0 z-28 bg-[#061a14] flex flex-col items-center justify-center p-6 text-center transition-opacity duration-500 overflow-hidden"
      >
        <!-- Ambient blurred thumbnail backdrop -->
        <div class="absolute inset-0 overflow-hidden opacity-30 filter blur-3xl scale-125 pointer-events-none">
          <img :src="video.thumbnail" class="w-full h-full object-cover" />
        </div>

        <div class="relative z-10 flex flex-col items-center max-w-md w-full animate-in fade-in duration-300">
          <!-- Thumbnail card with pulsating glow -->
          <div class="relative w-48 sm:w-56 aspect-video rounded-2xl overflow-hidden shadow-2xl border border-[#1b4a38]/80 mb-4 bg-[#0a241c] ring-2 ring-[#25a386]/20">
            <img :src="video.thumbnail" :alt="video.title" class="w-full h-full object-cover opacity-90" />
            <div class="absolute inset-0 bg-[#061a14]/40 flex items-center justify-center">
              <div class="w-12 h-12 border-3 border-[#4dd0b1] border-t-transparent rounded-full animate-spin"></div>
            </div>
          </div>

          <h4 class="text-sm sm:text-base font-bold text-white line-clamp-1 mb-1 px-4 drop-shadow">
            {{ video.title }}
          </h4>
          <p class="text-xs text-[#8fb0a3] mb-4">{{ video.author }}</p>

          <!-- Preparing Status Pill -->
          <div class="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#0a241c]/90 border border-teal-500/30 text-teal-300 text-xs font-semibold shadow-lg">
            <ShieldCheck class="w-4 h-4 text-teal-400 animate-pulse" />
            <span>Preparing Tunza Safe Stream...</span>
          </div>

          <!-- Fallback start button if browser policy requires a user click -->
          <button
            v-if="isPlayerReady"
            @click="handleManualStart"
            class="mt-4 px-5 py-2 rounded-xl bg-[#1d8f76] hover:bg-[#25a386] text-white text-xs font-bold flex items-center space-x-2 shadow-lg shadow-[#1d8f76]/30 transition transform hover:scale-105 active:scale-95"
          >
            <Play class="w-3.5 h-3.5 fill-current" />
            <span>Click to Play Now</span>
          </button>
        </div>
      </div>

      <!-- Top Safety Banner -->
      <div
        v-if="video.platform === 'youtube' && !hasEnded && !isPreloading"
        class="absolute top-0 left-0 right-0 h-10 z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center px-4 pointer-events-none transition-opacity duration-300"
        :class="{ 'opacity-100': showControls, 'opacity-0': !showControls && isPlaying }"
      >
        <span class="text-[11px] text-[#bfd4cc] font-medium truncate flex items-center space-x-1.5 opacity-90 drop-shadow">
          <ShieldCheck class="w-3.5 h-3.5 text-teal-400" />
          <span>Tunza Safe Stream · Clean Playback Active</span>
        </span>
      </div>

      <!-- Big Centered Play Button when paused -->
      <div
        v-if="video.platform === 'youtube' && !isPlaying && !isBuffering && !hasEnded && !isPreloading"
        class="absolute inset-0 z-15 flex items-center justify-center bg-black/35 backdrop-blur-[2px] transition-all cursor-pointer"
        @click.stop="togglePlay"
      >
        <div class="w-20 h-20 rounded-full bg-[#1d8f76]/95 hover:bg-[#25a386] text-white flex items-center justify-center shadow-2xl transition transform hover:scale-110 active:scale-95 border-2 border-white/20">
          <Play class="w-9 h-9 fill-current translate-x-0.5" />
        </div>
      </div>

      <!-- Buffering Spinner (Mid-playback) -->
      <div
        v-if="video.platform === 'youtube' && isBuffering && !hasEnded && !isPreloading"
        class="absolute inset-0 z-15 flex items-center justify-center bg-black/40 pointer-events-none"
      >
        <div class="w-12 h-12 border-4 border-[#25a386] border-t-transparent rounded-full animate-spin"></div>
      </div>
      <div v-if="playerError" class="absolute inset-x-4 bottom-20 z-30 rounded-xl bg-black/85 px-4 py-3 text-center text-sm text-white" role="alert">{{ playerError }}</div>

      <!-- B. "UP NEXT" POPUP CARD (Appears during last 20 seconds of playback) -->
      <div
        v-if="showEndingToast && nextVideo && !hasEnded"
        class="absolute bottom-24 right-4 sm:right-6 z-30 max-w-sm bg-[#0a241c]/95 border border-[#25a386]/60 rounded-2xl p-3 shadow-2xl backdrop-blur-md flex items-center space-x-3 animate-in slide-in-from-bottom-4 duration-300"
      >
        <div class="relative w-20 aspect-video rounded-xl overflow-hidden bg-black flex-shrink-0 shadow-md">
          <img :src="nextVideo.thumbnail" :alt="nextVideo.title" class="w-full h-full object-cover" />
          <span v-if="nextVideo.duration" class="absolute bottom-1 right-1 bg-black/80 text-[8px] text-white px-1 rounded font-mono">
            {{ nextVideo.duration }}
          </span>
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between">
            <span class="text-[10px] text-[#4dd0b1] font-bold uppercase tracking-wider flex items-center space-x-1">
              <span>Up Next</span>
              <span v-if="countdownSeconds > 0">in {{ countdownSeconds }}s</span>
            </span>
            <button
              @click.stop="dismissNextToast"
              class="text-[#8fb0a3] hover:text-white p-0.5 rounded transition"
              title="Dismiss preview"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>
          <p class="text-xs font-semibold text-white truncate mt-0.5 leading-snug">
            {{ nextVideo.title }}
          </p>
          <div class="flex items-center space-x-2 mt-1.5">
            <button
              @click.stop="handlePlayNext"
              class="px-2.5 py-1 rounded-lg bg-[#1d8f76] hover:bg-[#25a386] text-white text-[11px] font-bold flex items-center space-x-1 transition shadow-sm active:scale-95"
            >
              <Play class="w-3 h-3 fill-current" />
              <span>Play Next</span>
            </button>
          </div>
        </div>
      </div>

      <!-- C. TUNZA CUSTOM CONTROL BAR (controls=0 replacement) -->
      <div
        v-if="video.platform === 'youtube' && !hasEnded"
        class="absolute bottom-0 left-0 right-0 z-25 bg-gradient-to-t from-[#061a14]/95 via-[#061a14]/80 to-transparent pt-8 pb-3 px-4 flex flex-col justify-end transition-opacity duration-300"
        :class="{ 'opacity-100 pointer-events-auto': showControls || !isPlaying || isDraggingScrubber, 'opacity-0 pointer-events-none': !showControls && isPlaying && !isDraggingScrubber }"
        @click.stop
      >
        <!-- Smoothened Timeline Scrubber Bar with Hover Tooltip -->
        <div
          ref="scrubberTrackRef"
          class="relative w-full py-2.5 flex items-center group/scrubber cursor-pointer mb-1.5 select-none touch-none"
          role="slider"
          tabindex="0"
          aria-label="Video progress"
          :aria-valuemin="0"
          :aria-valuemax="Math.round(duration || 0)"
          :aria-valuenow="Math.round(displayedCurrentTime)"
          :aria-valuetext="`${formatTime(displayedCurrentTime)} of ${formatTime(duration)}`"
          @mousemove="handleScrubberHover"
          @mouseleave="handleScrubberLeave"
          @pointerdown="handleScrubberPointerDown"
          @keydown="handleScrubberKeydown"
        >
          <!-- Hover Time Tooltip Pill -->
          <div
            v-if="showHoverTooltip"
            class="absolute -top-7 transform -translate-x-1/2 bg-[#0a241c]/95 text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded-md shadow-xl border border-[#25a386]/50 pointer-events-none z-30"
            :style="{ left: `${hoverPercent}%` }"
          >
            {{ formatTime(hoverTime) }}
          </div>

          <!-- Progress Bar Track -->
          <div class="w-full h-1.5 group-hover/scrubber:h-2.5 bg-[#1b4a38]/80 rounded-full overflow-hidden transition-all duration-150 relative">
            <!-- Buffered Progress -->
            <div
              class="absolute top-0 bottom-0 left-0 bg-[#5f8778]/50 rounded-full transition-all duration-300"
              :style="{ width: `${bufferedPercent}%` }"
            ></div>
            <!-- Current Playback Progress -->
            <div
              class="absolute top-0 bottom-0 left-0 bg-[#25a386] rounded-full"
              :style="{ width: `${progressPercent}%` }"
            ></div>
          </div>

          <!-- Glowing White Scrubber Knob Handle -->
          <div
            class="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-lg border-2 border-[#1d8f76] pointer-events-none transition-transform duration-100 transform -translate-x-1/2"
            :class="[
              isDraggingScrubber ? 'scale-125 ring-4 ring-[#25a386]/30' : 'scale-0 group-hover/scrubber:scale-100'
            ]"
            :style="{ left: `${progressPercent}%` }"
          ></div>

          <!-- Interactive Native Drag/Scrub Input Overlay -->
          <input
            id="scrubber-range"
            type="range"
            aria-label="Seek video"
            min="0"
            :max="duration || 100"
            step="0.1"
            :value="displayedCurrentTime"
            tabindex="-1"
            class="tunza-scrubber-input absolute inset-0 w-full h-full pointer-events-none z-10"
            aria-hidden="true"
          />
        </div>

        <!-- Controls Toolbar Row -->
        <div class="flex items-center justify-between">
          <!-- Left Controls: Play/Pause, Rewind, Forward, Volume, Time -->
          <div class="flex items-center space-x-2 sm:space-x-3">
            <!-- Play/Pause Button -->
            <button
              @click.stop="togglePlay"
              class="p-2 rounded-full text-white hover:bg-white/15 transition active:scale-95"
              :title="isPlaying ? 'Pause (k)' : 'Play (k)'"
              :aria-label="isPlaying ? 'Pause video' : 'Play video'"
            >
              <Pause v-if="isPlaying" class="w-5 h-5 fill-current" />
              <Play v-else class="w-5 h-5 fill-current translate-x-0.5" />
            </button>

            <!-- -10s Rewind -->
            <button
              @click="skip(-10)"
              class="p-2 rounded-full text-[#bfd4cc] hover:text-white hover:bg-white/10 transition text-xs font-semibold flex items-center"
              title="Rewind 10 seconds"
            >
              <RotateCcw class="w-4 h-4 mr-0.5" />
              <span class="text-[10px]">10s</span>
            </button>

            <!-- +10s Fast Forward -->
            <button
              @click="skip(10)"
              class="p-2 rounded-full text-[#bfd4cc] hover:text-white hover:bg-white/10 transition text-xs font-semibold flex items-center"
              title="Forward 10 seconds"
            >
              <span class="text-[10px]">10s</span>
              <RotateCcw class="w-4 h-4 ml-0.5 transform -scale-x-100" />
            </button>

            <!-- Volume Mute & Slider -->
            <div class="flex items-center space-x-1.5 group/vol">
              <button
                @click.stop="toggleMute"
                class="p-2 rounded-full text-[#bfd4cc] hover:text-white hover:bg-white/10 transition"
                :title="isMuted ? 'Unmute (m)' : 'Mute (m)'"
                :aria-label="isMuted ? 'Unmute' : 'Mute'"
              >
                <VolumeX v-if="isMuted || volume === 0" class="w-4 h-4" />
                <Volume1 v-else-if="volume < 50" class="w-4 h-4" />
                <Volume2 v-else class="w-4 h-4" />
              </button>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                :value="isMuted ? 0 : volume"
                @input="handleVolumeChange"
                class="w-14 sm:w-20 h-1 bg-[#1b4a38] accent-[#25a386] rounded-lg cursor-pointer transition opacity-80 hover:opacity-100"
                title="Adjust Volume"
                aria-label="Volume"
              />
            </div>

            <!-- Time Display -->
            <div class="text-[11px] sm:text-xs font-mono text-[#bfd4cc] select-none pl-1">
              <span class="text-white font-medium">{{ formatTime(displayedCurrentTime) }}</span>
              <span class="text-[#5f8778] mx-1">/</span>
              <span>{{ formatTime(duration) }}</span>
            </div>
          </div>

          <!-- Right Controls: Next preview shortcut, Loop & Fullscreen -->
          <div class="flex items-center space-x-2">
            <!-- Safe Badge -->
            <div class="hidden md:flex items-center space-x-1 text-[10px] text-teal-400 bg-teal-950/60 border border-teal-800/40 px-2 py-0.5 rounded-full select-none mr-1">
              <ShieldCheck class="w-3 h-3" />
              <span>Tunza Distraction-Free</span>
            </div>

            <!-- Loop Toggle -->
            <button
              @click.stop="toggleLoop"
              :class="[
                'p-2 rounded-full text-xs font-medium transition flex items-center space-x-1',
                isLooping ? 'text-[#4dd0b1] bg-[#062019]/80 border border-[#167a64]/50' : 'text-[#bfd4cc] hover:text-white hover:bg-white/10'
              ]"
              :title="isLooping ? 'Looping enabled' : 'Enable loop'"
              :aria-label="isLooping ? 'Disable loop' : 'Enable loop'"
              :aria-pressed="isLooping ? 'true' : 'false'"
            >
              <RotateCcw class="w-4 h-4" />
            </button>

            <!-- Fullscreen Button -->
            <button
              @click.stop="toggleFullscreen"
              class="p-2 rounded-full text-[#bfd4cc] hover:text-white hover:bg-white/10 transition"
              :title="isFullscreen ? 'Exit Fullscreen (f)' : 'Fullscreen (f)'"
              :aria-label="isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'"
            >
              <Minimize2 v-if="isFullscreen" class="w-4 h-4" />
              <Maximize2 v-else class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <!-- D. TUNZA CUSTOM UP-NEXT END SCREEN -->
      <div
        v-if="hasEnded"
        class="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#061a14]/95 backdrop-blur-lg p-6 text-center animate-in fade-in duration-200"
      >
        <div class="max-w-md w-full flex flex-col items-center">
          <!-- Account Badge -->
          <div class="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#25a386]/20 text-[#86d9c7] border border-[#25a386]/30 text-xs font-semibold mb-3">
            <span>📺</span>
            <span>Account: {{ activeAccountName }}</span>
            <span v-if="effectivePlaylist.length > 0">• {{ currentVideoIndex + 1 }} of {{ effectivePlaylist.length }}</span>
          </div>

          <h2 class="text-xl sm:text-2xl font-bold text-white mb-2">Video Finished! 🎉</h2>

          <!-- If there is a next video in the account playlist -->
          <div v-if="nextVideo" class="w-full mt-2 mb-6">
            <p class="text-xs text-[#8fb0a3] mb-3">Up Next in {{ activeAccountName }}:</p>

            <div
              @click="handlePlayNext"
              class="group flex items-center space-x-3 bg-[#0a241c]/90 hover:bg-[#123528]/90 border border-[#1b4a38]/70 hover:border-[#25a386]/60 p-3 rounded-2xl cursor-pointer transition text-left shadow-lg"
            >
              <div class="relative w-28 aspect-video rounded-lg overflow-hidden bg-black flex-shrink-0">
                <img :src="nextVideo.thumbnail" :alt="nextVideo.title" class="w-full h-full object-cover group-hover:scale-105 transition" />
                <div class="absolute inset-0 bg-black/30 group-hover:bg-black/10 flex items-center justify-center transition">
                  <Play class="w-6 h-6 text-white drop-shadow fill-current" />
                </div>
              </div>
              <div class="min-w-0 flex-1">
                <h4 class="text-sm font-semibold text-white group-hover:text-[#86d9c7] transition line-clamp-2">
                  {{ nextVideo.title }}
                </h4>
                <p class="text-xs text-[#8fb0a3] mt-1 truncate">{{ nextVideo.author }}</p>
              </div>
            </div>
          </div>

          <!-- If last video or single video in playlist -->
          <div v-else class="text-[#bfd4cc] text-sm mb-6">
            You've reached the end of the playlist!
          </div>

          <!-- Action Buttons -->
          <div class="flex flex-wrap items-center justify-center gap-3">
            <button
              v-if="nextVideo"
              @click="handlePlayNext"
              class="px-6 py-3 rounded-xl bg-[#1d8f76] hover:bg-[#25a386] text-white font-bold text-sm flex items-center space-x-2 shadow-lg shadow-[#1d8f76]/30 transition transform hover:scale-105 active:scale-95"
            >
              <Play class="w-4 h-4 fill-current" />
              <span>Play Next Video</span>
            </button>

            <button
              @click="handleReplay"
              class="px-5 py-3 rounded-xl bg-[#123528] hover:bg-[#1b4a38] text-[#dce9e3] hover:text-white font-medium text-sm flex items-center space-x-2 border border-[#1b4a38] transition"
            >
              <RotateCcw class="w-4 h-4" />
              <span>Watch Again</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Tunza Account Navigation Bar (Docked underneath video frame) -->
    <div class="mt-4 flex items-center space-x-3 bg-[#0a241c]/90 px-6 py-2.5 rounded-full border border-[#123528] backdrop-blur shadow-xl z-30 flex-shrink-0">
      <!-- Previous Video in Account -->
      <button
        @click="handlePlayPrev"
        :disabled="effectivePlaylist.length <= 1"
        :class="[
          'p-2 rounded-full transition flex items-center space-x-1.5',
          effectivePlaylist.length <= 1
            ? 'opacity-40 cursor-not-allowed text-[#5f8778]'
            : 'text-[#bfd4cc] hover:text-white hover:bg-[#123528] cursor-pointer'
        ]"
        title="Previous video (p)"
        aria-label="Previous video"
      >
        <SkipBack class="w-4 h-4" />
        <span class="text-xs font-medium hidden sm:inline">Prev</span>
      </button>

      <span class="w-px h-5 bg-[#1b4a38]"></span>

      <!-- Account Position Indicator -->
      <div class="px-2 text-center select-none">
        <span class="text-xs font-medium text-[#bfd4cc] flex items-center space-x-1.5">
          <span>📺</span>
          <span class="font-semibold text-white truncate max-w-[140px] sm:max-w-xs">{{ activeAccountName }}:</span>
          <span class="font-bold text-[#4dd0b1]">{{ currentVideoIndex + 1 }}</span>
          <span class="text-[#5f8778]">/</span>
          <span>{{ effectivePlaylist.length || 1 }}</span>
        </span>
      </div>

      <span class="w-px h-5 bg-[#1b4a38]"></span>

      <!-- Next Video in Account -->
      <button
        @click="handlePlayNext"
        :disabled="effectivePlaylist.length <= 1"
        :class="[
          'px-4 py-2 rounded-full transition flex items-center space-x-1.5',
          effectivePlaylist.length <= 1
            ? 'opacity-40 cursor-not-allowed text-[#5f8778] bg-[#123528]/40'
            : 'bg-[#1d8f76] hover:bg-[#25a386] text-white font-semibold text-xs shadow-md shadow-[#1d8f76]/30 cursor-pointer'
        ]"
        :title="nextVideo ? `Next: ${nextVideo.title} (n)` : 'Next video (n)'"
        aria-label="Next video"
      >
        <span>Next Video</span>
        <SkipForward class="w-4 h-4" />
      </button>
    </div>

    <!-- OPTION TO SEE ALL THE VIDEO LIST BELOW IT -->
    <div class="w-full max-w-5xl mt-6 pb-12">
      <!-- Section Header with View Tabs & Collapse Option -->
      <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div class="flex items-center space-x-2">
          <!-- Tab 1: Current Account Videos -->
          <button
            @click="videoListTab = 'account'"
            :class="[
              'px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition border',
              videoListTab === 'account'
                ? 'bg-[#1d8f76] border-[#25a386] text-white shadow-md shadow-[#1d8f76]/30'
                : 'bg-[#0a241c] border-[#123528] text-[#8fb0a3] hover:text-white hover:bg-[#0e2e22]'
            ]"
          >
            <span>📺 {{ activeAccountName }}</span>
            <span class="px-1.5 py-0.5 rounded-full bg-black/30 text-[10px]">{{ playlist.length }}</span>
          </button>

          <!-- Tab 2: All Pool Videos -->
          <button
            v-if="allVideos.length > 0"
            @click="videoListTab = 'all'"
            :class="[
              'px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition border',
              videoListTab === 'all'
                ? 'bg-[#1d8f76] border-[#25a386] text-white shadow-md shadow-[#1d8f76]/30'
                : 'bg-[#0a241c] border-[#123528] text-[#8fb0a3] hover:text-white hover:bg-[#0e2e22]'
            ]"
          >
            <span>🌟 All Pool Videos</span>
            <span class="px-1.5 py-0.5 rounded-full bg-black/30 text-[10px]">{{ allVideos.length }}</span>
          </button>
        </div>

        <!-- Toggle visibility button -->
        <button
          @click="showVideoList = !showVideoList"
          class="text-xs text-[#8fb0a3] hover:text-white flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#0a241c] border border-[#123528] transition"
        >
          <span>{{ showVideoList ? 'Hide Video List' : 'Show Video List' }}</span>
          <ChevronUp v-if="showVideoList" class="w-3.5 h-3.5" />
          <ChevronDown v-else class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- Video Grid List -->
      <div
        v-if="showVideoList"
        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-in fade-in duration-200"
      >
        <div
          v-for="item in displayedVideos"
          :key="item.id"
          @click="handleSelectVideo(item)"
          :class="[
            'group bg-[#0a241c]/90 rounded-2xl overflow-hidden border p-2 flex flex-col transition cursor-pointer hover:shadow-xl hover:shadow-[#062019]/40 transform hover:-translate-y-1',
            item.id === video.id
              ? 'border-[#25a386] ring-2 ring-[#25a386]/40 bg-[#062019]/30'
              : 'border-[#123528] hover:border-[#1b4a38]'
          ]"
        >
          <div class="relative aspect-video rounded-xl overflow-hidden bg-black mb-2.5">
            <img :src="item.thumbnail" :alt="item.title" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
            <span v-if="item.duration" class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[10px] text-white font-mono font-medium">
              {{ item.duration }}
            </span>
            <span v-if="item.id === video.id" class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#1d8f76] text-[10px] font-bold text-white flex items-center space-x-1 shadow-lg">
              <span>▶ Playing</span>
            </span>
            <div
              v-else
              class="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
            >
              <div class="w-10 h-10 rounded-full bg-[#1d8f76] text-white flex items-center justify-center shadow-lg">
                ▶
              </div>
            </div>
          </div>

          <div class="flex-1 flex flex-col justify-between px-1">
            <h4 :class="['text-xs font-semibold line-clamp-2 leading-snug', item.id === video.id ? 'text-[#86d9c7]' : 'text-white group-hover:text-[#86d9c7]']">
              {{ item.title }}
            </h4>
            <div class="flex items-center justify-between mt-2 pt-2 border-t border-[#123528]/80 text-[11px] text-[#8fb0a3]">
              <span class="truncate">{{ item.author }}</span>
              <span v-if="item.id === video.id" class="text-[#4dd0b1] font-bold text-[10px]">Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  </dialog>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import {
  X, RotateCcw, SkipBack, SkipForward, Play, Pause, Maximize2, Minimize2,
  ChevronDown, ChevronUp, ShieldCheck, Volume2, Volume1, VolumeX, Share2
} from 'lucide-vue-next';
import { providerRegistry } from '../services/providers/ProviderRegistry';

const props = defineProps({
  video: {
    type: Object,
    default: null
  },
  playlist: {
    type: Array,
    default: () => []
  },
  accountName: {
    type: String,
    default: ''
  },
  allVideos: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close', 'next', 'prev', 'select', 'share']);

const dialogRef = ref(null);
const playerScrollRoot = ref(null);
const playerContainer = ref(null);
const scrubberTrackRef = ref(null);
const previouslyFocused = ref(null);

const isLooping = ref(false);
const hasEnded = ref(false);
const playerKey = ref(0);
const isFullscreen = ref(false);
const showVideoList = ref(true);
const videoListTab = ref('account'); // 'account' | 'all'

// Custom Player Controls State
const isPlaying = ref(false);
const isBuffering = ref(false);
const isPlayerReady = ref(false);
const isPreloading = ref(true);
const playerError = ref('');
const currentTime = ref(0);
const dragTime = ref(0);
const isDraggingScrubber = ref(false);
const duration = ref(0);
const bufferedPercent = ref(0);
const volume = ref(100);
const isMuted = ref(false);
const showControls = ref(true);

// Scrubber Hover Tooltip State
const showHoverTooltip = ref(false);
const hoverTime = ref(0);
const hoverPercent = ref(0);

// "Up Next" Floating Preview Toast State
const dismissedNextToast = ref(false);

let ytPlayer = null;
let progressTimer = null;
let hideControlsTimeout = null;
let preloadFallbackTimeout = null;

const displayedCurrentTime = computed(() => {
  return isDraggingScrubber.value ? dragTime.value : currentTime.value;
});

const progressPercent = computed(() => {
  if (!duration.value || duration.value <= 0) return 0;
  return Math.min(100, Math.max(0, (displayedCurrentTime.value / duration.value) * 100));
});

const remainingSeconds = computed(() => {
  if (!duration.value) return 999;
  return Math.max(0, duration.value - displayedCurrentTime.value);
});

const countdownSeconds = computed(() => {
  return Math.max(0, Math.round(remainingSeconds.value));
});

const showEndingToast = computed(() => {
  return (
    !dismissedNextToast.value &&
    !hasEnded.value &&
    !isPreloading.value &&
    isPlaying.value &&
    duration.value > 25 &&
    remainingSeconds.value <= 20 &&
    remainingSeconds.value > 0.5 &&
    !!nextVideo.value
  );
});

const activeAccountName = computed(() => {
  return props.accountName || props.video?.author || 'Curated Account';
});

const displayedVideos = computed(() => {
  if (videoListTab.value === 'all' && props.allVideos.length > 0) {
    return props.allVideos;
  }
  return props.playlist;
});

// Format seconds into MM:SS
function formatTime(seconds) {
  if (!seconds || Number.isNaN(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

// User activity handler for auto-hiding controls
function handleUserActivity() {
  showControls.value = true;
  clearTimeout(hideControlsTimeout);
  if (isPlaying.value && !isDraggingScrubber.value) {
    hideControlsTimeout = setTimeout(() => {
      showControls.value = false;
    }, 2800);
  }
}

function handleMouseLeave() {
  if (isPlaying.value && !isDraggingScrubber.value) {
    showControls.value = false;
  }
}

// Play / Pause toggle
function togglePlay() {
  if (hasEnded.value) {
    handleReplay();
    handleUserActivity();
    return;
  }
  if (props.video?.platform !== 'youtube') return;
  if (!ytPlayer || !isPlayerReady.value) {
    // Retry loading after the user has interacted with the player.
    handleManualStart();
    return;
  }
  try {
    if (isPlaying.value) {
      ytPlayer.pauseVideo();
    } else {
      ytPlayer.playVideo();
      isPreloading.value = false;
    }
  } catch (e) {
    console.warn('Playback toggle error:', e);
  }
  handleUserActivity();
}

function handleManualStart() {
  if (ytPlayer && isPlayerReady.value) {
    try {
      ytPlayer.playVideo();
      isPreloading.value = false;
    } catch (e) {}
  } else if (props.video?.platform === 'youtube') {
    void initYouTubePlayer();
  }
}

// Skip forward or backward by deltaSeconds
function skip(deltaSeconds) {
  if (!ytPlayer || !isPlayerReady.value) return;
  try {
    const curr = ytPlayer.getCurrentTime() || currentTime.value;
    const target = Math.max(0, Math.min(duration.value || curr + 100, curr + deltaSeconds));
    ytPlayer.seekTo(target, true);
    currentTime.value = target;
  } catch (e) {}
  handleUserActivity();
}

// Scrubber Smooth Drag & Seek handlers
function handleScrubStart() {
  isDraggingScrubber.value = true;
  dragTime.value = currentTime.value;
  handleUserActivity();
}

function handleSeekInput(e) {
  dragTime.value = Number(e.target.value);
  handleUserActivity();
}

function handleSeekChange(e) {
  const target = Number(e.target.value);
  currentTime.value = target;
  dragTime.value = target;
  if (ytPlayer && isPlayerReady.value) {
    try {
      ytPlayer.seekTo(target, true);
    } catch (err) {}
  }
  isDraggingScrubber.value = false;
  handleUserActivity();
}

function handleScrubEnd() {
  isDraggingScrubber.value = false;
  handleUserActivity();
}

// Scrubber Hover Tooltip
function handleScrubberHover(e) {
  if (!scrubberTrackRef.value || !duration.value) return;
  const rect = scrubberTrackRef.value.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clampedX = Math.max(0, Math.min(rect.width, clickX));
  const percent = (clampedX / rect.width) * 100;
  hoverPercent.value = percent;
  hoverTime.value = (percent / 100) * duration.value;
  showHoverTooltip.value = true;
}

function handleScrubberLeave() {
  showHoverTooltip.value = false;
}

function scrubTimeFromClientX(clientX) {
  const rect = scrubberTrackRef.value?.getBoundingClientRect();
  if (!rect || !duration.value) return 0;
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  return ratio * duration.value;
}

function handleScrubberPointerDown(e) {
  if (!duration.value) return;
  // only primary button for mouse
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  isDraggingScrubber.value = true;
  dragTime.value = scrubTimeFromClientX(e.clientX);
  handleUserActivity();
  scrubberTrackRef.value?.setPointerCapture?.(e.pointerId);

  const onMove = (ev) => {
    if (!isDraggingScrubber.value) return;
    dragTime.value = scrubTimeFromClientX(ev.clientX);
    hoverPercent.value = duration.value ? (dragTime.value / duration.value) * 100 : 0;
    hoverTime.value = dragTime.value;
    showHoverTooltip.value = true;
    handleUserActivity();
  };
  const onUp = (ev) => {
    const target = scrubTimeFromClientX(ev.clientX);
    currentTime.value = target;
    dragTime.value = target;
    if (ytPlayer && isPlayerReady.value) {
      try { ytPlayer.seekTo(target, true); } catch (err) {}
    }
    isDraggingScrubber.value = false;
    showHoverTooltip.value = false;
    handleUserActivity();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function handleScrubberKeydown(e) {
  if (!duration.value) return;
  let delta = 0;
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') delta = 5;
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') delta = -5;
  else if (e.key === 'Home') { e.preventDefault(); const t=0; currentTime.value=t; dragTime.value=t; if(ytPlayer&&isPlayerReady.value) try{ytPlayer.seekTo(t,true);}catch{} return; }
  else if (e.key === 'End') { e.preventDefault(); const t=duration.value; currentTime.value=t; dragTime.value=t; if(ytPlayer&&isPlayerReady.value) try{ytPlayer.seekTo(t,true);}catch{} return; }
  else return;
  e.preventDefault();
  e.stopPropagation(); // avoid double-handling by global keydown
  const target = Math.max(0, Math.min(duration.value, (displayedCurrentTime.value || 0) + delta));
  currentTime.value = target;
  dragTime.value = target;
  if (ytPlayer && isPlayerReady.value) {
    try { ytPlayer.seekTo(target, true); } catch (err) {}
  }
  handleUserActivity();
}

function dismissNextToast() {
  dismissedNextToast.value = true;
}

// Volume & Mute handlers
function toggleMute() {
  if (!ytPlayer || !isPlayerReady.value) return;
  try {
    if (isMuted.value) {
      ytPlayer.unMute();
      isMuted.value = false;
      if (volume.value === 0) {
        volume.value = 80;
        ytPlayer.setVolume(80);
      }
    } else {
      ytPlayer.mute();
      isMuted.value = true;
    }
  } catch (e) {}
  handleUserActivity();
}

function handleVolumeChange(e) {
  const val = Number(e.target.value);
  volume.value = val;
  if (!ytPlayer || !isPlayerReady.value) return;
  try {
    ytPlayer.setVolume(val);
    if (val === 0) {
      isMuted.value = true;
      ytPlayer.mute();
    } else if (isMuted.value) {
      isMuted.value = false;
      ytPlayer.unMute();
    }
  } catch (e) {}
  handleUserActivity();
}

const toggleLoop = () => {
  isLooping.value = !isLooping.value;
};

const toggleFullscreen = () => {
  if (!playerContainer.value) return;
  if (!document.fullscreenElement) {
    playerContainer.value.requestFullscreen().catch(err => {
      console.warn('Fullscreen request failed:', err);
    });
  } else {
    document.exitFullscreen().catch(err => {
      console.warn('Exit fullscreen failed:', err);
    });
  }
};

const handleFullscreenChange = () => {
  isFullscreen.value = !!document.fullscreenElement;
};

// Effective playlist to cycle through
const effectivePlaylist = computed(() => {
  if (props.playlist && props.playlist.length > 1) {
    return props.playlist;
  }
  if (props.allVideos && props.allVideos.length > 1) {
    return props.allVideos;
  }
  return props.playlist || [];
});

const currentVideoIndex = computed(() => {
  if (!props.video || !effectivePlaylist.value.length) return 0;
  const idx = effectivePlaylist.value.findIndex(v => v.id === props.video.id);
  return idx >= 0 ? idx : 0;
});

const nextVideo = computed(() => {
  const list = effectivePlaylist.value;
  if (!list || list.length <= 1) return null;
  const idx = currentVideoIndex.value;
  const nextIdx = (idx + 1) % list.length;
  return list[nextIdx];
});

// Embed URL for fallback/non-YouTube platforms
const embedSrc = computed(() => {
  if (!props.video) return '';
  const provider = providerRegistry.getProviderForUrl(props.video.source_url || '');
  return provider.getEmbedUrl(props.video.platform_video_id, {
    autoplay: true,
    controls: false,
    loop: isLooping.value
  });
});

// Progress tracker polling
function startProgressTracker() {
  stopProgressTracker();
  progressTimer = setInterval(() => {
    if (!ytPlayer || !isPlayerReady.value) return;
    try {
      if (typeof ytPlayer.getCurrentTime === 'function' && !isDraggingScrubber.value) {
        const curr = ytPlayer.getCurrentTime();
        if (curr !== undefined) currentTime.value = curr;
      }
      if (typeof ytPlayer.getDuration === 'function') {
        const dur = ytPlayer.getDuration();
        if (dur && dur > 0) duration.value = dur;
      }
      if (typeof ytPlayer.getVideoLoadedFraction === 'function') {
        const frac = ytPlayer.getVideoLoadedFraction();
        if (frac !== undefined) bufferedPercent.value = frac * 100;
      }
    } catch (e) {}
  }, 150);
}

function stopProgressTracker() {
  if (progressTimer) {
    clearInterval(progressTimer);
    progressTimer = null;
  }
}

// Load YouTube IFrame API script
function loadYouTubeIframeApi() {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }
    let poll;
    let timeout;
    const ready = () => {
      clearInterval(poll);
      clearTimeout(timeout);
      resolve(window.YT || null);
    };
    const existing = document.getElementById('tunza-yt-iframe-api');
    if (!existing) {
      const tag = document.createElement('script');
      tag.id = 'tunza-yt-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = ready;
      const first = document.getElementsByTagName('script')[0];
      first.parentNode.insertBefore(tag, first);
    }
    const prevOnReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevOnReady === 'function') prevOnReady();
      ready();
    };
    // Polling fallback
    poll = setInterval(() => { if (window.YT && window.YT.Player) ready(); }, 100);
    timeout = setTimeout(ready, 15000);
  });
}

// Initialize YouTube Player with controls: 0
async function initYouTubePlayer() {
  if (!props.video || props.video.platform !== 'youtube') return;

  const videoId = props.video.platform_video_id || props.video.id;
  if (!videoId) return;

  isPreloading.value = true;
  playerError.value = '';
  dismissedNextToast.value = false;
  currentTime.value = 0;
  duration.value = 0;

  clearTimeout(preloadFallbackTimeout);
  preloadFallbackTimeout = setTimeout(() => {
    // If after 4s YouTube hasn't auto-started, dismiss preloader so user can tap
    if (isPreloading.value && isPlayerReady.value) {
      isPreloading.value = false;
    }
  }, 4000);

  await nextTick();

  // If player already exists, simply load new video ID
  if (ytPlayer && typeof ytPlayer.loadVideoById === 'function') {
    try {
      hasEnded.value = false;
      isPlaying.value = false;
      isBuffering.value = true;
      ytPlayer.loadVideoById({
        videoId: videoId,
        startSeconds: 0
      });
      startProgressTracker();
      return;
    } catch (e) {
      console.warn('Reusing YouTube player failed, re-initializing:', e);
    }
  }

  // Destroy previous instance
  cleanupYouTubePlayer();

  const YT = await loadYouTubeIframeApi();
  if (!YT || !YT.Player) {
    isPreloading.value = false;
    isBuffering.value = false;
    playerError.value = 'The video player could not load. Check your connection and try again.';
    return;
  }
  const target = document.getElementById('tunza-yt-target');
  if (!target) return;

  ytPlayer = new YT.Player('tunza-yt-target', {
    videoId: videoId,
    playerVars: {
      autoplay: 1,
      controls: 0,          // Complete removal of YouTube native controls & "More videos"
      rel: 0,               // No external recommendations
      modestbranding: 1,    // Hide YouTube watermark
      iv_load_policy: 3,    // Hide video annotations
      disablekb: 1,         // Prevent keyboard opening YouTube overlays
      fs: 0,                // Native fullscreen disabled; Tunza provides frame fullscreen
      playsinline: 1,
      origin: window.location.origin
    },
    events: {
      onReady: (event) => {
        isPlayerReady.value = true;
        duration.value = event.target.getDuration() || 0;
        try {
          event.target.playVideo();
        } catch (e) {}
        startProgressTracker();
      },
      onStateChange: (event) => {
        if (!YT) return;
        // 1: PLAYING, 2: PAUSED, 3: BUFFERING, 0: ENDED
        if (event.data === YT.PlayerState.PLAYING) {
          playerError.value = '';
          isPlaying.value = true;
          isBuffering.value = false;
          hasEnded.value = false;
          isPreloading.value = false;
        } else if (event.data === YT.PlayerState.PAUSED) {
          isPlaying.value = false;
          isBuffering.value = false;
        } else if (event.data === YT.PlayerState.BUFFERING) {
          isBuffering.value = true;
        } else if (event.data === YT.PlayerState.UNSTARTED) {
          isBuffering.value = false;
        } else if (event.data === YT.PlayerState.ENDED) {
          isPlaying.value = false;
          isBuffering.value = false;
          handleVideoEnded();
        }
      },
      onError: (err) => {
        console.warn('YouTube Player error code:', err);
        isPreloading.value = false;
        isBuffering.value = false;
        playerError.value = err.data === 101 || err.data === 150
          ? 'This video does not allow playback here. Choose another video.'
          : 'This video could not be played. Try again or choose another video.';
      }
    }
  });
}

function cleanupYouTubePlayer() {
  stopProgressTracker();
  clearTimeout(preloadFallbackTimeout);
  if (ytPlayer) {
    try {
      if (typeof ytPlayer.destroy === 'function') {
        ytPlayer.destroy();
      }
    } catch (e) {}
    ytPlayer = null;
  }
  isPlayerReady.value = false;
  isPlaying.value = false;
  isBuffering.value = false;
}

// Replay current video
const handleReplay = () => {
  hasEnded.value = false;
  dismissedNextToast.value = false;
  if (ytPlayer && typeof ytPlayer.seekTo === 'function') {
    ytPlayer.seekTo(0, true);
    ytPlayer.playVideo();
    isPlaying.value = true;
    startProgressTracker();
  } else {
    playerKey.value++;
    void initYouTubePlayer();
  }
};

// Play previous video
const handlePlayPrev = () => {
  hasEnded.value = false;
  dismissedNextToast.value = false;
  const list = effectivePlaylist.value;
  if (list.length > 1) {
    const idx = currentVideoIndex.value;
    const prevItem = list[(idx - 1 + list.length) % list.length];
    emit('select', prevItem);
    emit('prev');
  } else {
    emit('prev');
  }
};

// Play next video
const handlePlayNext = () => {
  hasEnded.value = false;
  dismissedNextToast.value = false;
  const list = effectivePlaylist.value;
  if (list.length > 1) {
    const idx = currentVideoIndex.value;
    const nextItem = list[(idx + 1) % list.length];
    emit('select', nextItem);
    emit('next');
  } else {
    emit('next');
  }
};

// Select video from list below
const handleSelectVideo = (selected) => {
  hasEnded.value = false;
  dismissedNextToast.value = false;
  emit('select', selected);
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  playerScrollRoot.value?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  dialogRef.value?.scrollTo?.({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
};

// Video playback completion handler
const handleVideoEnded = () => {
  if (isLooping.value) {
    handleReplay();
    return;
  }
  hasEnded.value = true;
  isPlaying.value = false;
};

function openDialog() {
  const el = dialogRef.value;
  if (!el) return;
  if (!el.open) {
    try {
      previouslyFocused.value = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      el.showModal();
    } catch (e) {
      // Fallback if already open or unsupported
      el.setAttribute('open', '');
    }
  }
}

function closePlayer() {
  const el = dialogRef.value;
  if (el?.open) {
    try { el.close(); } catch (e) {}
  }
  emit('close');
}

function handleDialogBackdropClick(e) {
  if (e.target === dialogRef.value) {
    // Full-screen player: avoid accidental light-dismiss; ignore backdrop click.
  }
}

function handleKeydown(e) {
  if (!props.video) return;
  const tag = (e.target?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
  const isButtonLike = tag === 'button' || tag === 'a' || e.target?.closest?.('button, a, [role="button"]');

  switch (e.key) {
    case 'Escape':
      e.preventDefault();
      closePlayer();
      break;
    case ' ':
    case 'k':
    case 'K':
      if (e.key === ' ' && isButtonLike) return; // let buttons activate naturally
      e.preventDefault();
      togglePlay();
      break;
    case 'ArrowLeft':
    case 'j':
    case 'J':
      e.preventDefault();
      skip(e.key === 'ArrowLeft' ? -5 : -10);
      break;
    case 'ArrowRight':
    case 'l':
    case 'L':
      e.preventDefault();
      skip(e.key === 'ArrowRight' ? 5 : 10);
      break;
    case 'ArrowUp':
      e.preventDefault();
      setVolumeLevel(Math.min(100, volume.value + 5));
      break;
    case 'ArrowDown':
      e.preventDefault();
      setVolumeLevel(Math.max(0, volume.value - 5));
      break;
    case 'm':
    case 'M':
      e.preventDefault();
      toggleMute();
      break;
    case 'f':
    case 'F':
      e.preventDefault();
      toggleFullscreen();
      break;
    case 'n':
    case 'N':
      e.preventDefault();
      handlePlayNext();
      break;
    case 'p':
    case 'P':
      e.preventDefault();
      handlePlayPrev();
      break;
    default:
      break;
  }
}

function setVolumeLevel(val) {
  volume.value = val;
  if (!ytPlayer || !isPlayerReady.value) return;
  try {
    ytPlayer.setVolume(val);
    if (val === 0) { isMuted.value = true; ytPlayer.mute(); }
    else if (isMuted.value) { isMuted.value = false; ytPlayer.unMute(); }
  } catch (e) {}
  handleUserActivity();
}

// When video prop changes, re-init or change video
watch(() => props.video?.id, (newId, oldId) => {
  if (!newId) return;
  hasEnded.value = false;
  dismissedNextToast.value = false;
  isBuffering.value = false;
  currentTime.value = 0;
  dragTime.value = 0;
  duration.value = 0;
  bufferedPercent.value = 0;
  if (props.video?.platform === 'youtube') {
    void initYouTubePlayer();
  } else {
    cleanupYouTubePlayer();
    isPreloading.value = false;
  }
}, { immediate: true });

onMounted(async () => {
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('keydown', handleKeydown);
  await nextTick();
  openDialog();
  // Focus the dialog for keyboard controls
  dialogRef.value?.focus?.();
});

onUnmounted(() => {
  stopProgressTracker();
  clearTimeout(hideControlsTimeout);
  clearTimeout(preloadFallbackTimeout);
  cleanupYouTubePlayer();
  document.removeEventListener('fullscreenchange', handleFullscreenChange);
  document.removeEventListener('keydown', handleKeydown);
  const prev = previouslyFocused.value;
  if (prev && typeof prev.focus === 'function') {
    try { prev.focus(); } catch (e) {}
  }
});
</script>

<style scoped>
.tunza-player-dialog {
  border: none;
  padding: 0.5rem;
  background: rgba(6, 26, 20, 0.96);
  color: inherit;
  width: 100vw;
  max-width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
}
.tunza-player-dialog[open] {
  display: flex;
}
.tunza-player-dialog::backdrop {
  background: rgba(6, 26, 20, 0.78);
  overflow: hidden;
  overscroll-behavior: contain;
}
.tunza-player-dialog:modal {
  overscroll-behavior: contain;
}
/* Range input overlays a custom track: zero-size thumb keeps 0-100% edge-aligned. */
.tunza-scrubber-input {
  -webkit-appearance: none;
  appearance: none;
  background: transparent;
  opacity: 0;
  margin: 0;
}
.tunza-scrubber-input::-webkit-slider-runnable-track {
  height: 100%;
  background: transparent;
}
.tunza-scrubber-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 0;
  height: 0;
  border: 0;
}
.tunza-scrubber-input::-moz-range-track {
  height: 100%;
  background: transparent;
  border: 0;
}
.tunza-scrubber-input::-moz-range-thumb {
  width: 0;
  height: 0;
  border: 0;
  background: transparent;
}
@media (min-width: 640px) {
  .tunza-player-dialog { padding: 1.5rem; }
}
@media (prefers-reduced-motion: reduce) {
  .tunza-player-dialog,
  .tunza-player-dialog *,
  .tunza-player-dialog *::before,
  .tunza-player-dialog *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
</style>

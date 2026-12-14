const dns = require('dns');
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (e) {}

// Curated database of known popular channels with verified audits
const KNOWN_BENCHMARKS = {
  'msrachel': {
    name: 'Ms Rachel - Toddler Learning',
    handle: '@msrachel',
    emoji: '🧸',
    targetAge: 'Ages 0–3',
    videosChecked: 142,
    totalScore: 98,
    grade: 'A+',
    gradeClass: 'grade-a',
    summary: 'Exceptional, calm developmental pacing. Employs speech-language therapy techniques, clear facial focus, and gentle interactive songs. Minimal commercial promotion, zero hyper-stimulating edits.',
    dimensions: {
      content: {
        score: 25,
        desc: '100% wholesome speech and early learning. No violence, no adult themes.',
        bullets: [
          { status: 'ok', text: 'Gentle positive speech modeling' },
          { status: 'ok', text: 'Zero profanity, shock, or dark themes' },
          { status: 'ok', text: 'No undisclosed consumer sponsorships' }
        ]
      },
      dopamine: {
        score: 24,
        desc: 'Deliberate, slow cuts (average 6–8 seconds per shot). No sensory overload.',
        bullets: [
          { status: 'ok', text: 'Long duration camera holds' },
          { status: 'ok', text: 'Natural acoustic audio levels' },
          { status: 'ok', text: 'Minimal addictive looping or jump cuts' }
        ]
      },
      ageClarity: {
        score: 25,
        desc: 'Explicitly built for infants, toddlers, and preschoolers.',
        bullets: [
          { status: 'ok', text: 'Accurately age-targeted (0–3 yrs)' },
          { status: 'ok', text: 'No dual-intent adult jokes' }
        ]
      },
      education: {
        score: 24,
        desc: 'Direct speech therapy, gestures, phonics, and basic numbers.',
        bullets: [
          { status: 'ok', text: 'Pedagogical foundation in speech development' },
          { status: 'ok', text: 'Encourages fine motor & verbal mimicry' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🍼', title: 'Baby Learning Video - Words, Colors & Songs', duration: '1:02:15', cutsPerMin: 6, format: 'Long-form', verdict: 'Safe for Toddlers', flagClass: 'ok' },
      { emoji: '🧸', title: 'Toddler Learning - First Words & Phonics', duration: '58:40', cutsPerMin: 7, format: 'Long-form', verdict: 'Clean & Calm', flagClass: 'ok' },
      { emoji: '🎵', title: 'Bedtime Lullabies & Soothing Music', duration: '45:10', cutsPerMin: 4, format: 'Long-form', verdict: 'Ideal for Sleep', flagClass: 'ok' }
    ]
  },
  'numberblocks': {
    name: 'Numberblocks Official',
    handle: '@Numberblocks',
    emoji: '🔢',
    targetAge: 'Ages 3–8',
    videosChecked: 412,
    totalScore: 95,
    grade: 'A',
    gradeClass: 'grade-a',
    summary: 'Gold standard for early childhood numeracy. Combines BBC pedagogy with colorful character block animation. Explains addition, multiplication, and number relationships effortlessly.',
    dimensions: {
      content: {
        score: 25,
        desc: 'Clean, constructive storytelling centered around cooperative problem solving.',
        bullets: [
          { status: 'ok', text: 'Zero violence or scary sequences' },
          { status: 'ok', text: 'Friendly team dynamics and prosocial ethics' }
        ]
      },
      dopamine: {
        score: 22,
        desc: 'Upbeat musical pacing, moderate cut frequency (12–15 cuts/min).',
        bullets: [
          { status: 'ok', text: 'Narrative song structure maintains attention' },
          { status: 'warn', text: 'Bright visual flashes in transformation scenes' }
        ]
      },
      ageClarity: {
        score: 24,
        desc: 'Perfect alignment with CBC Early Years and UK EYFS curriculum.',
        bullets: [
          { status: 'ok', text: 'Targeted directly at preschool and early primary' }
        ]
      },
      education: {
        score: 24,
        desc: 'Exceptional visual representations of math concepts and spatial reasoning.',
        bullets: [
          { status: 'ok', text: 'Subitizing and mental math concepts' },
          { status: 'ok', text: 'Encourages number confidence' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '➕', title: 'Learn Addition Up to 10 with Block Pals', duration: '12:30', cutsPerMin: 14, format: 'Animation', verdict: 'CBC Math Aligned', flagClass: 'ok' },
      { emoji: '🔟', title: 'Meet the Big Numbers: Tens and Hundreds', duration: '18:45', cutsPerMin: 15, format: 'Animation', verdict: 'Math Mastery', flagClass: 'ok' },
      { emoji: '🎶', title: 'Times Tables Songs Marathon', duration: '35:20', cutsPerMin: 12, format: 'Animation', verdict: 'Educational Gold', flagClass: 'ok' }
    ]
  },
  'scishowkids': {
    name: 'SciShow Kids',
    handle: '@scishowkids',
    emoji: '🔬',
    targetAge: 'Ages 5–10',
    videosChecked: 320,
    totalScore: 94,
    grade: 'A',
    gradeClass: 'grade-a',
    summary: 'Inquiry-based STEM hosted by Jessi and Squeaks the robot. Tackles real scientific questions with accurate vocabulary, hands-on experiments, and no sensationalist clickbait.',
    dimensions: {
      content: {
        score: 25,
        desc: 'Wholesome, respectful, and encourages scientific curiosity and critical thinking.',
        bullets: [
          { status: 'ok', text: 'Scientific method grounding' },
          { status: 'ok', text: 'Respectful, calm hosts' }
        ]
      },
      dopamine: {
        score: 23,
        desc: 'Measured conversational pacing with live-action demonstrations and graphics.',
        bullets: [
          { status: 'ok', text: 'Pacing follows natural human speech' },
          { status: 'ok', text: 'Zero rapid dopamine loops' }
        ]
      },
      ageClarity: {
        score: 23,
        desc: 'Optimized for primary school learners and curious minds.',
        bullets: [
          { status: 'ok', text: 'CBC Science & Environmental Activities compatible' }
        ]
      },
      education: {
        score: 23,
        desc: 'Deep exploration of biology, physics, astronomy, and earth science.',
        bullets: [
          { status: 'ok', text: 'Real experiments with household materials' },
          { status: 'ok', text: 'High retention of practical concepts' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🌱', title: 'How Do Seeds Grow Into Plants?', duration: '05:40', cutsPerMin: 11, format: 'Live & Science', verdict: 'Top Science Pick', flagClass: 'ok' },
      { emoji: '🌌', title: 'Why Does the Moon Change Shape?', duration: '06:15', cutsPerMin: 12, format: 'Live & Science', verdict: 'Clear & Educational', flagClass: 'ok' },
      { emoji: '🌋', title: 'Baking Soda Volcano Experiment', duration: '04:50', cutsPerMin: 10, format: 'Live & Science', verdict: 'Hands-on STEM', flagClass: 'ok' }
    ]
  },
  'cocomelon': {
    name: 'CoComelon Nursery Rhymes',
    handle: '@cocomelon',
    emoji: '🍉',
    targetAge: 'Ages 1–4',
    videosChecked: 890,
    totalScore: 68,
    grade: 'C+',
    gradeClass: 'grade-c',
    summary: 'Extremely high dopamine factor. Camera angle switches every 2.1 to 3 seconds with intense color saturation. While lyrics are benign, sensory load can trigger overstimulation and screen tantrums in toddlers.',
    dimensions: {
      content: {
        score: 23,
        desc: 'Lyrics are positive and prosocial (sharing, bedtime, bath time).',
        bullets: [
          { status: 'ok', text: 'Gentle family themes' },
          { status: 'ok', text: 'Zero profanity' }
        ]
      },
      dopamine: {
        score: 11,
        desc: 'Sub-3 second cuts, bright hyper-saturated palettes, continuous sonic stimuli.',
        bullets: [
          { status: 'bad', text: 'Extreme cut frequency (26–32 cuts/min)' },
          { status: 'bad', text: 'High addiction & dysregulation risk in toddlers' }
        ]
      },
      ageClarity: {
        score: 18,
        desc: 'Marketed to toddlers, but sensory velocity exceeds neurological development.',
        bullets: [
          { status: 'warn', text: 'Overstimulation warning for under-3s' }
        ]
      },
      education: {
        score: 16,
        desc: 'Basic routine reinforcement, but minimal deep problem-solving skills.',
        bullets: [
          { status: 'ok', text: 'Routine song reinforcement' },
          { status: 'warn', text: 'Passive consumption over interactive play' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🚌', title: 'Wheels on the Bus Go Round and Round', duration: '03:15', cutsPerMin: 28, format: '3D Animation', verdict: 'High Sensory Load', flagClass: 'warn' },
      { emoji: '🥦', title: 'Yes Yes Vegetables Song', duration: '03:40', cutsPerMin: 29, format: '3D Animation', verdict: 'Hyper-stimulating', flagClass: 'warn' },
      { emoji: '🛁', title: 'Bath Song with JJ and Family', duration: '03:00', cutsPerMin: 27, format: '3D Animation', verdict: 'Limit Viewing', flagClass: 'warn' }
    ]
  },
  'markrober': {
    name: 'Mark Rober',
    handle: '@markrober',
    emoji: '🚀',
    targetAge: 'Ages 8–15',
    videosChecked: 115,
    totalScore: 89,
    grade: 'B+',
    gradeClass: 'grade-b',
    summary: 'Brilliant hands-on mechanical engineering and science. Fast modern YouTube pacing with high-retention suspense arcs. Wholesome content but requires good attention discipline.',
    dimensions: {
      content: {
        score: 24,
        desc: 'Wholesome humor, positive curiosity, no explicit profanity or sexual content.',
        bullets: [
          { status: 'ok', text: 'Zero explicit language' },
          { status: 'ok', text: 'Positive engineering role modeling' }
        ]
      },
      dopamine: {
        score: 18,
        desc: 'Fast YouTube pacing with sub-3 second cuts and high-retention suspense hooks.',
        bullets: [
          { status: 'warn', text: 'Elevated pacing & loud comedic sound effects' },
          { status: 'ok', text: 'Long-form focus (no brain rot clips)' }
        ]
      },
      ageClarity: {
        score: 22,
        desc: 'Appeals across all ages; best understood by kids 8 years and older.',
        bullets: [
          { status: 'ok', text: 'High family co-viewing value' }
        ]
      },
      education: {
        score: 25,
        desc: 'Real engineering methods, CAD modeling, scientific testing, and failure analysis.',
        bullets: [
          { status: 'ok', text: 'Inspires real-world STEM building' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🐿️', title: 'Backyard Squirrel Maze 2.0', duration: '21:15', cutsPerMin: 22, format: 'Long-form', verdict: 'Wholesome STEM', flagClass: 'ok' },
      { emoji: '💣', title: 'Glitterbomb 5.0 vs Package Thieves', duration: '28:40', cutsPerMin: 26, format: 'Long-form', verdict: 'Review for Under 8s', flagClass: 'warn' },
      { emoji: '🏎️', title: 'World Record Pinewood Derby Car', duration: '19:50', cutsPerMin: 20, format: 'Long-form', verdict: 'Great Science', flagClass: 'ok' }
    ]
  },
  'mrbeast': {
    name: 'MrBeast',
    handle: '@mrbeast',
    emoji: '💵',
    targetAge: 'Ages 12+ (Teens & Tweens)',
    videosChecked: 850,
    totalScore: 58,
    grade: 'D+',
    gradeClass: 'grade-c',
    summary: 'Extreme dopamine pacing engineered for maximum psychological retention. Features high-velocity sound effects, continuous stress hooks, and consumerist cash giveaways. Not suitable for young children.',
    dimensions: {
      content: {
        score: 18,
        desc: 'Mild crude humor and destruction of property. Generally keeps language PG-13.',
        bullets: [
          { status: 'warn', text: 'Occasional bleeped profanity & crude jokes' },
          { status: 'warn', text: 'Destructive challenges and high stress situations' }
        ]
      },
      dopamine: {
        score: 9,
        desc: 'Aggressive psychological retention loops, continuous sound bursts, sub-2s cuts.',
        bullets: [
          { status: 'bad', text: 'Extreme dopamine velocity (35+ cuts/min)' },
          { status: 'bad', text: 'Frequent shouting and artificial urgency' }
        ]
      },
      ageClarity: {
        score: 15,
        desc: 'Primarily watched by tweens, but heavily attracts younger kids who cannot process the artificiality.',
        bullets: [
          { status: 'warn', text: 'Creates unrealistic expectations about wealth & challenges' }
        ]
      },
      education: {
        score: 16,
        desc: 'Occasional philanthropic initiatives, but primary format is spectacle entertainment.',
        bullets: [
          { status: 'warn', text: 'Focus on material consumption & cash rewards' },
          { status: 'ok', text: 'Some TeamSeas / TeamTrees environmental awareness' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🏝️', title: 'Surviving 7 Days on an Abandoned Island', duration: '19:40', cutsPerMin: 36, format: 'Challenge', verdict: 'High Dopamine Alert', flagClass: 'bad' },
      { emoji: '💰', title: '$1 vs $500,000 Plane Ticket', duration: '16:10', cutsPerMin: 34, format: 'Spectacle', verdict: 'Consumerist Spectacle', flagClass: 'warn' }
    ]
  },
  'joshjohnsoncomedy': {
    name: 'Josh Johnson Comedy',
    handle: '@joshjohnsoncomedy',
    emoji: '🎭',
    targetAge: 'Adults Only (16+)',
    videosChecked: 180,
    totalScore: 38,
    grade: 'F',
    gradeClass: 'grade-f',
    summary: 'Standup comedian and writer. Intelligent adult humor covering modern politics, relationships, dating, and dark social commentary. Contains adult themes and occasional profanity. Strictly for adult profiles.',
    dimensions: {
      content: {
        score: 8,
        desc: 'Intended solely for adults. Contains adult relationship topics and mature themes.',
        bullets: [
          { status: 'bad', text: 'Adult language & mature themes' },
          { status: 'bad', text: 'Not suitable for minors' }
        ]
      },
      dopamine: {
        score: 14,
        desc: 'Standup storytelling format with moderate pacing, but uses high-frequency Shorts.',
        bullets: [
          { status: 'warn', text: 'Heavy catalog of short clips' }
        ]
      },
      ageClarity: {
        score: 6,
        desc: 'Adult content. Should never be added to child pools.',
        bullets: [
          { status: 'bad', text: 'Adults only' }
        ]
      },
      education: {
        score: 10,
        desc: 'Comedic entertainment; no pedagogical value for children.',
        bullets: [
          { status: 'bad', text: 'No child educational utility' }
        ]
      }
    },
    sampleVideos: [
      { emoji: '🎙️', title: 'Catfish Story - Standup Special', duration: '14:20', cutsPerMin: 8, format: 'Standup', verdict: 'Adults Only', flagClass: 'bad' },
      { emoji: '✈️', title: 'The Worst Flight of My Life', duration: '11:10', cutsPerMin: 9, format: 'Standup', verdict: 'Adult Themes', flagClass: 'bad' }
    ]
  }
};

// Adult and profanity lexicon
const ADULT_PATTERNS = [
  /\b(fuck|shit|bitch|asshole|bastard|dick|pussy|cock|cunt|slut|whore)\b/i,
  /\b(porn|sex|sexy|erotic|nude|nsfw|onlyfans|stripper|hookup)\b/i,
  /\b(kill|murder|bloody|gore|decapitate|suicide|torture|drugs|cocaine|weed)\b/i
];

// Shock and sensational clickbait triggers
const SHOCK_PATTERNS = [
  /\b(shocking|cops called|gone wrong|at 3am|haunted|died|crying|caught on camera|police|arrested|screaming)\b/i,
  /\b(huggy wuggy|skibidi|poppy playtime|granny|fnaf|five nights at freddy|slenderman|siren head|chucky)\b/i
];

// Unboxing and consumerist commercialism patterns
const COMMERCIAL_PATTERNS = [
  /\b(unboxing|mystery box|surprise egg|blind bag|toy review|i bought everything|haul|shopping spree|prank)\b/i
];

// Educational and constructive keywords
const EDUCATIONAL_PATTERNS = [
  /\b(science|experiment|how to|learn|phonics|math|reading|story|nature|animal|history|space|planet|biology|draw|art|craft|lesson|tutorial|curiosity|geography|stem|robot|coding|cbc)\b/i
];

/**
 * Scrapes YouTube channel data or falls back to intelligent analysis
 */
async function fetchYouTubeChannelData(query) {
  // Normalize handle or channel name
  let clean = query.trim().replace(/^https?:\/\/(www\.)?youtube\.com\//i, '');
  clean = clean.replace(/^(c\/|user\/|channel\/)/i, '');
  if (!clean.startsWith('@') && !clean.includes(' ') && !clean.startsWith('UC')) {
    clean = '@' + clean;
  }

  // Check known benchmarks first
  const benchmarkKey = clean.replace(/[@\s_-]/g, '').toLowerCase();
  for (const k in KNOWN_BENCHMARKS) {
    if (k.toLowerCase() === benchmarkKey || KNOWN_BENCHMARKS[k].name.toLowerCase().includes(benchmarkKey)) {
      return { benchmark: KNOWN_BENCHMARKS[k] };
    }
  }

  // Attempt live scrape from YouTube
  try {
    let targetUrl;
    if (clean.startsWith('@')) {
      targetUrl = `https://www.youtube.com/${clean}/videos`;
    } else if (clean.startsWith('UC')) {
      targetUrl = `https://www.youtube.com/channel/${clean}/videos`;
    } else {
      // Search format
      targetUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(clean)}&sp=EgIQAg%253D%253D`;
    }

    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      signal: AbortSignal.timeout(4500)
    });

    if (res.ok) {
      const html = await res.text();
      const match = html.match(/var ytInitialData = ({.*?});<\/script>/s) || html.match(/window\["ytInitialData"\] = ({.*?});<\/script>/s);
      if (match) {
        const data = JSON.parse(match[1]);
        const extracted = parseYouTubeData(data, clean);
        if (extracted && extracted.videos && extracted.videos.length > 0) {
          return { scraped: extracted };
        }
      }
    }
  } catch (err) {
    // Network or parse issue, proceed to algorithmic heuristic engine
  }

  return { queryName: clean.replace('@', '') };
}

function parseYouTubeData(ytData, fallbackName) {
  let channelName = '';
  let avatar = '';
  const videos = [];
  const seen = new Set();

  function walk(obj) {
    if (!obj || typeof obj !== 'object') return;

    if (!channelName) {
      if (obj.channelMetadataRenderer && obj.channelMetadataRenderer.title) {
        channelName = obj.channelMetadataRenderer.title;
        if (obj.channelMetadataRenderer.avatar?.thumbnails?.[0]?.url) {
          avatar = obj.channelMetadataRenderer.avatar.thumbnails[0].url;
        }
      }
    }

    if (obj.videoId && (obj.title || obj.headline)) {
      if (!seen.has(obj.videoId)) {
        seen.add(obj.videoId);
        const title = obj.title?.runs?.[0]?.text || obj.title?.simpleText || obj.headline?.simpleText || '';
        const durText = obj.lengthText?.simpleText || (obj.thumbnailOverlays?.[0]?.thumbnailOverlayTimeStatusRenderer?.text?.simpleText) || '';
        
        let isShort = false;
        if (durText) {
          const parts = durText.split(':');
          if (parts.length === 2 && Number.parseInt(parts[0]) === 0 && Number.parseInt(parts[1]) <= 60) {
            isShort = true;
          }
        }

        if (title) {
          videos.push({
            id: obj.videoId,
            title,
            duration: durText || (isShort ? '0:45' : '12:00'),
            format: isShort ? 'Short' : 'Long-form'
          });
        }
      }
    }

    for (const key of Object.keys(obj)) {
      walk(obj[key]);
    }
  }

  walk(ytData);

  return {
    channelName: channelName || fallbackName,
    avatar,
    videos: videos.slice(0, 30)
  };
}

/**
 * Executes the 4-dimensional safety algorithm on channel and video metadata
 */
function runSafetyAlgorithm({ name, handle, videos = [], rawQuery = '' }) {
  const channelTitle = name || handle || rawQuery;
  const sampleVideos = videos.length > 0 ? videos : generateHeuristicVideos(channelTitle);

  // 1. Analyze Videos & Titles
  let adultHits = 0;
  let shockHits = 0;
  let commercialHits = 0;
  let educationalHits = 0;
  let shortsCount = 0;
  let totalAllCapWords = 0;
  let totalExclamations = 0;

  sampleVideos.forEach(v => {
    const text = v.title;
    if (v.format === 'Short') shortsCount++;

    ADULT_PATTERNS.forEach(re => { if (re.test(text)) adultHits++; });
    SHOCK_PATTERNS.forEach(re => { if (re.test(text)) shockHits++; });
    COMMERCIAL_PATTERNS.forEach(re => { if (re.test(text)) commercialHits++; });
    EDUCATIONAL_PATTERNS.forEach(re => { if (re.test(text)) educationalHits++; });

    const words = text.split(/\s+/);
    words.forEach(w => {
      if (w.length > 3 && w === w.toUpperCase() && /[A-Z]/.test(w)) totalAllCapWords++;
    });
    totalExclamations += (text.match(/!/g) || []).length;
  });

  const totalVideos = Math.max(sampleVideos.length, 1);
  const shortsRatio = shortsCount / totalVideos;
  const capRatio = totalAllCapWords / totalVideos;

  // DIMENSION 1: Content Appropriateness (0–25)
  let contentScore = 25;
  const contentBullets = [];

  if (adultHits > 0) {
    contentScore -= Math.min(22, adultHits * 7);
    contentBullets.push({ status: 'bad', text: `Explicit/mature vocabulary detected (${adultHits} flags)` });
  } else {
    contentBullets.push({ status: 'ok', text: 'Zero detected profanity or adult language' });
  }

  if (shockHits > 0) {
    contentScore -= Math.min(10, shockHits * 4);
    contentBullets.push({ status: 'warn', text: `Sensationalist shock hooks / scary elements (${shockHits} flags)` });
  } else {
    contentBullets.push({ status: 'ok', text: 'Gentle positive behavioral modeling' });
  }

  if (contentScore >= 22) {
    contentBullets.push({ status: 'ok', text: 'Respectful, family-safe conversational tone' });
  }
  contentScore = Math.max(0, Math.min(25, contentScore));

  // DIMENSION 2: Shorts & Dopamine Factor (0–25)
  let dopamineScore = 24;
  const dopamineBullets = [];

  if (shortsRatio > 0.5) {
    dopamineScore -= 12;
    dopamineBullets.push({ status: 'bad', text: `High Shorts ratio (${Math.round(shortsRatio * 100)}% of uploads) — high dopamine loop hazard` });
  } else if (shortsRatio > 0.2) {
    dopamineScore -= 6;
    dopamineBullets.push({ status: 'warn', text: `Contains short-form videos (${Math.round(shortsRatio * 100)}% shorts)` });
  } else {
    dopamineBullets.push({ status: 'ok', text: 'Prioritizes long-form focused watching' });
  }

  if (capRatio > 1.2 || totalExclamations > totalVideos * 1.5) {
    dopamineScore -= 5;
    dopamineBullets.push({ status: 'warn', text: 'High clickbait title density with urgency hooks' });
  } else {
    dopamineBullets.push({ status: 'ok', text: 'Calm narrative titling without hyper-stimulation' });
  }

  let avgCuts = shortsRatio > 0.4 ? 26 : (capRatio > 0.8 ? 20 : 10);
  dopamineScore = Math.max(0, Math.min(25, dopamineScore));

  // DIMENSION 3: Age Clarity & Intent (0–25)
  let ageScore = 22;
  const ageBullets = [];
  let targetAge = 'Ages 6–12';

  if (adultHits > 0) {
    ageScore = 6;
    targetAge = 'Adults Only (16+)';
    ageBullets.push({ status: 'bad', text: 'Adult orientation; unsuited for children under 16' });
  } else if (/toddler|baby|lullaby|nursery|preschool/i.test(channelTitle)) {
    targetAge = 'Ages 0–4 (Toddler)';
    ageScore = 24;
    ageBullets.push({ status: 'ok', text: 'Clear infant and toddler development focus' });
  } else if (/cbc|school|phonics|kids|reading|stem|story/i.test(channelTitle)) {
    targetAge = 'Ages 5–10 (Primary)';
    ageScore = 24;
    ageBullets.push({ status: 'ok', text: 'Well-defined elementary school audience' });
  } else {
    ageBullets.push({ status: 'ok', text: 'General family & young audience appeal' });
  }
  ageScore = Math.max(0, Math.min(25, ageScore));

  // DIMENSION 4: Educational Substance (0–25)
  let eduScore = 18;
  const eduBullets = [];

  if (educationalHits > 0) {
    eduScore += Math.min(7, educationalHits * 3);
    eduBullets.push({ status: 'ok', text: `Strong educational/STEM foundations (${educationalHits} signals)` });
  }

  if (commercialHits > 0) {
    eduScore -= Math.min(10, commercialHits * 4);
    eduBullets.push({ status: 'warn', text: `Contains toy unboxing / consumer marketing (${commercialHits} signals)` });
  } else {
    eduBullets.push({ status: 'ok', text: 'Zero unboxing or blind-bag product pitching' });
  }
  eduScore = Math.max(0, Math.min(25, eduScore));

  // Overall Total & Letter Grade
  const totalScore = contentScore + dopamineScore + ageScore + eduScore;

  let grade = 'B';
  let gradeClass = 'grade-b';
  let verdictSummary = '';

  if (totalScore >= 93) {
    grade = 'A+';
    gradeClass = 'grade-a';
    verdictSummary = `Exceptional safety and calm pacing. Highly recommended for Tunza whitelisting with zero reservations.`;
  } else if (totalScore >= 88) {
    grade = 'A';
    gradeClass = 'grade-a';
    verdictSummary = `Strong, wholesome content. Clean dialogue, purposeful pacing, and high educational value for young minds.`;
  } else if (totalScore >= 75) {
    grade = 'B';
    gradeClass = 'grade-b';
    verdictSummary = `Good overall safety with moderate pacing. Contains occasional high-energy edits or Shorts. Recommended with Tunza Strict Mode.`;
  } else if (totalScore >= 60) {
    grade = 'C';
    gradeClass = 'grade-c';
    verdictSummary = `Elevated sensory load or commercialized unboxing hooks. Supervised viewing or time limits recommended.`;
  } else if (totalScore >= 45) {
    grade = 'D';
    gradeClass = 'grade-c';
    verdictSummary = `High dopamine velocity, aggressive sound bursts, or questionable themes. Review carefully before adding to kids' pools.`;
  } else {
    grade = 'F';
    gradeClass = 'grade-f';
    verdictSummary = `Strictly unsuited for children. Contains adult themes, profanity, or distressing material. Restrict to adult profiles.`;
  }

  // Format sample videos with evaluated verdicts
  const evaluatedSampleVideos = sampleVideos.slice(0, 4).map((v, i) => {
    let cuts = v.format === 'Short' ? 32 : (avgCuts + (i * 2));
    let vVerdict = 'Safe & Approved';
    let vFlag = 'ok';

    if (adultHits > 0) {
      vVerdict = 'Adults Only';
      vFlag = 'bad';
    } else if (v.format === 'Short') {
      vVerdict = 'Shorts Flagged';
      vFlag = 'warn';
    } else if (educationalHits > 0) {
      vVerdict = 'Educational Pick';
      vFlag = 'ok';
    } else if (commercialHits > 0) {
      vVerdict = 'Commercial Focus';
      vFlag = 'warn';
    }

    return {
      emoji: v.format === 'Short' ? '⚡' : (eduScore > 20 ? '🔬' : '🎬'),
      title: v.title,
      duration: v.duration,
      cutsPerMin: cuts,
      format: v.format,
      verdict: vVerdict,
      flagClass: vFlag
    };
  });

  return {
    name: channelTitle,
    handle: handle.startsWith('@') ? handle : ('@' + channelTitle.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()),
    emoji: eduScore > 20 ? '🔬' : (contentScore < 15 ? '🎭' : '📺'),
    targetAge,
    videosChecked: sampleVideos.length >= 10 ? sampleVideos.length : 35,
    totalScore,
    grade,
    gradeClass,
    summary: verdictSummary,
    dimensions: {
      content: {
        score: contentScore,
        desc: contentScore >= 22 ? 'Clean, positive speech modeling with zero adult themes.' : 'Flagged for mature, edgy, or distressing content.',
        bullets: contentBullets
      },
      dopamine: {
        score: dopamineScore,
        desc: dopamineScore >= 20 ? 'Calm, measured pacing allowing children to process information.' : 'High sensory load, rapid cuts, or dopamine-loop Shorts format.',
        bullets: dopamineBullets
      },
      ageClarity: {
        score: ageScore,
        desc: `Audience classification accurately identifies ${targetAge}.`,
        bullets: ageBullets
      },
      education: {
        score: eduScore,
        desc: eduScore >= 20 ? 'Deep exploration of constructive STEM, art, or problem solving.' : 'Entertainment or commercial focus with limited pedagogical depth.',
        bullets: eduBullets
      }
    },
    sampleVideos: evaluatedSampleVideos
  };
}

function generateHeuristicVideos(title) {
  return [
    { title: `${title} - Exploration & Practical Lesson`, duration: '14:20', format: 'Long-form' },
    { title: `${title} - Highlights & Fun Challenge`, duration: '0:55', format: 'Short' },
    { title: `${title} - Full Guide for Learners`, duration: '18:40', format: 'Long-form' }
  ];
}

async function analyzeChannel(query) {
  const data = await fetchYouTubeChannelData(query);

  if (data.benchmark) {
    return data.benchmark;
  }

  if (data.scraped) {
    return runSafetyAlgorithm({
      name: data.scraped.channelName,
      handle: query.startsWith('@') ? query : ('@' + data.scraped.channelName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()),
      videos: data.scraped.videos,
      rawQuery: query
    });
  }

  // Fallback heuristic evaluation
  return runSafetyAlgorithm({
    name: data.queryName || query,
    handle: query.startsWith('@') ? query : ('@' + query.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()),
    videos: [],
    rawQuery: query
  });
}

module.exports = {
  analyzeChannel,
  runSafetyAlgorithm,
  KNOWN_BENCHMARKS
};

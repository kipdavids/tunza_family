const bcrypt = require('bcryptjs');
const { db, initDb } = require('./db');

async function seed() {
  await initDb();

  console.log('🌱 Seeding Tunza household data...');

  // 1. Account
  const accountId = 'acc_household_1';
  await db.execute({
    sql: `INSERT OR REPLACE INTO accounts (id, name, household_name) VALUES (?, ?, ?)`,
    args: [accountId, 'David Kimutai', 'The Kimutai Household']
  });

  // 2. Pools
  const pools = [
    { id: 'pool_shared', name: 'Household Shared', description: 'Curated pool shared by adults for whole family viewing', is_shared: 1, is_personal: 0, owner: null },
    { id: 'pool_baby', name: 'Baby Sensory & Lullabies', description: 'High contrast visual songs & soothing bedtime tunes (0-2 yrs)', is_shared: 0, is_personal: 0, owner: null },
    { id: 'pool_amani', name: 'Junior STEM & Stories', description: 'Fun science, manners, creative building, and bedtime stories (6-9 yrs)', is_shared: 0, is_personal: 0, owner: null },
    { id: 'pool_baraka', name: 'Teen Coding & Documentaries', description: 'In-depth science, tech, wildlife, and history (13-17 yrs)', is_shared: 0, is_personal: 0, owner: null },
    { id: 'pool_david_private', name: "David's Private Playlist", description: 'Personal saved videos awaiting review or private viewing', is_shared: 0, is_personal: 1, owner: 'prof_david' },
    { id: 'pool_spouse_private', name: "Spouse's Private Playlist", description: 'Personal saved videos for private viewing', is_shared: 0, is_personal: 1, owner: 'prof_spouse' },
  ];

  for (const p of pools) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO pools (id, account_id, name, description, is_shared, is_personal, owner_profile_id) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [p.id, accountId, p.name, p.description, p.is_shared, p.is_personal, p.owner]
    });
  }

  // 3. Profiles (PIN: 1234)
  const pinHash = await bcrypt.hash('1234', 10);
  const profiles = [
    { id: 'prof_david', name: 'David', avatar: '👨‍💻', type: 'adult', age_band: null, pin_hash: pinHash, playlist: 'pool_david_private', pools: ['pool_shared', 'pool_david_private', 'pool_baby', 'pool_amani', 'pool_baraka'] },
    { id: 'prof_spouse', name: 'Spouse', avatar: '👩‍🏫', type: 'adult', age_band: null, pin_hash: pinHash, playlist: 'pool_spouse_private', pools: ['pool_shared', 'pool_spouse_private', 'pool_baby', 'pool_amani', 'pool_baraka'] },
    { id: 'prof_baby', name: 'Baby (8mo)', avatar: '👶', type: 'child', age_band: '0-2', pin_hash: null, playlist: null, pools: ['pool_baby'] },
    { id: 'prof_amani', name: 'Amani (6yo)', avatar: '👧', type: 'child', age_band: '6-9', pin_hash: null, playlist: null, pools: ['pool_amani', 'pool_shared'] },
    { id: 'prof_baraka', name: 'Baraka (14yo)', avatar: '🧑‍🎓', type: 'child', age_band: '13-17', pin_hash: null, playlist: null, pools: ['pool_baraka', 'pool_shared'] },
  ];

  for (const pr of profiles) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO profiles (id, account_id, name, avatar, type, age_band, pin_hash, personal_playlist_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [pr.id, accountId, pr.name, pr.avatar, pr.type, pr.age_band, pr.pin_hash, pr.playlist]
    });

    for (const poolId of pr.pools) {
      await db.execute({
        sql: `INSERT OR REPLACE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
        args: [pr.id, poolId]
      });
    }
  }

  // 4. Videos
  const videos = [
    // Baby (0-2)
    {
      id: 'vid_1',
      source_url: 'https://www.youtube.com/watch?v=yCjJyiqpAuU',
      platform: 'youtube',
      platform_video_id: 'yCjJyiqpAuU',
      title: 'Twinkle Twinkle Little Star | Super Simple Songs',
      thumbnail: 'https://img.youtube.com/vi/yCjJyiqpAuU/hqdefault.jpg',
      duration: '02:33',
      author: 'Super Simple Songs',
      category_tags: JSON.stringify(['bedtime', 'music', 'lullaby']),
      age_band_min: '0-2',
      age_band_max: '3-5',
      added_by: 'prof_david',
      pools: ['pool_baby', 'pool_shared']
    },
    {
      id: 'vid_2',
      source_url: 'https://www.youtube.com/watch?v=e_04ZrNroTo',
      platform: 'youtube',
      platform_video_id: 'e_04ZrNroTo',
      title: 'Wheels on the Bus | Playful Nursery Rhyme',
      thumbnail: 'https://img.youtube.com/vi/e_04ZrNroTo/hqdefault.jpg',
      duration: '03:15',
      author: 'CoComelon',
      category_tags: JSON.stringify(['music', 'sensory', 'fun']),
      age_band_min: '0-2',
      age_band_max: '3-5',
      added_by: 'prof_spouse',
      pools: ['pool_baby']
    },
    // Amani (6-9)
    {
      id: 'vid_3',
      source_url: 'https://www.youtube.com/watch?v=y94i6Jv9cEw',
      platform: 'youtube',
      platform_video_id: 'y94i6Jv9cEw',
      title: 'How Do Airplanes Fly? | SciShow Kids',
      thumbnail: 'https://img.youtube.com/vi/y94i6Jv9cEw/hqdefault.jpg',
      duration: '04:12',
      author: 'SciShow Kids',
      category_tags: JSON.stringify(['stem', 'science', 'curiosity']),
      age_band_min: '3-5',
      age_band_max: '6-9',
      added_by: 'prof_david',
      pools: ['pool_amani', 'pool_shared']
    },
    {
      id: 'vid_4',
      source_url: 'https://www.youtube.com/watch?v=2W85Dwxx218',
      platform: 'youtube',
      platform_video_id: '2W85Dwxx218',
      title: 'Why Do We Dream When We Sleep? | Mystery Doug',
      thumbnail: 'https://img.youtube.com/vi/2W85Dwxx218/hqdefault.jpg',
      duration: '05:30',
      author: 'Mystery Doug',
      category_tags: JSON.stringify(['bedtime', 'science', 'manners']),
      age_band_min: '6-9',
      age_band_max: '10-12',
      added_by: 'prof_spouse',
      pools: ['pool_amani']
    },
    // Baraka (13-17)
    {
      id: 'vid_5',
      source_url: 'https://www.youtube.com/watch?v=X9otDixAtFw',
      platform: 'youtube',
      platform_video_id: 'X9otDixAtFw',
      title: 'What Is Something, and How Did It Form? | Kurzgesagt',
      thumbnail: 'https://img.youtube.com/vi/X9otDixAtFw/hqdefault.jpg',
      duration: '10:45',
      author: 'Kurzgesagt – In a Nutshell',
      category_tags: JSON.stringify(['documentary', 'physics', 'deep-dive']),
      age_band_min: '10-12',
      age_band_max: '13-17',
      added_by: 'prof_david',
      pools: ['pool_baraka', 'pool_shared']
    },
    {
      id: 'vid_6',
      source_url: 'https://www.youtube.com/watch?v=mCq8-xTH7jA',
      platform: 'youtube',
      platform_video_id: 'mCq8-xTH7jA',
      title: 'How Computers Work: What Makes a Computer, a Computer?',
      thumbnail: 'https://img.youtube.com/vi/mCq8-xTH7jA/hqdefault.jpg',
      duration: '06:20',
      author: 'Code.org',
      category_tags: JSON.stringify(['coding', 'stem', 'technology']),
      age_band_min: '10-12',
      age_band_max: '13-17',
      added_by: 'prof_david',
      pools: ['pool_baraka']
    },
    // Vimeo sample
    {
      id: 'vid_7',
      source_url: 'https://vimeo.com/76979871',
      platform: 'vimeo',
      platform_video_id: '76979871',
      title: 'The Ocean Life & Coral Reefs',
      thumbnail: 'https://i.vimeocdn.com/video/452001751-640.jpg',
      duration: '03:40',
      author: 'Nature Cinematics',
      category_tags: JSON.stringify(['nature', 'animals', 'peaceful']),
      age_band_min: '0-2',
      age_band_max: '13-17',
      added_by: 'prof_david',
      pools: ['pool_shared', 'pool_david_private']
    }
  ];

  for (const v of videos) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO videos (id, account_id, source_url, platform, platform_video_id, title, thumbnail, duration, author, category_tags, age_band_min, age_band_max, added_by_profile_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [v.id, accountId, v.source_url, v.platform, v.platform_video_id, v.title, v.thumbnail, v.duration, v.author, v.category_tags, v.age_band_min, v.age_band_max, v.added_by]
    });

    for (const poolId of v.pools) {
      await db.execute({
        sql: `INSERT OR REPLACE INTO video_pools (video_id, pool_id) VALUES (?, ?)`,
        args: [v.id, poolId]
      });
    }
  }

  // 5. Default API Token for Desktop Extension & Mobile Shortcuts
  const defaultToken = 'tunza_ext_dev_token_123';
  await db.execute({
    sql: `INSERT OR REPLACE INTO api_tokens (id, account_id, profile_id, token, name) VALUES (?, ?, ?, ?, ?)`,
    args: ['tok_ext_1', accountId, 'prof_david', defaultToken, "David's Chrome Extension & Shortcuts"]
  });

  console.log('✅ Seed completed successfully!');
  console.log('   - Account: The Kimutai Household (ID: acc_household_1)');
  console.log('   - Adult PIN: 1234 (David & Spouse)');
  console.log('   - Extension Dev Token: tunza_ext_dev_token_123');
}

if (require.main === module) {
  seed().catch(err => {
    console.error('❌ Seed error:', err);
    process.exit(1);
  });
}

module.exports = { seed };

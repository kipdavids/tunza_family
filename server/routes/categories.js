const express = require('express');
const router = express.Router();
const { db } = require('../db');

// Helper to slugify string
function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

// GET /api/categories - list all categories with video count
router.get('/', async (req, res) => {
  try {
    const accountId = req.session?.account_id || null;
    if (!accountId) return res.status(401).json({ error: 'Sign in to view family tags.' });

    const catResult = await db.execute({
      sql: `
        SELECT * FROM categories 
        WHERE account_id = ? OR is_system = 1
        ORDER BY is_system DESC, name ASC
      `,
      args: [accountId]
    });

    // Fetch all videos to calculate category counts accurately
    const vidResult = await db.execute({
      sql: `SELECT category_tags FROM videos WHERE account_id = ?`,
      args: [accountId]
    });

    const counts = {};
    for (const row of vidResult.rows) {
      let tags = [];
      try {
        tags = JSON.parse(row.category_tags || '[]');
      } catch (e) {}
      for (const t of tags) {
        counts[t] = (counts[t] || 0) + 1;
      }
    }

    const categories = catResult.rows.map(cat => ({
      ...cat,
      is_system: Boolean(cat.is_system),
      video_count: counts[cat.slug] || counts[cat.name.toLowerCase()] || 0
    }));

    res.json(categories);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/categories - create new category
router.post('/', async (req, res) => {
  try {
    const accountId = req.session?.account_id;
    if (!accountId || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
    if (!accountId) return res.status(400).json({ error: 'Account context is required' });
    const { name, icon = '🏷️', description = '', age_band = 'all' } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const cleanName = name.trim();
    const slug = slugify(cleanName) || `cat-${Date.now()}`;
    const id = 'cat_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    // Check duplicate slug
    const existing = await db.execute({
      sql: `SELECT id FROM categories WHERE slug = ? AND (account_id = ? OR is_system = 1)`,
      args: [slug, accountId]
    });

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: `A category with identifier "${slug}" already exists.` });
    }

    await db.execute({
      sql: `
        INSERT INTO categories (id, account_id, name, slug, icon, description, age_band, is_system)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)
      `,
      args: [id, accountId, cleanName, slug, icon || '🏷️', description, age_band]
    });

    res.status(201).json({
      id,
      account_id: accountId,
      name: cleanName,
      slug,
      icon: icon || '🏷️',
      description,
      age_band,
      is_system: false,
      video_count: 0
    });
  } catch (err) {
    console.error('Error creating category:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/categories/:id - update category
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const accountId = req.session?.account_id;
    if (!accountId || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
    const { name, icon, description, age_band } = req.body;

    const existing = await db.execute({
      sql: `SELECT * FROM categories WHERE id = ? AND account_id = ?`,
      args: [id, accountId]
    });

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const current = existing.rows[0];
    const newName = name !== undefined ? name.trim() : current.name;
    const newIcon = icon !== undefined ? icon : current.icon;
    const newDesc = description !== undefined ? description : current.description;
    const newAge = age_band !== undefined ? age_band : current.age_band;

    await db.execute({
      sql: `
        UPDATE categories
        SET name = ?, icon = ?, description = ?, age_band = ?
        WHERE id = ? AND account_id = ?
      `,
      args: [newName, newIcon, newDesc, newAge, id, accountId]
    });

    res.json({
      ...current,
      name: newName,
      icon: newIcon,
      description: newDesc,
      age_band: newAge
    });
  } catch (err) {
    console.error('Error updating category:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/categories/:id - delete category
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const accountId = req.session?.account_id;
    if (!accountId || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
    const existing = await db.execute({
      sql: `SELECT * FROM categories WHERE id = ? AND account_id = ?`,
      args: [id, accountId]
    });

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const cat = existing.rows[0];

    await db.execute({
      sql: `DELETE FROM categories WHERE id = ? AND account_id = ?`,
      args: [id, accountId]
    });

    res.json({ success: true, message: `Category "${cat.name}" deleted successfully.` });
  } catch (err) {
    console.error('Error deleting category:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;


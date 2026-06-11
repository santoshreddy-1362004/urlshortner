const { nanoid } = require('nanoid');
const { pool } = require('../db');
const { client } = require('../redis');

exports.shortenUrl = async (req, res) => {
  const { originalUrl, customAlias } = req.body;
  if (!originalUrl) return res.status(400).json({ error: 'URL is required' });

  try {
    const shortId = customAlias ? customAlias.trim() : nanoid(6);
    
    // Validate custom alias (alphanumeric and hyphens only)
    if (customAlias && !/^[a-zA-Z0-9_-]+$/.test(shortId)) {
      return res.status(400).json({ error: 'Custom alias must be alphanumeric' });
    }

    // Check if shortId already exists
    const existing = await pool.query('SELECT short_id FROM urls WHERE short_id = $1', [shortId]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Short ID already exists' });
    }

    // Get the base URL from request origin (works in Codespaces, Docker, and localhost)
    const baseUrl = req.get('origin') || process.env.BASE_URL || 'http://localhost:5000';

    // Insert and return the new row (including initial clicks: 0)
    const result = await pool.query(
      'INSERT INTO urls (original_url, short_id) VALUES ($1, $2) RETURNING *',
      [originalUrl, shortId]
    );

    res.json({ 
      shortUrl: `${baseUrl}/${shortId}`, 
      clicks: result.rows[0].clicks 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.redirectUrl = async (req, res) => {
  const { shortId } = req.params;

  try {
    console.log(`🔍 [REDIRECT] Received request for shortId: ${shortId}`);

    // 1. Check Redis Cache (Blazing fast)
    const cachedUrl = await client.get(shortId);
    if (cachedUrl) {
      console.log(`⚡ [CACHE HIT] Redirecting ${shortId} to ${cachedUrl}`);
      // Async increment so we don't block the redirect
      pool.query('UPDATE urls SET clicks = clicks + 1 WHERE short_id = $1', [shortId]).catch(console.error);
      return res.redirect(302, cachedUrl); // 🟢 CHANGED TO 302
    }

    // 2. Check Database
    const result = await pool.query('SELECT original_url FROM urls WHERE short_id = $1', [shortId]);
    if (result.rows.length === 0) {
      console.log(`❌ [NOT FOUND] No URL found in DB for: ${shortId}`);
      return res.status(404).json({ error: 'URL not found' });
    }

    const originalUrl = result.rows[0].original_url;
    console.log(`✅ [DB HIT] Found in DB: ${originalUrl}`);

    // 3. Cache in Redis for 1 hour (3600 seconds)
    await client.setEx(shortId, 3600, originalUrl);

    // 4. Increment clicks in DB
    await pool.query('UPDATE urls SET clicks = clicks + 1 WHERE short_id = $1', [shortId]);

    console.log(`🚀 [REDIRECTING] Sending user to: ${originalUrl}`);
    res.redirect(302, originalUrl); // 🟢 CHANGED TO 302
  } catch (err) {
    console.error('❌ [SERVER ERROR] Redirect failed:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getUrlStats = async (req, res) => {
  const { shortId } = req.params;

  try {
    const result = await pool.query(
      'SELECT original_url, clicks, created_at FROM urls WHERE short_id = $1',
      [shortId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'URL not found' });
    }

    const { original_url, clicks, created_at } = result.rows[0];
    res.json({
      shortId,
      originalUrl: original_url,
      clicks,
      createdAt: created_at
    });
  } catch (err) {
    console.error('❌ [SERVER ERROR] Get stats failed:', err);
    res.status(500).json({ error: 'Server error' });
  }
};
const express = require('express');
const router = express.Router();
const { shortenUrl, getUrlStats } = require('../controllers/urlController');

router.post('/shorten', shortenUrl);
router.get('/stats/:shortId', getUrlStats);

module.exports = router;
const express = require('express');
const { generateToken } = require('../controllers/tokenController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/generate', auth, generateToken);

module.exports = router;

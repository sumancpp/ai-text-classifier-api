const router = require('express').Router();
const { classifyText } = require('../controllers/classify.controller');

router.post('/classify', classifyText);

module.exports = router;

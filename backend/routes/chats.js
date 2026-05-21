const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const auth = require('../middleware/auth');

router.get('/', auth, chatController.getChats);
router.get('/:contactId/messages', auth, chatController.getMessages);
router.post('/:contactId/messages', auth, chatController.sendMessage);

module.exports = router;

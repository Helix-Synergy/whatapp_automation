const express = require('express');
const router = express.Router();
const campaignController = require('../controllers/campaignController');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const allowedImages = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `campaign-${crypto.randomBytes(16).toString('hex')}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedImages[extension] || allowedImages[extension] !== file.mimetype) return cb(new Error('Only JPG, PNG, and WebP campaign images are allowed.'));
    return cb(null, true);
  }
});

router.post('/trigger', auth, upload.single('media'), campaignController.triggerCampaign);
router.get('/templates', auth, campaignController.getMetaTemplates);
router.get('/logs', auth, campaignController.getCampaignLogs);
router.get('/contact/:contactId', auth, campaignController.getContactMessages);
router.get('/:id/messages', auth, campaignController.getCampaignMessages);
router.get('/:id', auth, campaignController.getCampaignDetails);
module.exports = router;

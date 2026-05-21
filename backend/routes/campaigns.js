const express = require('express');
const router = express.Router();
const campaignController = require('../controllers/campaignController');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `campaign-${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

router.post('/trigger', auth, upload.single('media'), campaignController.triggerCampaign);
router.get('/templates', auth, campaignController.getMetaTemplates);
router.get('/logs', auth, campaignController.getCampaignLogs);
router.get('/:id', auth, campaignController.getCampaignDetails);
router.get('/:id/messages', auth, campaignController.getCampaignMessages);
router.get('/contact/:contactId', auth, campaignController.getContactMessages);

module.exports = router;

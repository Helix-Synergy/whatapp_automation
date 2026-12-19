const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const allowedTypes = {
  '.csv': ['text/csv', 'application/vnd.ms-excel', 'text/plain'],
  '.xls': ['application/vnd.ms-excel', 'application/octet-stream'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
};
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `contacts-${crypto.randomBytes(16).toString('hex')}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedTypes[extension] || !allowedTypes[extension].includes(file.mimetype)) return cb(new Error('Only CSV, XLS, and XLSX contact files are allowed.'));
    return cb(null, true);
  }
});

router.post('/upload', auth, upload.single('file'), contactController.uploadContacts);
router.get('/', auth, contactController.getContacts);
router.delete('/:id', auth, contactController.deleteContact);
module.exports = router;

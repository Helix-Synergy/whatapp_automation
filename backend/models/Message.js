const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  contactId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact', required: true },
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
  whatsappMessageId: { type: String, unique: true, sparse: true },
  message: { type: String, required: true },
  mediaUrl: { type: String },
  status: { type: String, enum: ['sent', 'failed', 'delivered', 'read'], default: 'sent' },
  error: { type: String },
  direction: { type: String, enum: ['outgoing', 'incoming'], default: 'outgoing' },
  sentAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Message', MessageSchema);

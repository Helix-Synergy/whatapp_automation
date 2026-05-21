const mongoose = require('mongoose');

const CampaignSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  messageTemplate: { type: String, required: true },
  status: { type: String, enum: ['pending', 'running', 'completed', 'failed'], default: 'pending' },
  totalContacts: { type: Number, default: 0 },
  sentCount: { type: Number, default: 0 },
  failedCount: { type: Number, default: 0 },
  mediaUrl: { type: String },
  logs: [{
    contactId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact' },
    status: { type: String, enum: ['sent', 'failed'] },
    error: { type: String },
    sentAt: { type: Date }
  }],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Campaign', CampaignSchema);

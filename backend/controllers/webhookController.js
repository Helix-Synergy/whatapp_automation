const Contact = require('../models/Contact');
const Message = require('../models/Message');
const User = require('../models/User');
const crypto = require('crypto');

// Verify Webhook for Meta
exports.verifyWebhook = (req, res) => {
  const verifyToken = process.env.VERIFY_TOKEN || process.env.WEBHOOK_VERIFY_TOKEN;
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (!verifyToken) return res.status(503).send('Webhook verification is not configured.');
  if (mode !== 'subscribe' || typeof token !== 'string' || typeof challenge !== 'string') return res.sendStatus(400);
  const expected = Buffer.from(verifyToken);
  const supplied = Buffer.from(token);
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return res.sendStatus(403);
  return res.status(200).send(challenge);
};

// Handle Incoming Webhook Events
exports.handleWebhookEvent = async (req, res) => {
  try {
    const appSecret = process.env.META_APP_SECRET;
    const header = req.get('X-Hub-Signature-256') || '';
    const signature = header.startsWith('sha256=') ? header.slice(7) : '';
    if (!appSecret) return res.status(503).send('Webhook signature verification is not configured.');
    if (!Buffer.isBuffer(req.rawBody) || !/^[a-f0-9]{64}$/i.test(signature)) return res.status(401).send('A valid Meta webhook signature is required.');
    const expected = crypto.createHmac('sha256', appSecret).update(req.rawBody).digest();
    const supplied = Buffer.from(signature, 'hex');
    if (supplied.length !== expected.length || !crypto.timingSafeEqual(expected, supplied)) return res.status(401).send('Invalid webhook signature.');
    const body = req.body;
    if (!body || body.object !== 'whatsapp_business_account' || !Array.isArray(body.entry)) return res.sendStatus(404);

    if (body.object === 'whatsapp_business_account') {
      for (const entry of body.entry) {
        if (!Array.isArray(entry.changes)) continue;
        for (const change of entry.changes) {
          const value = change.value;
          
          // 1. Handle incoming messages
          if (value.messages && value.messages.length > 0) {
            for (const msg of value.messages) {
              await processIncomingMessage(msg, value.contacts);
            }
          }

          // 2. Handle message status updates (delivered, read, failed)
          if (value.statuses && value.statuses.length > 0) {
            for (const status of value.statuses) {
              await processMessageStatus(status);
            }
          }
        }
      }
      res.sendStatus(200);
    } else {
      res.sendStatus(404);
    }
  } catch (error) {
    console.error('[Webhook] Error handling event:', error);
    res.sendStatus(500);
  }
};

// Helper: Process Incoming Message
const processIncomingMessage = async (msg, contactsInfo) => {
  const msgId = msg.id;

  // Deduplicate by message ID (Meta webhooks can retry)
  if (msgId) {
    const existingMessage = await Message.findOne({ whatsappMessageId: msgId });
    if (existingMessage) {
      console.log(`[Webhook] Duplicate incoming message ${msgId} ignored.`);
      return;
    }
  }

  const phone = msg.from; // Customer's phone number
  let text = '';
  
  if (msg.type === 'text') {
    text = msg.text.body;
  } else {
    text = `[Received ${msg.type} message]`; // Fallback for images, audio, etc.
  }

  // Find or create contact
  let contact = await Contact.findOne({ phone: phone });
  
  if (!contact) {
    // If contact is unknown, assign to the first user found (admin)
    const ownerUserId = process.env.WHATSAPP_OWNER_USER_ID;
    const adminUser = ownerUserId ? await User.findById(ownerUserId) : null;
    if (!adminUser) {
      console.error('[Webhook] WHATSAPP_OWNER_USER_ID is missing or does not identify a valid user.');
      return;
    }
    
    // Get profile name if available from webhook
    let contactName = phone;
    if (contactsInfo && contactsInfo.length > 0) {
      const info = contactsInfo.find(c => c.wa_id === phone);
      if (info && info.profile && info.profile.name) {
        contactName = info.profile.name;
      }
    }

    contact = new Contact({
      userId: adminUser._id,
      name: contactName,
      phone: phone,
      category: 'Inbound'
    });
    await contact.save();
    console.log(`[Webhook] Created new contact for ${phone}`);
  }

  // Create message record
  const incomingMessage = new Message({
    userId: contact.userId,
    contactId: contact._id,
    whatsappMessageId: msgId || undefined,
    message: text,
    direction: 'incoming',
    status: 'delivered', // Incoming messages are delivered to us
    sentAt: new Date(msg.timestamp * 1000) // Convert Unix timestamp to JS Date
  });

  await incomingMessage.save();
  console.log(`[Webhook] Saved incoming message from ${contact.name}: ${text}`);
};

// Helper: Process Message Status
const processMessageStatus = async (status) => {
  const msgId = status.id;
  const newStatus = status.status; // 'sent', 'delivered', 'read', 'failed'
  
  try {
    const updateFields = { status: newStatus };
    if (status.errors && status.errors.length > 0) {
      updateFields.error = status.errors[0].message || status.errors[0].title;
      updateFields.status = 'failed';
    }
    
    const message = await Message.findOneAndUpdate(
      { whatsappMessageId: msgId },
      updateFields,
      { new: true }
    );
    
    if (message) {
      console.log(`[Webhook] Updated message ${msgId} status to: ${updateFields.status}`);
    } else {
      console.log(`[Webhook] Message with ID ${msgId} not found in DB`);
    }
  } catch (error) {
    console.error(`[Webhook] Error updating status for message ${msgId}:`, error);
  }
};

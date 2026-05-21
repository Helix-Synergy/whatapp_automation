const Contact = require('../models/Contact');
const Message = require('../models/Message');
const User = require('../models/User');

// Verify Webhook for Meta
exports.verifyWebhook = (req, res) => {
  const verify_token = process.env.VERIFY_TOKEN || process.env.WEBHOOK_VERIFY_TOKEN;

  let mode = req.query['hub.mode'];
  let token = req.query['hub.verify_token'];
  let challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === verify_token) {
      console.log('[Webhook] Verified Successfully');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
};

// Handle Incoming Webhook Events
exports.handleWebhookEvent = async (req, res) => {
  try {
    const body = req.body;

    if (body.object === 'whatsapp_business_account') {
      for (const entry of body.entry) {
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
    const adminUser = await User.findOne({});
    if (!adminUser) {
      console.error('[Webhook] No admin user found to assign new contact.');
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

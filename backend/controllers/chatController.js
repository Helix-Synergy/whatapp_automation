const Message = require('../models/Message');
const Contact = require('../models/Contact');
const axios = require('axios');

// Get all contacts that have messages, sorted by most recent
exports.getChats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Aggregate to find the latest message per contact
    const latestMessages = await Message.aggregate([
      { $match: { userId: new (require('mongoose').Types.ObjectId)(userId) } },
      { $sort: { sentAt: -1 } },
      {
        $group: {
          _id: '$contactId',
          latestMessage: { $first: '$$ROOT' }
        }
      }
    ]);

    const contactIds = latestMessages.map(m => m._id);
    const contacts = await Contact.find({ _id: { $in: contactIds }, userId });

    // Map contacts to their latest message for easy sorting on frontend
    const chats = contacts.map(contact => {
      const msgData = latestMessages.find(m => m._id.toString() === contact._id.toString());
      return {
        ...contact.toObject(),
        latestMessage: msgData ? msgData.latestMessage : null
      };
    });

    // Sort by latest message date descending
    chats.sort((a, b) => {
      if (!a.latestMessage) return 1;
      if (!b.latestMessage) return -1;
      return new Date(b.latestMessage.sentAt) - new Date(a.latestMessage.sentAt);
    });

    res.json(chats);
  } catch (err) {
    console.error('[Chat] Error getting chats:', err);
    res.status(500).send('Server Error');
  }
};

// Get messages for a specific contact
exports.getMessages = async (req, res) => {
  try {
    const messages = await Message.find({ contactId: req.params.contactId, userId: req.user.id })
      .sort({ sentAt: 1 });
    res.json(messages);
  } catch (err) {
    console.error('[Chat] Error getting messages:', err);
    res.status(500).send('Server Error');
  }
};

// Send a manual reply to a contact
exports.sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const contactId = req.params.contactId;

    const contact = await Contact.findOne({ _id: contactId, userId: req.user.id });
    if (!contact) {
      return res.status(404).json({ msg: 'Contact not found' });
    }

    const phoneId = process.env.WHATSAPP_PHONE_ID;
    const token = process.env.WHATSAPP_TOKEN;
    
    if (!phoneId || !token) {
      return res.status(500).json({ msg: 'WhatsApp API credentials missing' });
    }

    const formattedPhone = contact.phone.replace(/\D/g, '');
    const url = `https://graph.facebook.com/v17.0/${phoneId}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'text',
      text: {
        preview_url: false,
        body: message
      }
    };

    // Send to Meta API
    const response = await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    const whatsappMessageId = response.data?.messages?.[0]?.id || undefined;

    // Save outgoing message to DB
    const newMessage = new Message({
      userId: req.user.id,
      contactId: contact._id,
      whatsappMessageId: whatsappMessageId,
      message: message,
      direction: 'outgoing',
      status: 'sent',
      sentAt: new Date()
    });

    await newMessage.save();

    res.json({ success: true, message: newMessage });
  } catch (err) {
    console.error('[Chat] Error sending message:', err.response?.data || err.message);
    res.status(500).json({ msg: err.response?.data?.error?.message || 'Failed to send message' });
  }
};

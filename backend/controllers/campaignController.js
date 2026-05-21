const Campaign = require('../models/Campaign');
const Contact = require('../models/Contact');
const Message = require('../models/Message');
const axios = require('axios');

// Send message using Meta Official WhatsApp Cloud API
const sendWhatsAppMessage = async (phone, message, mediaUrl, req, templateConfig = null) => {
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  const token = process.env.WHATSAPP_TOKEN;
  
  if (!phoneId || !token) {
    console.error('[WhatsApp API] Missing WHATSAPP_PHONE_ID or WHATSAPP_TOKEN in .env');
    return { success: false, error: 'Missing API Credentials' };
  }

  // Format phone number (remove +, spaces, etc.)
  const formattedPhone = phone.replace(/\D/g, '');

  const url = `https://graph.facebook.com/v17.0/${phoneId}/messages`;
  
  let payload;

  if (templateConfig) {
    payload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'template',
      template: {
        name: templateConfig.name,
        language: {
          code: templateConfig.languageCode || 'en_US'
        },
        components: []
      }
    };

    if (templateConfig.parameters && templateConfig.parameters.length > 0) {
      payload.template.components.push({
        type: 'body',
        parameters: templateConfig.parameters.map(param => ({
          type: 'text',
          text: String(param)
        }))
      });
    }
  } else if (mediaUrl) {
    // If it's already a full URL (starts with http), use it as is.
    // Otherwise, construct the URL using the base URL/host.
    const fullMediaUrl = mediaUrl.startsWith('http') 
      ? mediaUrl 
      : `${process.env.BASE_URL || `${req.protocol}://${req.get('host')}`}${mediaUrl}`;
    
    payload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'image',
      image: {
        link: fullMediaUrl,
        caption: message
      }
    };
  } else {
    payload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'text',
      text: {
        preview_url: false,
        body: message
      }
    };
  }

  try {
    const response = await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`[WhatsApp API] Successfully sent to ${formattedPhone}`);
    return { success: true, data: response.data };
  } catch (error) {
    console.error(`[WhatsApp API] Error sending to ${formattedPhone}:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.error?.message || error.message };
  }
};

exports.triggerCampaign = async (req, res) => {
  const { name, messageTemplate, category, mediaUrl: bodyMediaUrl, templateName, languageCode, parameterMappings } = req.body;
  let contactIds = req.body.contactIds;
  
  if (typeof contactIds === 'string') {
    try {
      contactIds = JSON.parse(contactIds);
    } catch (e) {
      contactIds = contactIds.split(',');
    }
  }

  let parsedMappings = [];
  if (parameterMappings) {
    try {
      parsedMappings = typeof parameterMappings === 'string' ? JSON.parse(parameterMappings) : parameterMappings;
    } catch (e) {
      console.error('[Campaign] Error parsing parameterMappings:', e);
    }
  }

  const mediaUrl = req.file ? `/uploads/${req.file.filename}` : bodyMediaUrl;

  try {
    let contacts = [];
    if (category) {
      contacts = await Contact.find({ userId: req.user.id, category: category });
    } else if (contactIds && contactIds.length > 0) {
      contacts = await Contact.find({ _id: { $in: contactIds }, userId: req.user.id });
    }

    if (contacts.length === 0) {
      return res.status(400).json({ msg: 'No valid contacts found for the selected audience' });
    }

    const campaign = new Campaign({
      userId: req.user.id,
      name,
      messageTemplate: templateName ? `[Template: ${templateName}] ${messageTemplate || ''}` : messageTemplate,
      mediaUrl,
      status: 'running',
      totalContacts: contacts.length
    });
    
    await campaign.save();
    
    // Respond immediately so frontend isn't blocked
    res.json({ msg: 'Campaign started', campaignId: campaign._id });

    // Background process to send messages
    (async () => {
      try {
        for (const contact of contacts) {
          try {
            // Resolve template positional parameters or free-text variables
            let personalizedMessage = '';
            let templateParameters = [];

            const attributesObj = contact.customAttributes instanceof Map 
              ? Object.fromEntries(contact.customAttributes)
              : (contact.customAttributes ? contact.customAttributes : {});

            if (templateName) {
              // Positional parameters mapping resolution
              if (parsedMappings && parsedMappings.length > 0) {
                templateParameters = parsedMappings.map(mappingPath => {
                  if (mappingPath === 'name') return contact.name;
                  if (mappingPath === 'phone') return contact.phone;
                  if (mappingPath === 'category') return contact.category || 'General';
                  if (mappingPath.startsWith('customAttributes.')) {
                    const key = mappingPath.substring('customAttributes.'.length);
                    return attributesObj[key] || '';
                  }
                  return '';
                });
              }

              // Reconstruct the message body locally for logging/chat history preview
              let resolvedText = messageTemplate || '';
              templateParameters.forEach((val, idx) => {
                const placeholder = `{{${idx + 1}}}`;
                resolvedText = resolvedText.split(placeholder).join(val);
              });
              personalizedMessage = resolvedText;
            } else {
              // Free-text variable replacement
              personalizedMessage = messageTemplate.replace(/\{\{name\}\}/g, contact.name);
              
              // Custom attribute replacement
              for (const [key, value] of Object.entries(attributesObj)) {
                 const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
                 personalizedMessage = personalizedMessage.replace(regex, value);
              }
            }

            const templateConfig = templateName ? {
              name: templateName,
              languageCode: languageCode || 'en_US',
              parameters: templateParameters
            } : null;

            const result = await sendWhatsAppMessage(contact.phone, personalizedMessage, campaign.mediaUrl, req, templateConfig);
            
            const whatsappMessageId = result.success && result.data?.messages?.[0]?.id 
              ? result.data.messages[0].id 
              : undefined;

            // 1. Log outcome in Campaign (for quick counts/summary)
            campaign.logs.push({
              contactId: contact._id,
              status: result.success ? 'sent' : 'failed',
              error: result.success ? null : result.error,
              sentAt: new Date()
            });

            if (result.success) {
              campaign.sentCount += 1;
            } else {
              campaign.failedCount += 1;
            }

            await campaign.save();

            // 2. Store individual message in Message model (for detailed history)
            const newMessage = new Message({
              userId: req.user.id,
              contactId: contact._id,
              campaignId: campaign._id,
              whatsappMessageId: whatsappMessageId,
              message: personalizedMessage,
              mediaUrl: campaign.mediaUrl,
              status: result.success ? 'sent' : 'failed',
              error: result.success ? null : result.error,
              direction: 'outgoing',
              sentAt: new Date()
            });
            await newMessage.save();

            // 1-second delay between messages to simulate rate limiting
            await new Promise(resolve => setTimeout(resolve, 1000));
          } catch (itemError) {
            console.error(`[Campaign] Error processing contact ${contact._id}:`, itemError);
          }
        }
        
        campaign.status = 'completed';
        await campaign.save();
      } catch (fatalError) {
        console.error('[Campaign] Fatal error in background process:', fatalError);
        campaign.status = 'failed';
        await campaign.save();
      }
    })();

  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
};

exports.getMetaTemplates = async (req, res) => {
  const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  const token = process.env.WHATSAPP_TOKEN;

  if (!wabaId || !token) {
    console.error('[Meta API] Missing WHATSAPP_BUSINESS_ACCOUNT_ID or WHATSAPP_TOKEN in .env');
    return res.status(400).json({ msg: 'Missing WHATSAPP_BUSINESS_ACCOUNT_ID or WHATSAPP_TOKEN in environment variables' });
  }

  try {
    const url = `https://graph.facebook.com/v17.0/${wabaId}/message_templates?limit=100`;
    const response = await axios.get(url, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const approvedTemplates = (response.data?.data || []).filter(t => t.status === 'APPROVED');
    res.json(approvedTemplates);
  } catch (err) {
    console.error('[Meta API] Error fetching templates:', err.response?.data || err.message);
    res.status(500).json({ msg: err.response?.data?.error?.message || 'Failed to fetch templates from Meta' });
  }
};

exports.getCampaignLogs = async (req, res) => {
  try {
    const campaigns = await Campaign.find({ userId: req.user.id })
      .select('-logs') 
      .sort({ createdAt: -1 });
    res.json(campaigns);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
};

exports.getCampaignDetails = async (req, res) => {
  try {
    const campaign = await Campaign.findOne({ _id: req.params.id, userId: req.user.id })
      .populate('logs.contactId', 'name phone');
    
    if (!campaign) {
      return res.status(404).json({ msg: 'Campaign not found' });
    }
    
    res.json(campaign);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
};

exports.getCampaignMessages = async (req, res) => {
  try {
    const messages = await Message.find({ campaignId: req.params.id, userId: req.user.id })
      .populate('contactId', 'name phone')
      .sort({ sentAt: 1 });
    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
};

exports.getContactMessages = async (req, res) => {
  try {
    const messages = await Message.find({ contactId: req.params.contactId, userId: req.user.id })
      .sort({ sentAt: -1 });
    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
};

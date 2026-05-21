const Contact = require('../models/Contact');
const csv = require('csvtojson');
const xlsx = require('xlsx');
const fs = require('fs');

exports.uploadContacts = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ msg: 'Please upload a file' });
    }

    const filePath = req.file.path;
    const category = req.body.category || 'General';
    let contactsData = [];

    // Check file extension
    if (req.file.mimetype === 'text/csv' || req.file.originalname.endsWith('.csv')) {
      contactsData = await csv().fromFile(filePath);
    } else if (req.file.originalname.endsWith('.xlsx') || req.file.originalname.endsWith('.xls')) {
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      contactsData = xlsx.utils.sheet_to_json(sheet);
    } else {
      fs.unlinkSync(filePath); // remove invalid file
      return res.status(400).json({ msg: 'Invalid file format. Please upload CSV or Excel' });
    }

    // Process contacts
    const formattedContacts = contactsData.map(row => {
      const { name, phone, ...customAttributes } = row;
      // Some simple validation/fallback if keys are named differently
      const parsedName = name || row.Name || row.NAME || 'Unknown';
      const parsedPhone = phone || row.Phone || row.PHONE || '';

      return {
        userId: req.user.id,
        name: parsedName,
        phone: parsedPhone.toString(), // Ensure phone is string
        category: category,
        customAttributes
      };
    }).filter(c => c.phone); // Require phone number

    if (formattedContacts.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ msg: 'No valid contacts found. Please ensure "name" and "phone" columns exist.' });
    }

    await Contact.insertMany(formattedContacts);
    fs.unlinkSync(filePath); // Cleanup file after processing

    res.json({ msg: `${formattedContacts.length} contacts uploaded successfully`, count: formattedContacts.length });
  } catch (err) {
    console.error(err);
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).send('Server Error');
  }
};

exports.getContacts = async (req, res) => {
  try {
    const contacts = await Contact.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(contacts);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
};

exports.deleteContact = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).json({ msg: 'Contact not found' });
    if (contact.userId.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });
    
    await contact.deleteOne();
    res.json({ msg: 'Contact removed' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
};

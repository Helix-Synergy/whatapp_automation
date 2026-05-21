const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

const User = require('./models/User');
const Contact = require('./models/Contact');
const Campaign = require('./models/Campaign');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected for Seeding');

    // Clear existing data (optional, but good for a fresh start)
    await User.deleteMany();
    await Contact.deleteMany();
    await Campaign.deleteMany();

    console.log('Existing data cleared');

    // 1. Create a Test User
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    
    const testUser = new User({
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword
    });

    await testUser.save();
    console.log('Test User created: test@example.com / password123');

    // 2. Create Test Contacts for the User
    const contacts = [
      { userId: testUser._id, name: 'Alice Smith', phone: '1234567890', category: 'Customers' },
      { userId: testUser._id, name: 'Bob Jones', phone: '0987654321', category: 'Leads' },
      { userId: testUser._id, name: 'Charlie Brown', phone: '1112223333', category: 'General' }
    ];

    await Contact.insertMany(contacts);
    console.log('Test Contacts created');

    // 3. Create a Test Campaign
    const testCampaign = new Campaign({
      userId: testUser._id,
      name: 'Welcome Campaign',
      messageTemplate: 'Hi {name}, welcome to our service!',
      status: 'completed',
      totalContacts: 3,
      sentCount: 3,
      failedCount: 0
    });

    await testCampaign.save();
    console.log('Test Campaign created');

    console.log('Seeding Complete!');
    process.exit(0);

  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedData();

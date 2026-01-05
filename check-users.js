const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');

async function checkUsers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB\n');

    // Get all users
    const users = await User.find({}).select('username email role isActive department');
    
    console.log('=== ALL USERS IN DATABASE ===');
    console.log(`Total users: ${users.length}\n`);
    
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.username} (${user.role})`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Active: ${user.isActive}`);
      console.log(`   Department: ${user.department || 'N/A'}`);
      console.log('');
    });

    // Check demo credentials
    console.log('=== CHECKING DEMO CREDENTIALS ===');
    
    const demoCredentials = [
      { username: 'admin', password: 'admin123' },
      { username: 'teacher1', password: 'teacher123' },
      { username: 'student1', password: 'student123' }
    ];

    for (const cred of demoCredentials) {
      const user = await User.findOne({
        $or: [{ username: cred.username }, { email: cred.username }]
      });
      
      if (user) {
        console.log(`\n✅ ${cred.username}: FOUND in database`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Active: ${user.isActive}`);
        console.log(`   Has password: ${!!user.password}`);
        
        // Try to compare password
        try {
          const bcrypt = require('bcrypt');
          const isValid = await bcrypt.compare(cred.password, user.password);
          console.log(`   Password match: ${isValid}`);
          if (!isValid) {
            console.log(`   ⚠️  Password mismatch! Stored hash: ${user.password.substring(0, 20)}...`);
          }
        } catch (error) {
          console.log(`   ❌ Password check error: ${error.message}`);
        }
      } else {
        console.log(`\n❌ ${cred.username}: NOT FOUND in database`);
      }
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkUsers();
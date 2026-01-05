const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');

async function testLogin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const testCases = [
      { username: 'admin', password: 'admin123' },
      { username: 'teacher1', password: 'teacher123' },
      { username: 'student1', password: 'student123' }
    ];

    for (const test of testCases) {
      console.log(`\n🔐 Testing: ${test.username} / ${test.password}`);
      
      // Find user
      const user = await User.findOne({
        $or: [
          { username: test.username },
          { email: test.username }
        ]
      });

      if (!user) {
        console.log('❌ User not found');
        continue;
      }

      console.log(`✅ User found: ${user.username} (${user.role})`);
      console.log(`   Active: ${user.isActive}`);
      console.log(`   Has password: ${!!user.password}`);
      console.log(`   Password length: ${user.password?.length || 0}`);

      // Test password
      if (user.password) {
        try {
          const isValid = await bcrypt.compare(test.password, user.password);
          console.log(`   Password match: ${isValid}`);
          
          if (!isValid) {
            console.log('   ⚠️  Password does not match!');
            console.log(`   Entered: ${test.password}`);
            console.log(`   Hash: ${user.password.substring(0, 60)}...`);
            
            // Try to see what the hash should be
            const testHash = await bcrypt.hash(test.password, 10);
            console.log(`   Test hash: ${testHash.substring(0, 60)}...`);
            console.log(`   Hashes match: ${testHash === user.password}`);
          }
        } catch (error) {
          console.log(`   ❌ Password check error: ${error.message}`);
        }
      }
    }

    // Test the comparePassword method
    console.log('\n🔧 Testing User.comparePassword() method...');
    const admin = await User.findOne({ username: 'admin' });
    if (admin) {
      const result = await admin.comparePassword('admin123');
      console.log(`Admin comparePassword('admin123'): ${result}`);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testLogin();
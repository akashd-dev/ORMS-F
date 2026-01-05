const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

async function debugLogin() {
  try {
    // 1. Connect to MongoDB
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // 2. Check if backend is running
    console.log('🌐 Checking backend server...');
    try {
      const healthCheck = await axios.get('http://localhost:5000/api/health');
      console.log('✅ Backend is running:', healthCheck.data);
    } catch (error) {
      console.log('❌ Backend is not running on port 5000');
      console.log('   Start backend with: npm run dev');
      process.exit(1);
    }

    // 3. Test demo credentials directly against database
    console.log('\n🔐 Testing demo credentials against database...');
    
    const testCredentials = [
      { username: 'admin', password: 'admin123', role: 'admin' },
      { username: 'teacher1', password: 'teacher123', role: 'teacher' },
      { username: 'student1', password: 'student123', role: 'student' }
    ];

    for (const cred of testCredentials) {
      console.log(`\n--- Testing ${cred.username} (${cred.role}) ---`);
      
      // Find user
      const user = await mongoose.connection.db.collection('users').findOne({
        $or: [
          { username: cred.username },
          { email: cred.username }
        ]
      });

      if (user) {
        console.log(`✅ User found in database`);
        console.log(`   Username: ${user.username}`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Active: ${user.isActive}`);
        console.log(`   Password hash exists: ${!!user.password}`);
        
        // Test password
        if (user.password) {
          const isValid = await bcrypt.compare(cred.password, user.password);
          console.log(`   Password matches: ${isValid}`);
          
          if (!isValid) {
            console.log(`   ⚠️  Password mismatch!`);
            console.log(`   Try resetting with: node reset-demo.js`);
          }
        }
      } else {
        console.log(`❌ User NOT found in database`);
        console.log(`   Run: node reset-demo.js to create demo users`);
      }
    }

    // 4. Test API login
    console.log('\n🌐 Testing API login...');
    
    for (const cred of testCredentials) {
      console.log(`\n--- API Login for ${cred.username} ---`);
      try {
        const response = await axios.post('http://localhost:5000/api/auth/login', {
          username: cred.username,
          password: cred.password
        }, {
          timeout: 5000
        });
        
        console.log(`✅ API Login successful`);
        console.log(`   Response:`, response.data);
      } catch (error) {
        console.log(`❌ API Login failed`);
        console.log(`   Status: ${error.response?.status}`);
        console.log(`   Error: ${error.response?.data?.message || error.message}`);
        
        if (error.response?.data) {
          console.log(`   Full response:`, JSON.stringify(error.response.data, null, 2));
        }
      }
    }

    console.log('\n🎉 Debug complete!');
    process.exit(0);
  } catch (error) {
    console.error('🔥 Debug error:', error);
    process.exit(1);
  }
}

debugLogin();
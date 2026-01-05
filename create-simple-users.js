const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');

async function createSimpleUsers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Delete all users
    await User.deleteMany({});
    console.log('🗑️  Deleted all existing users');

    // Create users with plain text passwords (for testing only!)
    // WARNING: This is only for debugging! Never use in production!
    
    const admin = new User({
      username: 'admin',
      email: 'admin@polytechnic.edu',
      password: 'admin123', // Will be hashed by pre-save hook
      fullName: 'System Administrator',
      role: 'admin',
      department: 'Administration',
      isActive: true
    });
    await admin.save();
    console.log('✅ Admin created');

    const teacher = new User({
      username: 'teacher1',
      email: 'teacher1@polytechnic.edu',
      password: 'teacher123', // Will be hashed by pre-save hook
      fullName: 'Dr. John Smith',
      role: 'teacher',
      department: 'Computer Engineering',
      isActive: true
    });
    await teacher.save();
    console.log('✅ Teacher created');

    const student = new User({
      username: 'student1',
      email: 'student1@polytechnic.edu',
      password: 'student123', // Will be hashed by pre-save hook
      fullName: 'Alice Johnson',
      role: 'student',
      department: 'Computer Engineering',
      year: '2nd Year',
      branch: 'Computer Science',
      rollNumber: 'CS2023001',
      assignedTeacher: teacher._id,
      isActive: true
    });
    await student.save();
    console.log('✅ Student created');

    // Update teacher
    teacher.assignedStudents.push(student._id);
    await teacher.save();

    // Check what was saved
    console.log('\n📊 Checking stored passwords...');
    const users = await User.find({}).select('username password');
    users.forEach(user => {
      console.log(`${user.username}: ${user.password.substring(0, 30)}...`);
    });

    console.log('\n🎉 Users created!');
    console.log('\n=== LOGIN CREDENTIALS ===');
    console.log('1. Admin:      admin / admin123');
    console.log('2. Teacher:    teacher1 / teacher123');
    console.log('3. Student:    student1 / student123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createSimpleUsers();
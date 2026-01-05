const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');

async function fixPasswords() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Delete ALL users
    await User.deleteMany({});
    console.log('🗑️  Deleted all existing users');

    // Hash passwords with same salt rounds (10)
    const saltRounds = 10;
    
    // Create Admin
    const adminPassword = 'admin123';
    const adminHash = await bcrypt.hash(adminPassword, saltRounds);
    
    const admin = new User({
      username: 'admin',
      email: 'admin@polytechnic.edu',
      password: adminHash,
      fullName: 'System Administrator',
      role: 'admin',
      department: 'Administration',
      isActive: true
    });
    await admin.save();
    console.log('✅ Admin created');
    console.log(`   Password: ${adminPassword}`);
    console.log(`   Hash: ${adminHash.substring(0, 30)}...`);

    // Create Teacher
    const teacherPassword = 'teacher123';
    const teacherHash = await bcrypt.hash(teacherPassword, saltRounds);
    
    const teacher = new User({
      username: 'teacher1',
      email: 'teacher1@polytechnic.edu',
      password: teacherHash,
      fullName: 'Dr. John Smith',
      role: 'teacher',
      department: 'Computer Engineering',
      isActive: true
    });
    await teacher.save();
    console.log('\n✅ Teacher created');
    console.log(`   Password: ${teacherPassword}`);
    console.log(`   Hash: ${teacherHash.substring(0, 30)}...`);

    // Create Student
    const studentPassword = 'student123';
    const studentHash = await bcrypt.hash(studentPassword, saltRounds);
    
    const student = new User({
      username: 'student1',
      email: 'student1@polytechnic.edu',
      password: studentHash,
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
    console.log('\n✅ Student created');
    console.log(`   Password: ${studentPassword}`);
    console.log(`   Hash: ${studentHash.substring(0, 30)}...`);

    // Update teacher
    teacher.assignedStudents.push(student._id);
    await teacher.save();

    // Verify passwords work
    console.log('\n🔐 Verifying passwords...');
    
    const testUsers = [
      { user: admin, password: adminPassword, type: 'Admin' },
      { user: teacher, password: teacherPassword, type: 'Teacher' },
      { user: student, password: studentPassword, type: 'Student' }
    ];

    for (const test of testUsers) {
      const isValid = await bcrypt.compare(test.password, test.user.password);
      console.log(`${test.type} (${test.user.username}): ${isValid ? '✅' : '❌'} Password matches`);
    }

    console.log('\n🎉 PASSWORDS FIXED!');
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

fixPasswords();
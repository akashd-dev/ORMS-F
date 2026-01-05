const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');

async function resetDemo() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');

    // Delete ALL existing data
    await mongoose.connection.db.dropDatabase();
    console.log('🗑️  Dropped entire database');

    // Create Admin
    console.log('\n👑 Creating Admin...');
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = new User({
      username: 'admin',
      email: 'admin@polytechnic.edu',
      password: adminPassword,
      fullName: 'System Administrator',
      role: 'admin',
      department: 'Administration',
      isActive: true
    });
    await admin.save();
    console.log('✅ Admin created: admin / admin123');

    // Create Teacher
    console.log('\n👨‍🏫 Creating Teacher...');
    const teacherPassword = await bcrypt.hash('teacher123', 10);
    const teacher = new User({
      username: 'teacher1',
      email: 'teacher1@polytechnic.edu',
      password: teacherPassword,
      fullName: 'Dr. John Smith',
      role: 'teacher',
      department: 'Computer Engineering',
      isActive: true
    });
    await teacher.save();
    console.log('✅ Teacher created: teacher1 / teacher123');

    // Create Student
    console.log('\n👨‍🎓 Creating Student...');
    const studentPassword = await bcrypt.hash('student123', 10);
    const student = new User({
      username: 'student1',
      email: 'student1@polytechnic.edu',
      password: studentPassword,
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
    console.log('✅ Student created: student1 / student123');

    // Update teacher with student
    teacher.assignedStudents.push(student._id);
    await teacher.save();
    console.log('✅ Teacher assigned to student');

    // Verify data
    console.log('\n📊 Verifying data...');
    const users = await User.find({});
    console.log(`Total users: ${users.length}`);
    
    users.forEach(user => {
      console.log(`- ${user.username} (${user.role}): ${user.isActive ? 'Active' : 'Inactive'}`);
    });

    console.log('\n🎉 DEMO DATA RESET COMPLETE!');
    console.log('\n=== LOGIN CREDENTIALS ===');
    console.log('1. Admin:      admin / admin123');
    console.log('2. Teacher:    teacher1 / teacher123');
    console.log('3. Student:    student1 / student123');
    console.log('\n⚠️  IMPORTANT: Start both backend and frontend servers!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

resetDemo();
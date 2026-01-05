const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for seeding');

    // Clear existing data
    await User.deleteMany({});
    console.log('Cleared existing users');

    // Create admin
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = new User({
      username: 'admin',
      email: 'admin@polytechnic.edu',
      password: adminPassword,
      fullName: 'System Administrator',
      role: 'admin',
      department: 'Administration'
    });
    await admin.save();
    console.log('Admin created');

    // Create sample teacher
    const teacherPassword = await bcrypt.hash('teacher123', 10);
    const teacher = new User({
      username: 'teacher1',
      email: 'teacher1@polytechnic.edu',
      password: teacherPassword,
      fullName: 'John Smith',
      role: 'teacher',
      department: 'Computer Engineering'
    });
    await teacher.save();
    console.log('Teacher created');

    // Create sample student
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
      rollNumber: 'CS2023008',
      assignedTeacher: teacher._id
    });
    await student.save();
    console.log('Student created');

    // Update teacher with assigned student
    teacher.assignedStudents.push(student._id);
    await teacher.save();

    console.log('Database seeded successfully!');
    console.log('\nLogin Credentials:');
    console.log('Admin: admin / admin123');
    console.log('Teacher: teacher1 / teacher123');
    console.log('Student: student1 / student123');
    console.log('\n⚠️  Please change passwords in production!');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
}

seedDatabase();

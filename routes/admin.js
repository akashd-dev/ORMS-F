const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Result = require('../models/Result');
const Attendance = require('../models/Attendance');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(isAuthenticated);
router.use(isAdmin);

// Get all teachers
router.get('/teachers', async (req, res) => {
    try {
        const teachers = await User.find({ role: 'teacher' })
            .select('-password')
            .populate('assignedStudents', 'fullName rollNumber department year');
        res.json(teachers);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching teachers', error: error.message });
    }
});

// Create new teacher
router.post('/teachers', async (req, res) => {
    try {
        const { username, email, password, fullName, department } = req.body;
        
        // Check if user already exists
        const existingUser = await User.findOne({ 
            $or: [{ username }, { email }] 
        });
        
        if (existingUser) {
            return res.status(400).json({ message: 'Username or email already exists' });
        }

        const teacher = new User({
            username,
            email,
            password,
            fullName,
            department,
            role: 'teacher'
        });

        await teacher.save();
        
        // Remove password from response
        const teacherResponse = teacher.toObject();
        delete teacherResponse.password;
        
        res.status(201).json({ 
            message: 'Teacher created successfully', 
            teacher: teacherResponse 
        });
    } catch (error) {
        console.error('Error creating teacher:', error);
        res.status(500).json({ message: 'Error creating teacher', error: error.message });
    }
});

// Update teacher
router.put('/teachers/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { fullName, department, email, isActive } = req.body;

        const teacher = await User.findByIdAndUpdate(
            id,
            { fullName, department, email, isActive },
            { new: true }
        ).select('-password');

        if (!teacher) {
            return res.status(404).json({ message: 'Teacher not found' });
        }

        res.json({ message: 'Teacher updated successfully', teacher });
    } catch (error) {
        res.status(500).json({ message: 'Error updating teacher', error: error.message });
    }
});

// Delete teacher
router.delete('/teachers/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const teacher = await User.findByIdAndDelete(id);
        
        if (!teacher) {
            return res.status(404).json({ message: 'Teacher not found' });
        }

        res.json({ message: 'Teacher deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting teacher', error: error.message });
    }
});

// Get all students
router.get('/students', async (req, res) => {
    try {
        const { department, year, branch } = req.query;
        
        let filter = { role: 'student' };
        if (department) filter.department = department;
        if (year) filter.year = year;
        if (branch) filter.branch = branch;

        const students = await User.find(filter)
            .select('-password')
            .populate('assignedTeacher', 'fullName department')
            .sort({ rollNumber: 1 });

        res.json(students);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching students', error: error.message });
    }
});

// Create new student
router.post('/students', async (req, res) => {
    try {
        const { username, email, password, fullName, department, year, branch, rollNumber } = req.body;
        
        // Check if user already exists
        const existingUser = await User.findOne({ 
            $or: [{ username }, { email }, { rollNumber }] 
        });
        
        if (existingUser) {
            return res.status(400).json({ message: 'Username, email or roll number already exists' });
        }

        const student = new User({
            username,
            email,
            password,
            fullName,
            department,
            year,
            branch,
            rollNumber,
            role: 'student'
        });

        await student.save();
        
        // Remove password from response
        const studentResponse = student.toObject();
        delete studentResponse.password;
        
        res.status(201).json({ 
            message: 'Student created successfully', 
            student: studentResponse 
        });
    } catch (error) {
        res.status(500).json({ message: 'Error creating student', error: error.message });
    }
});

// Assign student to teacher
router.post('/assign-student', async (req, res) => {
    try {
        const { studentId, teacherId } = req.body;
        
        const student = await User.findById(studentId);
        const teacher = await User.findById(teacherId);
        
        if (!student || student.role !== 'student') {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(404).json({ message: 'Teacher not found' });
        }

        // Check if student is already assigned to this teacher
        if (student.assignedTeacher && student.assignedTeacher.toString() === teacherId) {
            return res.status(400).json({ message: 'Student already assigned to this teacher' });
        }

        // Remove student from previous teacher's assignedStudents
        if (student.assignedTeacher) {
            await User.findByIdAndUpdate(
                student.assignedTeacher,
                { $pull: { assignedStudents: studentId } }
            );
        }

        // Update student's assigned teacher
        student.assignedTeacher = teacherId;
        await student.save();

        // Add student to teacher's assignedStudents
        await User.findByIdAndUpdate(
            teacherId,
            { $addToSet: { assignedStudents: studentId } }
        );

        res.json({ message: 'Student assigned to teacher successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error assigning student', error: error.message });
    }
});

// Get all results
router.get('/results', async (req, res) => {
    try {
        const { status, department, semester } = req.query;
        
        let filter = {};
        if (status) filter.resultStatus = status;
        if (department) filter.department = department;
        if (semester) filter.semester = semester;

        const results = await Result.find(filter)
            .populate('student', 'fullName rollNumber department year branch')
            .populate('teacher', 'fullName department')
            .populate('approvedBy', 'fullName')
            .sort({ createdAt: -1 });

        res.json(results);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching results', error: error.message });
    }
});

// Approve result
router.put('/results/:id/approve', async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await Result.findByIdAndUpdate(
            id,
            { 
                resultStatus: 'approved',
                approvedBy: req.session.userId,
                publishedDate: new Date()
            },
            { new: true }
        ).populate('student', 'fullName rollNumber');

        if (!result) {
            return res.status(404).json({ message: 'Result not found' });
        }

        res.json({ message: 'Result approved successfully', result });
    } catch (error) {
        res.status(500).json({ message: 'Error approving result', error: error.message });
    }
});

// Publish result
router.put('/results/:id/publish', async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await Result.findByIdAndUpdate(
            id,
            { 
                resultStatus: 'published',
                publishedDate: new Date()
            },
            { new: true }
        ).populate('student', 'fullName rollNumber');

        if (!result) {
            return res.status(404).json({ message: 'Result not found' });
        }

        res.json({ message: 'Result published successfully', result });
    } catch (error) {
        res.status(500).json({ message: 'Error publishing result', error: error.message });
    }
});

// Attendance reports route
router.get('/attendance-reports', async (req, res) => {
    try {
        const { department, year, startDate, endDate } = req.query;
        
        // Filter for students
        let filter = {};
        if (department) filter.department = department;
        if (year) filter.year = year;

        // Get students
        const students = await User.find({ ...filter, role: 'student' })
            .select('fullName rollNumber department year branch');

        // Map each student to their attendance
        const reports = await Promise.all(students.map(async (student) => {
            const attendanceRecords = await Attendance.find({
                student: student._id,
                ...(startDate && endDate ? { date: { $gte: new Date(startDate), $lte: new Date(endDate) } } : {})
            });

            const totalAttendance = attendanceRecords.length;
            const presentCount = attendanceRecords.filter(a => a.status === 'present').length;
            const attendancePercentage = totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;

            return {
                student: {
                    id: student._id,
                    fullName: student.fullName,
                    rollNumber: student.rollNumber,
                    department: student.department,
                    year: student.year,
                    branch: student.branch
                },
                attendance: {
                    total: totalAttendance,
                    present: presentCount,
                    absent: totalAttendance - presentCount,
                    percentage: attendancePercentage.toFixed(2)
                }
            };
        }));

        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching attendance reports', error: error.message });
    }
});

// Get dashboard statistics
router.get('/dashboard-stats', async (req, res) => {
    try {
        const totalTeachers = await User.countDocuments({ role: 'teacher', isActive: true });
        const totalStudents = await User.countDocuments({ role: 'student', isActive: true });
        const pendingResults = await Result.countDocuments({ resultStatus: 'pending' });
        const approvedResults = await Result.countDocuments({ resultStatus: 'approved' });
        const publishedResults = await Result.countDocuments({ resultStatus: 'published' });

        res.json({
            totalTeachers,
            totalStudents,
            pendingResults,
            approvedResults,
            publishedResults
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching dashboard stats', error: error.message });
    }
});

module.exports = router;
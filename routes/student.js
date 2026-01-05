const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Result = require('../models/Result');
const { isAuthenticated, isStudent } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(isAuthenticated);
router.use(isStudent);

// Get student profile
router.get('/profile', async (req, res) => {
    try {
        const student = await User.findById(req.session.userId)
            .select('-password')
            .populate('assignedTeacher', 'fullName department email');

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        res.json(student);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching profile', error: error.message });
    }
});

// Update student profile
router.put('/profile', async (req, res) => {
    try {
        const { email, fullName } = req.body;
        
        // Only allow updating specific fields
        const updates = {};
        if (email) updates.email = email;
        if (fullName) updates.fullName = fullName;

        const student = await User.findByIdAndUpdate(
            req.session.userId,
            updates,
            { new: true }
        ).select('-password');

        // Update session with new name
        if (fullName) {
            req.session.fullName = fullName;
        }

        res.json({ 
            message: 'Profile updated successfully', 
            student 
        });
    } catch (error) {
        res.status(500).json({ message: 'Error updating profile', error: error.message });
    }
});

// Get attendance
router.get('/attendance', async (req, res) => {
    try {
        const { startDate, endDate, subject, semester } = req.query;
        
        let filter = { student: req.session.userId };
        
        if (subject) filter.subject = subject;
        if (semester) filter.semester = semester;
        
        if (startDate && endDate) {
            filter.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const attendance = await Attendance.find(filter)
            .populate('teacher', 'fullName department')
            .sort({ date: -1 });

        // Calculate attendance summary
        const total = attendance.length;
        const present = attendance.filter(a => a.status === 'present').length;
        const percentage = total > 0 ? (present / total) * 100 : 0;

        res.json({
            records: attendance,
            summary: {
                total,
                present,
                absent: total - present,
                percentage: percentage.toFixed(2)
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching attendance', error: error.message });
    }
});

// Get results
router.get('/results', async (req, res) => {
    try {
        const results = await Result.find({ 
            student: req.session.userId,
            resultStatus: { $in: ['approved', 'published'] }
        })
        .populate('teacher', 'fullName department')
        .populate('approvedBy', 'fullName')
        .sort({ semester: 1 });

        res.json(results);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching results', error: error.message });
    }
});

// Get specific semester result
router.get('/results/:semester', async (req, res) => {
    try {
        const { semester } = req.params;
        
        const result = await Result.findOne({
            student: req.session.userId,
            semester: semester,
            resultStatus: { $in: ['approved', 'published'] }
        })
        .populate('teacher', 'fullName department')
        .populate('approvedBy', 'fullName');

        if (!result) {
            return res.status(404).json({ message: 'Result not found for this semester' });
        }

        res.json(result);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching result', error: error.message });
    }
});

// Generate PDF data for result
router.get('/results/:semester/pdf', async (req, res) => {
    try {
        const { semester } = req.params;
        
        const result = await Result.findOne({
            student: req.session.userId,
            semester: semester,
            resultStatus: { $in: ['approved', 'published'] }
        })
        .populate('student', 'fullName rollNumber department year branch')
        .populate('teacher', 'fullName department')
        .populate('approvedBy', 'fullName');

        if (!result) {
            return res.status(404).json({ message: 'Result not found for this semester' });
        }

        // Prepare data for PDF generation
        const pdfData = {
            student: result.student,
            semester: result.semester,
            year: result.year,
            department: result.department,
            branch: result.branch,
            marks: result.marks,
            totalMarks: result.totalMarks,
            percentage: result.percentage,
            cgpa: result.cgpa,
            resultStatus: result.resultStatus,
            publishedDate: result.publishedDate,
            teacher: result.teacher,
            approvedBy: result.approvedBy,
            generatedDate: new Date()
        };

        res.json(pdfData);
    } catch (error) {
        res.status(500).json({ message: 'Error generating PDF data', error: error.message });
    }
});

// Get academic summary
router.get('/academic-summary', async (req, res) => {
    try {
        const results = await Result.find({ 
            student: req.session.userId,
            resultStatus: { $in: ['approved', 'published'] }
        }).sort({ semester: 1 });

        if (results.length === 0) {
            return res.json({
                totalSemesters: 0,
                overallCGPA: 0,
                totalCredits: 0,
                semesterWise: []
            });
        }

        // Calculate overall CGPA
        const totalCredits = results.reduce((sum, result) => {
            return sum + result.marks.reduce((markSum, mark) => markSum + (mark.credits || 0), 0);
        }, 0);

        const weightedSum = results.reduce((sum, result) => {
            const semesterCredits = result.marks.reduce((markSum, mark) => markSum + (mark.credits || 0), 0);
            return sum + (result.cgpa * semesterCredits);
        }, 0);

        const overallCGPA = totalCredits > 0 ? weightedSum / totalCredits : 0;

        const semesterWise = results.map(result => ({
            semester: result.semester,
            cgpa: result.cgpa,
            totalMarks: result.totalMarks,
            percentage: result.percentage,
            status: result.resultStatus
        }));

        res.json({
            totalSemesters: results.length,
            overallCGPA: parseFloat(overallCGPA.toFixed(2)),
            totalCredits: totalCredits,
            semesterWise: semesterWise
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching academic summary', error: error.message });
    }
});

module.exports = router;
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Result = require('../models/Result');
const { isAuthenticated, isTeacher } = require('../middleware/auth');

// Use teacher authentication
router.use(isAuthenticated);
router.use(isTeacher);

/* ------------------------------------------
   GET ASSIGNED STUDENTS
------------------------------------------- */
router.get('/students', async (req, res) => {
    try {
        const teacher = await User.findById(req.session.userId)
            .populate('assignedStudents', 'fullName rollNumber department year branch email');

        if (!teacher) return res.status(404).json({ message: 'Teacher not found' });

        res.json(teacher.assignedStudents);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching students', error: error.message });
    }
});

/* ------------------------------------------
   MARK ATTENDANCE
------------------------------------------- */
router.post('/attendance', async (req, res) => {
    try {
        const { studentId, date, status, subject, semester, remarks } = req.body;

        const exists = await Attendance.findOne({
            student: studentId,
            date: new Date(date),
            subject
        });

        if (exists) {
            return res.status(400).json({
                message: "Attendance already marked for this subject on this date"
            });
        }

        const attendance = new Attendance({
            student: studentId,
            teacher: req.session.userId,
            date: new Date(date),
            status,
            subject,
            semester,
            remarks
        });

        await attendance.save();
        await attendance.populate('student', 'fullName rollNumber');

        res.status(201).json({ message: 'Attendance marked successfully', attendance });
    } catch (error) {
        res.status(500).json({ message: 'Error marking attendance', error: error.message });
    }
});
// Get attendance records
router.get('/attendance', async (req, res) => {
    try {
        console.log("📌 Attendance API called by:", req.session.userId);
        console.log("📌 Query:", req.query);

        const { studentId, startDate, endDate, subject, semester } = req.query;
        
        let filter = { teacher: req.session.userId };
        
        if (studentId) filter.student = studentId;
        if (subject) filter.subject = subject;
        if (semester) filter.semester = semester;
        
        if (startDate && endDate) {
            filter.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        console.log("📌 Final Filter:", filter);

        const attendance = await Attendance.find(filter)
            .populate('student', 'fullName rollNumber department year')
            .sort({ date: -1 });

        console.log("📌 Attendance Fetched:", attendance.length);

        res.json(attendance);

    } catch (error) {
        console.error("🔥 BACKEND ATTENDANCE ERROR:", error);
        res.status(500).json({ 
            message: "Attendance fetch failed on server", 
            error: error.message 
        });
    }
});






// Create result - FIXED VERSION
router.post('/results', async (req, res) => {
    try {
        const { studentId, semester, year, department, branch, marks } = req.body;
        
        // Validate marks
        if (!marks || !Array.isArray(marks) || marks.length === 0) {
            return res.status(400).json({ message: 'Marks array is required' });
        }

        // Check if result already exists for this student and semester
        const existingResult = await Result.findOne({
            student: studentId,
            semester: semester
        });

        if (existingResult) {
            return res.status(400).json({ message: 'Result already exists for this student in this semester' });
        }

        // Validate each mark entry
        const validatedMarks = marks.map(mark => {
            // Ensure marks are numbers
            const internal = Number(mark.internalMarks) || 0;
            const final = Number(mark.finalMarks) || 0;
            const credits = Number(mark.credits) || 0;
            
            // Validate ranges
            if (internal < 0 || internal > 40) {
                throw new Error(`Internal marks must be between 0 and 40 for ${mark.subject}`);
            }
            if (final < 0 || final > 60) {
                throw new Error(`Final marks must be between 0 and 60 for ${mark.subject}`);
            }
            if (credits < 1 || credits > 5) {
                throw new Error(`Credits must be between 1 and 5 for ${mark.subject}`);
            }

            return {
                subject: mark.subject,
                subjectCode: mark.subjectCode,
                internalMarks: internal,
                finalMarks: final,
                credits: credits
                // totalMarks and grade will be calculated in pre-save hook
            };
        });

        // Create result - pre-save hook will calculate totals
        const result = new Result({
            student: studentId,
            teacher: req.session.userId,
            semester,
            year,
            department,
            branch,
            marks: validatedMarks,
            resultStatus: 'pending'
        });

        await result.save();

        // Populate student details
        await result.populate('student', 'fullName rollNumber');

        res.status(201).json({ 
            message: 'Result created successfully', 
            result 
        });
    } catch (error) {
        console.error('❌ Error creating result:', error);
        res.status(500).json({ 
            message: 'Error creating result', 
            error: error.message 
        });
    }
});



// GET RESULT
router.get('/results', async (req, res) => {
    try {
        const { studentId, semester, status } = req.query;

        let filter = { teacher: req.session.userId };

        if (studentId && studentId !== "null" && studentId !== "undefined")
            filter.student = studentId;

        if (semester && semester !== "null" && semester !== "undefined")
            filter.semester = semester;

        if (status && status !== "null" && status !== "undefined")
            filter.resultStatus = status;

        const results = await Result.find(filter)
            .populate('student', 'fullName rollNumber department year branch')
            .sort({ semester: -1 });

        res.json(results);
    } catch (error) {
        console.error("RESULT FETCH ERROR:", error);
        res.status(500).json({ 
            message: 'Error fetching results', 
            error: error.message 
        });
    }
});

/* ------------------------------------------
   UPDATE RESULT
------------------------------------------- */
router.put('/results/:id', async (req, res) => {
    try {
        const { marks } = req.body;

        // Recalculate similar to creation
        const marksWithGrades = marks.map(m => {
            const total = (m.internalMarks || 0) + (m.finalMarks || 0);

            let grade = 'F';
            if (total >= 90) grade = 'A+';
            else if (total >= 80) grade = 'A';
            else if (total >= 70) grade = 'B+';
            else if (total >= 60) grade = 'B';
            else if (total >= 50) grade = 'C+';
            else if (total >= 40) grade = 'C';
            else if (total >= 33) grade = 'D';

            return { ...m, totalMarks: total, grade };
        });

        let weightedSum = 0;
        let totalCredits = 0;

        marksWithGrades.forEach(m => {
            const credits = m.credits || 0;
            totalCredits += credits;

            const gradePoints = {
                'A+': 10, 'A': 9, 'B+': 8, 'B': 7,
                'C+': 6, 'C': 5, 'D': 4, 'F': 0
            }[m.grade];

            weightedSum += gradePoints * credits;
        });

        const cgpa = totalCredits ? (weightedSum / totalCredits) : 0;

        const updated = await Result.findOneAndUpdate(
            { _id: req.params.id, teacher: req.session.userId },
            {
                marks: marksWithGrades,
                cgpa: Number(cgpa.toFixed(2)),
                resultStatus: "pending"
            },
            { new: true }
        ).populate("student", "fullName rollNumber");

        if (!updated)
            return res.status(404).json({ message: "Result not found" });

        res.json({ message: "Result updated successfully", result: updated });

    } catch (error) {
        res.status(500).json({ message: "Error updating result", error: error.message });
    }
});
// Get specific student profile (Teacher can view assigned students)
router.get('/profile/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;

        // Ensure teacher only accesses assigned students
        const teacher = await User.findById(req.session.userId);
        if (!teacher) return res.status(404).json({ message: 'Teacher not found' });

        if (!teacher.assignedStudents.includes(studentId)) {
            return res.status(403).json({ message: 'You are not assigned to this student' });
        }

        const student = await User.findById(studentId)
            .select('-password')
            .populate('assignedTeacher', 'fullName department email');

        if (!student) return res.status(404).json({ message: 'Student not found' });

        res.json(student);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching student profile', error: error.message });
    }
});

module.exports = router;

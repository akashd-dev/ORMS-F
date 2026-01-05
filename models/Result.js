const mongoose = require('mongoose');

const marksSchema = new mongoose.Schema({
    subject: {
        type: String,
        required: true
    },
    subjectCode: {
        type: String,
        required: true
    },
    internalMarks: {
        type: Number,
        min: 0,
        max: 40,
        default: 0
    },
    finalMarks: {
        type: Number,
        min: 0,
        max: 60,
        default: 0
    },
    totalMarks: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    grade: {
        type: String,
        enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F']
    },
    credits: {
        type: Number,
        min: 1,
        max: 5,
        default: 0
    }
});

const resultSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    semester: {
        type: String,
        required: true
    },
    year: {
        type: String,
        required: true
    },
    department: {
        type: String,
        required: true
    },
    branch: {
        type: String,
        required: true
    },
    marks: [marksSchema],
    totalMarks: {
        type: Number,
        default: 0
    },
    percentage: {
        type: Number,
        default: 0
    },
    cgpa: {
        type: Number,
        min: 0,
        max: 10
    },
    resultStatus: {
        type: String,
        enum: ['pending', 'approved', 'published'],
        default: 'pending'
    },
    publishedDate: {
        type: Date
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// FIXED: Calculate totals before saving
resultSchema.pre('save', function(next) {
    if (this.marks && this.marks.length > 0) {
        // Calculate total marks correctly
        this.totalMarks = this.marks.reduce((sum, mark) => {
            // Calculate individual subject total
            const subjectTotal = (mark.internalMarks || 0) + (mark.finalMarks || 0);
            return sum + subjectTotal;
        }, 0);
        
        // Calculate percentage (assuming 100 marks per subject)
        const maxPossibleMarks = this.marks.length * 100;
        this.percentage = maxPossibleMarks > 0 ? (this.totalMarks / maxPossibleMarks) * 100 : 0;
        
        // Calculate grades for each subject
        this.marks.forEach(mark => {
            const subjectTotal = (mark.internalMarks || 0) + (mark.finalMarks || 0);
            mark.totalMarks = subjectTotal;
            
            // Assign grade based on total
            if (subjectTotal >= 90) mark.grade = 'A+';
            else if (subjectTotal >= 80) mark.grade = 'A';
            else if (subjectTotal >= 70) mark.grade = 'B+';
            else if (subjectTotal >= 60) mark.grade = 'B';
            else if (subjectTotal >= 50) mark.grade = 'C+';
            else if (subjectTotal >= 40) mark.grade = 'C';
            else if (subjectTotal >= 33) mark.grade = 'D';
            else mark.grade = 'F';
        });
        
        // Calculate CGPA
        const totalCredits = this.marks.reduce((sum, mark) => sum + (mark.credits || 0), 0);
        const weightedSum = this.marks.reduce((sum, mark) => {
            let gradePoint = 0;
            switch(mark.grade) {
                case 'A+': gradePoint = 10; break;
                case 'A': gradePoint = 9; break;
                case 'B+': gradePoint = 8; break;
                case 'B': gradePoint = 7; break;
                case 'C+': gradePoint = 6; break;
                case 'C': gradePoint = 5; break;
                case 'D': gradePoint = 4; break;
                default: gradePoint = 0;
            }
            return sum + (gradePoint * (mark.credits || 0));
        }, 0);
        
        this.cgpa = totalCredits > 0 ? parseFloat((weightedSum / totalCredits).toFixed(2)) : 0;
    }
    
    this.updatedAt = new Date();
    next();
});

module.exports = mongoose.model('Result', resultSchema);
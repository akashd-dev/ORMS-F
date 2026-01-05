const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        index: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['admin', 'teacher', 'student'],
        required: true,
        index: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    fullName: {
        type: String,
        required: true,
        trim: true
    },

    // Only Teacher & Student need department
    department: {
        type: String,
        required: function () {
            return this.role === 'teacher' || this.role === 'student';
        },
        index: true
    },

    // Only students need year
    year: {
        type: String,
        required: function () {
            return this.role === 'student';
        },
        index: true
    },

    // Only students need branch
    branch: {
        type: String,
        required: function () {
            return this.role === 'student';
        }
    },

    // ⭐ FIXED: Unique + sparse → prevents duplicate null rollNumber error
    rollNumber: {
        type: String,
        required: function () {
            return this.role === 'student';
        },
        unique: true,
        sparse: true,  // <-- IMPORTANT FIX
        index: true
    },

    assignedStudents: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    ],

    assignedTeacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        index: true
    },

    isActive: {
        type: Boolean,
        default: true,
        index: true
    },

    lastLogin: {
        type: Date
    },

    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    },

    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// FIXED: Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
    try {
        return await bcrypt.compare(candidatePassword, this.password);
    } catch (error) {
        console.error('Password comparison error:', error);
        return false;
    }
};

// Update timestamp
userSchema.pre('save', function (next) {
    this.updatedAt = new Date();
    next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Update last login
userSchema.methods.updateLastLogin = async function () {
    this.lastLogin = new Date();
    await this.save();
};

// Virtual Display Name
userSchema.virtual('displayName').get(function () {
    return `${this.fullName} (${this.role})`;
});


// =========================
//      INDEXES FIXED
// =========================

// Combined role + department index
userSchema.index({ role: 1, department: 1 });

// Index for active users
userSchema.index({ role: 1, isActive: 1 });

// ⭐ Roll number sparse unique index (very important)
userSchema.index({ rollNumber: 1 }, { unique: true, sparse: true });

// Search index
userSchema.index(
    {
        fullName: 'text',
        username: 'text',
        email: 'text',
        rollNumber: 'text'
    },
    {
        weights: {
            fullName: 10,
            rollNumber: 5,
            username: 3,
            email: 2
        },
        name: 'UserSearchIndex'
    }
);

module.exports = mongoose.model('User', userSchema);

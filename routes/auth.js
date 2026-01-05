const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        console.log('🔐 Login attempt:', { username });
        
        if (!username || !password) {
            return res.status(400).json({ 
                success: false,
                message: 'Username and password are required' 
            });
        }

        // Find user by username or email (case insensitive)
        const user = await User.findOne({
            $or: [
                { username: username.toLowerCase().trim() },
                { email: username.toLowerCase().trim() }
            ]
        });

        if (!user) {
            console.log('❌ User not found:', username);
            return res.status(401).json({ 
                success: false,
                message: 'Invalid username or password' 
            });
        }

        console.log('👤 User found:', user.username, 'Role:', user.role, 'Active:', user.isActive);

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({ 
                success: false,
                message: 'Account is deactivated. Please contact administrator.' 
            });
        }

        // Check password
        const isValidPassword = await user.comparePassword(password);
        if (!isValidPassword) {
            console.log('❌ Invalid password for user:', user.username);
            return res.status(401).json({ 
                success: false,
                message: 'Invalid username or password' 
            });
        }

        // Update last login
        user.lastLogin = new Date();
        await user.save();

        // Set session
        req.session.userId = user._id;
        req.session.role = user.role;
        req.session.username = user.username;
        req.session.fullName = user.fullName;
        req.session.department = user.department;

        console.log('✅ Login successful:', user.username);

        res.json({
            success: true,
            message: 'Login successful',
            user: {
                id: user._id,
                username: user.username,
                role: user.role,
                fullName: user.fullName,
                email: user.email,
                department: user.department
            }
        });
    } catch (error) {
        console.error('🔥 Login error:', error);
        res.status(500).json({ 
            success: false,
            message: 'Server error. Please try again.' 
        });
    }
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Logout error:', err);
            return res.status(500).json({ 
                success: false,
                message: 'Logout failed' 
            });
        }
        res.clearCookie('connect.sid');
        res.json({ 
            success: true,
            message: 'Logout successful' 
        });
    });
});

// Check session
router.get('/check-session', (req, res) => {
    if (req.session && req.session.userId) {
        res.json({
            success: true,
            isAuthenticated: true,
            user: {
                id: req.session.userId,
                role: req.session.role,
                username: req.session.username,
                fullName: req.session.fullName,
                department: req.session.department
            }
        });
    } else {
        res.json({ 
            success: true,
            isAuthenticated: false 
        });
    }
});

module.exports = router;
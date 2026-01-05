const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.userId) {
        return next();
    }
    return res.status(401).json({ message: 'Unauthorized access. Please login.' });
};

const isAdmin = (req, res, next) => {
    if (req.session && req.session.role === 'admin') {
        return next();
    }
    return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
};

const isTeacher = (req, res, next) => {
    if (req.session && req.session.role === 'teacher') {
        return next();
    }
    return res.status(403).json({ message: 'Access denied. Teacher privileges required.' });
};

const isStudent = (req, res, next) => {
    if (req.session && req.session.role === 'student') {
        return next();
    }
    return res.status(403).json({ message: 'Access denied. Student privileges required.' });
};

const checkRole = (roles) => {
    return (req, res, next) => {
        if (req.session && roles.includes(req.session.role)) {
            return next();
        }
        return res.status(403).json({ message: 'Access denied. Insufficient privileges.' });
    };
};

module.exports = {
    isAuthenticated,
    isAdmin,
    isTeacher,
    isStudent,
    checkRole
};
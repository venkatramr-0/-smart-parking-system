
exports.requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Please log in first."
        });
    }

    next();
};

exports.requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.session.user) {
            return res.status(401).json({
                message: "Please log in first."
            });
        }

        if (!allowedRoles.includes(req.session.user.role)) {
            return res.status(403).json({
                message: "Access denied."
            });
        }

        next();
    };
};

const authorizeRoles = (...allowedRoles) => {

    return (req, res, next) => {

        // Check whether user is authenticated
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required!"
            });
        }

        // Check user role
        console.log("USER ROLE", req.user.role);
        console.log("ALLOWED ROLES:", allowedRoles);
        if (!allowedRoles.includes(req.user.role)) {
            
            return res.status(403).json({
                message: "Access denied! You do not have permission."
            });
        }

        // Allow access
        next();
    };
};

module.exports = authorizeRoles;
// middleware is the function which is executed before the execution of controller function  

import User from '../models/User.js'
import  jwt from 'jsonwebtoken'


const secretKey = process.env.SECRET_KEY; // Secret key for JWT, should be stored in .env file

export const protectedRoute = async (req, res, next) => {
    const token = req.headers.token; // Updated: Get token from Authorization header
    
    if (!token) {
        return res.status(401).json({ message: "Access denied, no token provided" });
    }
    
    try {
        const decoded = jwt.verify(token, secretKey);
        const user = await User.findById(decoded.userId);
        
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        
        const { password, ...userWithoutPassword } = user._doc;

        req.user = userWithoutPassword;
        next();
    } catch (error) {
        console.error(error);
        return res.status(401).json({ error: "Invalid token" }); // Changed status to 401 for invalid token
    }
}


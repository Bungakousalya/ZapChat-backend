import express from "express"
import {signup , login, updateProfile,checkAuth} from '../controllers/userController.js'
import { protectedRoute } from "../middleware/auth.js";

// Create an instance of Express Router
const userRouter=express.Router();

// Route for user registration
userRouter.post("/signup",signup); // Handles POST requests to /api/auth/signup

// Route for user login
userRouter.post("/login",login); // Handles POST requests to /api/auth/login

// Route for updating user profile (protected by auth middleware)
userRouter.put('/update-profile',protectedRoute,updateProfile); // Handles PUT requests to /api/auth/update-profile

userRouter.get("/check",protectedRoute,checkAuth)

export default userRouter; // Export the router for use in main application
// Importing the User model to interact with the users collection in MongoDB
import User from "../models/User.js";

// For hashing passwords
import bcrypt from "bcryptjs";

// For generating JWT tokens
import jwt from "jsonwebtoken";

// For image uploading (Cloudinary)
import cloudinary from '../lib/cloudinary.js'

// JWT secret key used for signing tokens (from environment variables)
const secretKey = process.env.SECRET_KEY;


/*
===============================================
1️⃣ USER SIGNUP (Register)
Frontend: Called on registration form submit
Route: POST /api/auth/signup
===============================================
*/
export const signup = async (req, res) => {
  try {
    // Extract user details from request body
    const { fullName, email, password, bio } = req.body;

    // 1. Basic validation – ensure no field is missing
    if (!fullName || !email || !password || !bio) {
      return res.status(400).json({ 
        success: false,
        message: "All fields are required" 
      });
    }

    // 2. Check if user already exists with the given email
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        message: "Email already exists" 
      });
    }

    // 3. Hash the password using bcrypt
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Create and store the new user in the DB
    const newUser = await User.create({
      fullName,
      email,
      password: hashedPassword,
      bio
    });

    // 5. Remove password before sending user back in response
    const { password: _, ...user } = newUser._doc;

    // 6. Return success response
    return res.status(201).json({
      success: true,
      user,  // sent to frontend to store in context or localStorage
      message: "User created successfully, please login."
    });

  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};



/*
===============================================
2️⃣ USER LOGIN
Frontend: Called on login form submit
Route: POST /api/auth/login
===============================================
*/
export const login = async (req, res) => {
  try {
    // Extract email and password from request body
    const { email, password } = req.body;

    // 1. Find user by email
    const userData = await User.findOne({ email });
    if (!userData) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // 2. Compare provided password with hashed password in DB
    const isPasswordCorrect = await bcrypt.compare(password, userData.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    // 3. Generate JWT token valid for 1 hour
    const token = jwt.sign({ userId: userData._id }, secretKey, { expiresIn: "1h" });

    // 4. Remove password from user object before returning
    const { password: _, ...userWithoutPassword } = userData._doc;

    // 5. Send user data and token back to frontend
    res.json({
      success: true,
      user: userWithoutPassword,  // Used on frontend to populate dashboard/context
      token,                      // Used on frontend to set in localStorage/cookies
      message: "Login successful",
    });

  } catch (error) {
    console.log(error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};



/*
===============================================
3️⃣ UPDATE USER PROFILE
Frontend: Called from profile settings screen
Route: PUT /api/auth/update-profile
===============================================
*/
export const updateProfile = async (req, res) => {
  try {
    // Get bio, name, and profile picture from frontend form
    const { bio, fullName, profilePic } = req.body;

    // Get user ID from request (set by auth middleware)
    const userId = req.user._id;

    // Create update object
    let updateData = { bio, fullName };

    // 1. If new profilePic is provided, upload to Cloudinary
    if (profilePic) {
      try {
        const uploadResult = await cloudinary.uploader.upload(profilePic, {
          folder: 'profile_pictures', // Cloudinary folder
          width: 500,
          height: 500,
          crop: 'limit'
        });

        // Add image URL to update data
        updateData.profilePic = uploadResult.secure_url;

      } catch (uploadError) {
        // Handle cloudinary upload failure
        console.error("Cloudinary upload error:", uploadError);
        return res.status(500).json({
          success: false,
          message: "Failed to upload profile picture"
        });
      }
    }

    // 2. Update user in MongoDB
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, select: '-password' } // Return updated user without password
    );

    // 3. If user not found in DB
    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // 4. Return updated user to frontend to update context/UI
    return res.json({
      success: true,
      user: updatedUser
    });

  } catch (error) {
    console.error("Profile update error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};



/*
===============================================
4️⃣ CHECK IF USER IS AUTHENTICATED
Frontend: Called during app load to check if token is valid
Route: GET /api/auth/check-auth
===============================================
*/
export const checkAuth = (req, res) => {
  // req.user is set by auth middleware (verified using JWT)
  res.json({ success: true, user: req.user });
};

import  mongoose from 'mongoose'

// Define the User schema (database structure)
const userSchema=new mongoose.Schema({
    email:{type:String , required:true, unique:true}, // Must be unique
    fullName:{type:String, required:true}, // Required field
    password:{type:String, required:true}, // Will be hashed before storage
    profilePic:{type:String , default:" "}, // Optional profile picture
    bio:{type:String} // Optional user biography

},{timestamps:true}); // Adds createdAt and updatedAt automatically

// Create and export User model based on the schema
export default mongoose.model("User",userSchema)
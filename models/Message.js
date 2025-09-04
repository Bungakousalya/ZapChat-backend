import  mongoose from 'mongoose'

// Define the Message schema
const MessageSchema=new mongoose.Schema({
    senderId:{ // Reference to the User who sent the message
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required:true
    },
    receiverId:{ // Reference to the User who received the message
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required:true
    },
    text:{type:String}, // Message text content
    image:{type:String}, // URL to image if message contains media
    seen:{type:Boolean,default:false} // Message read status

},{timestamps:true}); // Adds createdAt and updatedAt automatically

// Create and export Message model
export default mongoose.model("Message",MessageSchema)
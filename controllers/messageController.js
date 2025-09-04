// Importing the Message model from models (used to interact with messages in the DB)
import Message from '../models/Message.js';

// Importing the User model to interact with user data
import User from '../models/User.js';

// Importing cloudinary helper for uploading images
import cloudinary from "../lib/cloudinary.js";

// Importing socket instance and user-socket map to handle real-time updates
import { io, userSocketMap } from '../index.js';

/* 
===============================================
1️⃣ GET USERS FOR SIDEBAR WITH UNSEEN MESSAGES
Frontend: Called when sidebar loads to show user list + unread message count
Route: GET /api/messages/users
===============================================
*/
export const getUsersForSidebar = async (req, res) => {
  try {
    // Get the logged-in user's ID from the request (set by auth middleware)
    const userId = req.user._id;

    // 1. Fetch all users except the current user, and remove their password field
    const filteredUsers = await User.find({ _id: { $ne: userId } }).select("-password");

    // 2. Prepare an object to track number of unseen (unread) messages per user
    const unseenMessages = {};

    // 3. For each user, check if they have sent any unseen messages to the current user
    const promises = filteredUsers.map(async (user) => {
      const messages = await Message.find({
        senderId: user._id,       // sent by other user
        receiverId: userId,       // received by current user
        seen: false               // only messages not yet seen
      });

      // If there are any unseen messages, store the count
      if (messages.length > 0) {
        unseenMessages[user._id] = messages.length;
      }
    });

    // 4. Wait for all user-wise message queries to finish
    await Promise.all(promises);

    // 5. Send response with user list and unseen message counts
    res.status(200).json({
      success: true,
      users: filteredUsers,
      unseenMessages, // used in frontend to show notification badges
    });
  } catch (error) {
    // If error occurs, return 500 with the error message
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


/* 
===============================================
2️⃣ GET MESSAGES BETWEEN TWO USERS
Frontend: Called when user clicks on a chat in the sidebar to open the conversation
Route: GET /api/messages/:id (id = selected user ID)
===============================================
*/
export const getMessages = async (req, res) => {
  // Extract selected user's ID from URL params
  const { id: selectedUserId } = req.params;

  // Get current user ID from the request (from auth middleware)
  const myId = req.user._id;

  try {
    // 1. Find all messages between the two users (sent or received)
    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: selectedUserId },     // sent by me to selected user
        { senderId: selectedUserId, receiverId: myId }      // sent by selected user to me
      ]
    });

    // 2. Mark all messages from selected user to me as seen
    await Message.updateMany(
      { senderId: selectedUserId, receiverId: myId, seen: false },
      { seen: true }
    );

    // 3. Return the full conversation
    res.json({ success: true, messages });
  } catch (error) {
    // If any error occurs, send it back
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};


/* 
===============================================
3️⃣ MARK A SPECIFIC MESSAGE AS SEEN
Frontend: Called when a specific message is read (optional if not using bulk mark)
Route: PATCH /api/messages/seen/:id
===============================================
*/
export const markMessageAsSeen = async (req, res) => {
  try {
    // Get the message ID from the URL
    const { id } = req.params;

    // 1. Update the message's seen field to true
    await Message.findByIdAndUpdate(id, { seen: true });

    // 2. Send success response
    res.json({ success: true });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};


/* 
===============================================
4️⃣ SEND A NEW MESSAGE (with or without image)
Frontend: Called when user sends a new message (text or image)
Route: POST /api/messages/:id (id = receiver ID)
===============================================
*/
export const sendMessage = async (req, res) => {
  try {
    // Destructure message content from request body
    const { text, image } = req.body;

    // Get receiver ID from route param
    const receiverId = req.params.id;

    // Get sender ID from request (set by auth middleware)
    const senderId = req.user._id;

    let imageUrl; // Will hold image URL if uploaded

    // 1. If image is provided, upload to Cloudinary
    if (image) {
      const cloudinaryResponse = await cloudinary.uploader.upload(image, {
        folder: "chatApp", // image will be stored inside "chatApp" folder in cloudinary
      });

      // Save secure URL of the uploaded image
      imageUrl = cloudinaryResponse.secure_url;
    }

    // 2. Create new message object
    const newMessage = new Message({
      senderId,       // who is sending
      receiverId,     // who is receiving
      text,           // message text
      image: imageUrl || "", // optional image
    });

    // 3. Save message to MongoDB
    await newMessage.save();

    // 4. Check if receiver is currently online using userSocketMap
    const receiverSocketid = userSocketMap[receiverId];

    // 5. If receiver is online, send real-time update using socket.io
    if (receiverSocketid) {
      io.to(receiverSocketid).emit("newMessage", newMessage); 
      // 👆 Frontend listens for 'newMessage' event to update chat in real-time
    }

    // 6. Send success response back to frontend
    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: newMessage,
    });

  } catch (error) {
    console.log(error.message);

    // Send error response if anything goes wrong
    res.status(500).json({
      success: false,
      message: "Failed to send message",
    });
  }
};

/*
---------------------------------------------------------------
Explanation of:
  $or condition in getMessages():
    → Used to get all messages going in either direction
      between current user and selected user.
      Example: A → B and B → A
---------------------------------------------------------------
*/

import express from "express";
import { protectedRoute } from "../middleware/auth.js"; // Authentication middleware
import { 
  getMessages,           // Controller to fetch conversation
  getUsersForSidebar,    // Controller to get sidebar user list
  markMessageAsSeen,     // Controller to mark messages as read
  sendMessage            // Controller to send new messages
} from "../controllers/messageController.js";



// Create router instance
const messageRouter = express.Router();

// GET /api/messages/users - Get list of users for sidebar
messageRouter.get("/users", protectedRoute, getUsersForSidebar);

// GET /api/messages/:id - Get messages with specific user
messageRouter.get("/:id", protectedRoute, getMessages);

// PUT /api/messages/mark/:id - Mark message as seen
messageRouter.put("/mark/:id", protectedRoute, markMessageAsSeen);

// POST /api/messages/send/:id - Send a new message
messageRouter.post("/send/:id", protectedRoute, sendMessage);

export default messageRouter; // Export the configured router
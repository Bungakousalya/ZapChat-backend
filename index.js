// | Your Setup                 | Correct Import                       |
// | -------------------------- | ------------------------------------ |
// | ES Module (`type: module`) | `import express from 'express'`      |
// | CommonJS (default Node.js) | `const express = require('express')` |
//When using Socket.IO:
// Express handles HTTP requests (like REST API endpoints).
// Socket.IO handles WebSocket connections (for real-time communication).
// To make both work on the same server and port, you create the server manually using Node’s http module. 


import express from 'express';
import "dotenv/config";
import cors from 'cors';
import http from 'http';
import mongoose from 'mongoose';
import userRouter from './routes/userRoutes.js';
import messageRouter from './routes/messageRoutes.js';
import { Server } from 'socket.io';



//create express app and http server
const app=express();
const server=http.createServer(app);

//Initialize socket.io server
export const io=new Server(server,{
    cors:{origin:"*"}
})



//socket.io connection handler
//  Custom: Store which users are currently online
export const userSocketMap = {}; // Example: { "userId123": "socketId456" }

//  Inbuilt: Listen for new socket connection
io.on("connection", (socket) => {
  //  Inbuilt: Access query parameters from frontend connection
  const userId = socket.handshake.query.userId;

  //  Use case: Save mapping of userId to their socket.id
  if (userId) userSocketMap[userId] = socket.id;

  console.log("User connected:", userId);
  console.log(" userSocketMap:", userSocketMap);

  //  Inbuilt: Emit data to ALL connected sockets
  //  Custom: 'getOnlineUsers' is a custom event name you chose
  //  Use case: Inform all clients who is currently online
  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  //  Inbuilt: Listen for socket disconnection
  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", userId);

    //  Custom: Remove disconnected user from the map
    delete userSocketMap[userId];

    //  Use case: Inform all users again who is still online
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

mongoose.connect(process.env.MONGO_URL)
.then(()=>console.log("✅ MongoDB Connected"))
.catch(err => console.error("❌ MongoDB Error:", err));

//Middleware setup
app.use(express.json({limit:"4mb"}));
app.use(cors());
app.use("/api/status" , (req,res)=>res.send("server is live"))
app.use("/api/auth",userRouter)
app.use("/api/messages",messageRouter)

const PORT = process.env.PORT ||5000;
server.listen(PORT,()=>console.log("server is running on PORT"+" "+ PORT))





// | Code                                | Type      | Explanation                                          |
// | ----------------------------------- | --------- | ---------------------------------------------------- |
// | `io.on("connection", callback)`     | ✅ Inbuilt | Called when a new client connects to the server      |
// | `socket.handshake.query`            | ✅ Inbuilt | Extracts query parameters sent during connection     |
// | `socket.on("disconnect", callback)` | ✅ Inbuilt | Called automatically when the user disconnects       |
// | `io.emit(event, data)`              | ✅ Inbuilt | Sends an event and data to **all connected clients** |
// | `socket.id`                         | ✅ Inbuilt | Unique ID assigned to each socket connection         |



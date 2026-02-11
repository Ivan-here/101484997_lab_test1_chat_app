//Ivan Barnash
//101484997

const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const path = require("path");

const User = require("./models/User");
const GroupMessage = require("./models/GroupMessage");
const PrivateMessage = require("./models/PrivateMessage");
const authRoutes = require("./routes/authorization");

const app = express();
const server = http.createServer(app);
const io = require("socket.io")(server, { cors: { origin: "*" } });
const ROOMS = ["News", "Sports", "TV Shows", "UFC", "NFL"];

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/views", express.static(path.join(__dirname, "views")));
app.use("/api/auth", authRoutes);
app.get("/", (req, res) => res.redirect("/views/login.html"));

mongoose.connect("mongodb+srv://admin:admin@cluster0.pr9ljgt.mongodb.net/labtest1?appName=Cluster0")
    .then(() => console.log("connected to mongo"))
    .catch(err => console.error("mongo error:", err.message));

io.use(async (socket, next) => {
    const username = socket.handshake.auth?.username;
    if (!username) return next(new Error("No username"));
    const user = await User.findOne({ username: username.trim() });
    if (!user) return next(new Error("Invalid user"));
    socket.username = user.username;
    next();
});

io.on("connection", (socket) => {
    socket.emit("rooms_list", ROOMS);

    socket.join(socket.username);
    socket.on("join_room", async (room) => {
        if (!ROOMS.includes(room)) return;

        //one room at a time
        for (const r of socket.rooms) {
            if (r !== socket.id && r !== socket.username) socket.leave(r);
        }
        socket.join(room);
        socket.currentRoom = room;
        socket.emit("joined_room", room);
        socket.to(room).emit("system_message", `${socket.username} joined ${room}`);

        const history = await GroupMessage.find({ room }).sort({ date_sent: -1 }).limit(30);
        socket.emit("room_history", history.reverse());
    });

    socket.on("leave_room", () => {
        const room = socket.currentRoom;
        if (!room) return;
        socket.leave(room);
        socket.to(room).emit("system_message", `${socket.username} left ${room}`);
        socket.currentRoom = null;
        socket.emit("left_room");
    });

    socket.on("typing", (isTyping) => {
        const room = socket.currentRoom;
        if (!room) return;
        socket.to(room).emit("typing", { username: socket.username, isTyping: !!isTyping });
    });

    socket.on("group_message", async (text) => {
        const room = socket.currentRoom;
        if (!room) return;

        const message = String(text || "").trim();
        if (!message) return;

        const msg = await GroupMessage.create({
            from_user: socket.username,
            room,
            message
        });

        io.to(room).emit("group_message", msg);
    });

    socket.on("private_message", async ({ to_user, message }) => {
        const to = String(to_user || "").trim();
        const text = String(message || "").trim();
        if (!to || !text) return;

        //does the recipient exist
        const exists = await User.findOne({ username: to });
        if (!exists) return;

        const msg = await PrivateMessage.create({
            from_user: socket.username,
            to_user: to,
            message: text
        });

        io.to(socket.username).emit("private_message", msg);
        io.to(to).emit("private_message", msg);
    });
});

server.listen(3000, () => {
    console.log(`Server running on http://localhost:${3000}`);
});
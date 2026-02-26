// server.js
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken"); // ✅ Add JWT

const app = express();
app.use(cors());
app.use(express.json());

// Secret key for JWT
const JWT_SECRET = "habittracker_secret"; // ⚠️ In production, use env variable

// MongoDB Connection
mongoose.connect("mongodb://127.0.0.1:27017/habitTrackerDB")
.then(() => console.log("MongoDB Connected ✅"))
.catch(err => console.log("MongoDB Error:", err));

// ================== SCHEMAS ==================
const userSchema = new mongoose.Schema({
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
});

const habitSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);
const Habit = mongoose.model("Habit", habitSchema);

// ================== ROUTES ==================

// Test route
app.get("/", (req, res) => {
    res.send("Backend is running 🚀");
});

// -------- SIGNUP --------
app.post("/signup", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password)
            return res.status(400).json({ message: "All fields required ❌" });

        const existingUser = await User.findOne({ email });
        if (existingUser)
            return res.json({ message: "Email already exists ❌" });

        const newUser = new User({ username, email, password });
        await newUser.save();

        res.json({ message: "User saved successfully ✅" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Error saving user ❌" });
    }
});

// -------- LOGIN --------
app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.json({ message: "User not found ❌" });

        if (user.password !== password)
            return res.json({ message: "Invalid password ❌" });

        // ✅ Generate JWT token
        const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: "2h" });

        res.json({ message: "Login successful ✅", token });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error ❌" });
    }
});

// ======== MIDDLEWARE ========
const verifyToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) return res.status(401).json({ error: "Access denied ❌" });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded; // attach user info
        next();
    } catch (err) {
        return res.status(403).json({ error: "Invalid token ❌" });
    }
};

// -------- PROTECTED USER INFO --------
app.get("/protected", verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.json({ error: "User not found ❌" });

        res.json({ username: user.username, email: user.email });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Server error ❌" });
    }
});

// -------- HABITS --------

// Add habit
app.post("/habit", verifyToken, async (req, res) => {
    const { title } = req.body;
    if (!title) return res.json({ error: "Habit title required ❌" });

    try {
        const newHabit = new Habit({ userId: req.user.id, title });
        await newHabit.save();
        res.json({ message: "Habit added ✅", habit: newHabit });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Server error ❌" });
    }
});

// Get habits
app.get("/habits", verifyToken, async (req, res) => {
    try {
        const habits = await Habit.find({ userId: req.user.id });
        res.json({ habits });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Server error ❌" });
    }
});

// Toggle habit completed
app.put("/habit/:id/toggle", verifyToken, async (req, res) => {
    try {
        const habit = await Habit.findOne({ _id: req.params.id, userId: req.user.id });
        if (!habit) return res.json({ error: "Habit not found ❌" });

        habit.completed = !habit.completed;
        await habit.save();
        res.json({ message: "Habit updated ✅", habit });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Server error ❌" });
    }
});

// Delete habit
app.delete("/habit/:id", verifyToken, async (req, res) => {
    try {
        const habit = await Habit.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        if (!habit) return res.json({ error: "Habit not found ❌" });

        res.json({ message: "Habit deleted ✅" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Server error ❌" });
    }
});

// ================== SERVER ==================
app.listen(3000, () => console.log("Server running at http://localhost:3000 🚀"));
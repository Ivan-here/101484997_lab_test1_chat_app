//Ivan Barnash
//101484997

const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../models/User");

const router = express.Router();

router.post("/signup", async (req, res) => {
    try {
        const { username, firstname, lastname, password } = req.body;
        if (!username || !firstname || !lastname || !password) {
            return res.status(400).json({error: "Please, fill all the fields"});
        }
        const exists = await User.findOne({username: username.trim()});
        if (exists) return res.status(409).json({error: "User already exists"});
        const hashed = await bcrypt.hash(password, 10);
        await User.create({
            username: username.trim(),
            firstname: firstname.trim(),
            lastname: lastname.trim(),
            password: hashed
        });
        res.json({message: "Signed up"});
    } catch (err) {
        res.status(500).json({error: "Server error", details: err.message});
    }
});

router.post("/login", async (req, res) => {
    try {
        const {username, password} = req.body;
        if (!username || !password) return res.status(400).json({error: "Please fill all the fields"});

        const user = await User.findOne({username: username.trim()});
        if (!user) return res.status(401).json({error: "Invalid username or password"});
        const ok = await bcrypt.compare(password, user.password);
        if (!ok) return res.status(401).json({error: "Invalid username or password"});
        res.json({
            message: "Login successful",
            user: {username: user.username, firstname: user.firstname, lastname: user.lastname}
        });
    } catch (err) {
        res.status(500).json({ error: "Server error", details: err.message });
    }
});

module.exports = router;
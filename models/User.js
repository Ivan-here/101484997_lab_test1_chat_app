//Ivan Barnash
//101484997

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: { type: String, unique: true, required: true, trim: true },
    firstname: { type: String, required: true, trim: true },
    lastname: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    createon: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", userSchema);
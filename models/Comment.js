const mongoose = require("mongoose");
require("./User")

const schema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
  },
    body: {
    type: String,
    required: true,
  },
    email: {
    type: String,
    required: true,
  },
    score: {
    type: Number,
    default: 5,
  },
    isAccept: {
    type: Boolean,
    default: false,
  },
    date: {
    type: Date,
    default: () => Date.now(),
    immutable: false,
  },
  userID:{
    type: mongoose.Types.ObjectId,
    ref: "User",
  },
  hasAnswer: {
  type: Boolean,
  default: false,
  },
  isAnswer: {
    type: Boolean,
    default: false,
  },
  mainComment: {
    type: mongoose.Types.ObjectId,
    ref: "Comment",
    required: false,
  },

});

const model = mongoose.models.Comment || mongoose.model("Comment", schema);

module.exports = model;
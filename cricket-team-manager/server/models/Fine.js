const mongoose = require('mongoose');

const FineSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    team: {
        type: mongoose.Schema.ObjectId,
        ref: 'Team',
        required: true
    },
    amount: {
        type: Number,
        required: [true, 'Please add a fine amount']
    },
    reason: {
        type: String,
        required: [true, 'Please add a reason for the fine']
    },
    isPaid: {
        type: Boolean,
        default: false
    },
    match: {
        type: mongoose.Schema.ObjectId,
        ref: 'Match'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Fine', FineSchema);

// const mongoose = require('mongoose');

// const TeamSchema = new mongoose.Schema({
//     name: {
//         type: String,
//         required: [true, 'Please add a team name'],
//         unique: true,
//         trim: true,
//         maxlength: [50, 'Name can not be more than 50 characters']
//     },
//     leader: {
//         type: mongoose.Schema.ObjectId,
//         ref: 'User',
//         required: true
//     },
//     members: [{
//         type: mongoose.Schema.ObjectId,
//         ref: 'User'
//     }],
//     joinRequests: [{
//         type: mongoose.Schema.ObjectId,
//         ref: 'User'
//     }],
//     createdAt: {
//         type: Date,
//         default: Date.now
//     }
// });

// module.exports = mongoose.model('Team', TeamSchema);


const mongoose = require('mongoose');

const TeamSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please add team name']
    },
    leader: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    players: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    ],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Team', TeamSchema);

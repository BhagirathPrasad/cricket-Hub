// const mongoose = require('mongoose');

// const MatchSchema = new mongoose.Schema({
//     team: {
//         type: mongoose.Schema.ObjectId,
//         ref: 'Team',
//         required: true
//     },
//     opponent: {
//         type: String,
//         required: [true, 'Please add an opponent']
//     },
//     date: {
//         type: Date,
//         required: [true, 'Please add a date and time']
//     },
//     location: {
//         // GeoJSON Point
//         type: {
//             type: String,
//             enum: ['Point'],
//             default: 'Point'
//         },
//         coordinates: {
//             type: [Number], // [longitude, latitude]
//             index: '2dsphere'
//         },
//         formattedAddress: String,
//         street: String,
//         city: String,
//         state: String,
//         zipcode: String,
//         country: String
//     },
//     createdAt: {
//         type: Date,
//         default: Date.now
//     }
// });

// module.exports = mongoose.model('Match', MatchSchema);


const mongoose = require('mongoose');

const MatchSchema = new mongoose.Schema({
    team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
        required: true
    },

    opponent: {
        type: String,
        required: [true, 'Please add an opponent']
    },

    date: {
        type: Date,
        required: [true, 'Please add match date and time']
    },

    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            index: '2dsphere'
        },
        formattedAddress: String,
        street: String,
        city: String,
        state: String,
        zipcode: String,
        country: String
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Match', MatchSchema);

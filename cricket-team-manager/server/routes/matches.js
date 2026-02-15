
const express = require('express');
const router = express.Router();

const {
    createMatch,
    getMatches,
    getMatch,
    deleteMatch
} = require('../controllers/matches');

router.route('/')
    .post(createMatch)
    .get(getMatches);

router.route('/:id')
    .get(getMatch)
    .delete(deleteMatch);

module.exports = router;

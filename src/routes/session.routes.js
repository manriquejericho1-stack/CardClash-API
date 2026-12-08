const { Router } = require('express');
const sessionController = require('../controllers/session.controller');
const playerController = require('../controllers/player.controller');
const gameplayController = require('../controllers/gameplay.controller');
const rules = require('../validators/session.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.post('/', requireUser('HOST', 'ADMIN'), rules.createRules, validate, sessionController.create);
router.get('/:code', rules.codeParam, validate, sessionController.get);
router.patch('/:code', requireUser('HOST', 'ADMIN'), rules.updateRules, validate, sessionController.update);

router.post('/:code/players', requireUser(), rules.joinRules, validate, playerController.join);
router.get('/:code/players', rules.codeParam, validate, playerController.list);

router.get('/:code/question', requireUser(), rules.codeParam, validate, gameplayController.getQuestion);
router.post('/:code/answers', requireUser(), rules.answerRules, validate, gameplayController.submitAnswer);
router.get('/:code/leaderboard', rules.leaderboardRules, validate, gameplayController.leaderboard);

module.exports = router;

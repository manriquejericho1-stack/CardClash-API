const { Router } = require('express');
const controller = require('../controllers/user.controller');
const { roleRules } = require('../validators/auth.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.use(requireUser('ADMIN'));

router.get('/', controller.list);
router.patch('/:id/role', roleRules, validate, controller.changeRole);

module.exports = router;

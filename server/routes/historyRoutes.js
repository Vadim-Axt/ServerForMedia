const router = require('express').Router();
const historyController = require('../contreollers/historyController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware); // Все роуты истории защищены
router.post('/progress', historyController.saveProgress);
router.get('/:videoId', historyController.getVideoProgress);

module.exports = router;
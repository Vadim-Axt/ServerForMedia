const router = require('express').Router();
const videoController = require('../contreollers/videoController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', videoController.getVideos);
router.get('/:id/stream', videoController.streamVideo);
router.post('/:videoId/suggest-name', authMiddleware, videoController.suggestName);

module.exports = router;
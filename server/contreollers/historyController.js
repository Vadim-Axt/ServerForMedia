const db = require('../config/db');

// Сохранение / обновление прогресса просмотров
exports.saveProgress = async (req, res) => {
  try {
    const { videoId, progressSeconds, isCompleted } = req.body;
    const userId = req.user.id;

    await db.query(
      `INSERT INTO watch_history (user_id, video_id, progress_seconds, is_completed, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, video_id)
       DO UPDATE SET
         progress_seconds = EXCLUDED.progress_seconds,
         is_completed = EXCLUDED.is_completed,
         updated_at = CURRENT_TIMESTAMP`,
      [userId, videoId, progressSeconds, isCompleted || false]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Ошибка сохранения прогресса' });
  }
};

// Получение прогресса для конкретного видео
exports.getVideoProgress = async (req, res) => {
  try {
    const { videoId } = req.params;
    const result = await db.query(
      'SELECT progress_seconds, is_completed FROM watch_history WHERE user_id = $1 AND video_id = $2',
      [req.user.id, videoId]
    );

    res.json(result.rows[0] || { progress_seconds: 0, is_completed: false });
  } catch (err) {
    res.status(500).json({ message: 'Ошибка получения истории' });
  }
};
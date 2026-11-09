const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const VIDEO_DIRS = [
    '/media/video1', 
    '/media/video2'  
];
const SUPPORTED_EXTENSIONS = new Set(['.mp4', '.webm', '.mkv', '.mov', '.avi']);

// Вспомогательная функция для очистки путей от Docker-монтирования (если запускаете локально на Windows)
function getCleanHostPath(dirEntry) {
    // Если путь содержит двоеточие с маппингом (например, путь:контейнер:ro)
    // Но учитываем букву диска в начале Windows-путей (например, "D:/...")
    const parts = dirEntry.split(':');
    if (parts.length > 2 || (parts.length === 2 && !parts[0].match(/^[a-zA-Z]$/))) {
        // Возвращаем первую часть (путь на хосте)
        return parts[0];
    }
    return dirEntry;
}

// Функция перемешивания массива (Алгоритм Фишера-Йетса)
function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

async function scanDirectory(dir, baseDir = dir) {
    let results = [];
    try {
        const entries = await fs.promises.readdir(dir, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                results = results.concat(await scanDirectory(fullPath, baseDir));
            } else {
                const ext = path.extname(entry.name).toLowerCase();
                if (SUPPORTED_EXTENSIONS.has(ext)) {
                    const stats = await fs.promises.stat(fullPath);
                    const relativePath = path.relative(baseDir, fullPath);
                    const filePayload = JSON.stringify({ baseDir, relativePath });
                    const id = Buffer.from(filePayload).toString('base64url');
                
                    results.push({
                        id, 
                        name: entry.name,
                        relativePath,
                        baseDirName: path.basename(baseDir),
                        size: stats.size,
                        ext,
                        birthtime: stats.birthtimeMs, // Время создания файла
                        mtime: stats.mtimeMs          // Время изменения файла
                    });
                }
            }
        }
    } catch (err) {
        console.error(`Ошибка чтения директории ${dir}`, err.message);
    }
    return results;
}

// Кэш для случайного порядка, чтобы пагинация работала корректно
let cachedRandomVideos = null;
let lastScanTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // Обновлять кэш раз в 5 минут (или можно убрать кэш)

exports.getVideos = async (req, res) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 12;
        const search = (req.query.q || '').trim().toLowerCase();

        // нужно ли пересканировать файлы
        const now = Date.now();
        if (!cachedRandomVideos || (now - lastScanTime > CACHE_TTL)) {
            let allVideos = [];
            for (const rawDir of VIDEO_DIRS) {
                const dir = getCleanHostPath(rawDir);
                if (fs.existsSync(dir)) {
                    allVideos = allVideos.concat(await scanDirectory(dir));
                }
            }

            // ВАРИАНТЫ СОРТИРОВКИ:

            // Вариант 1: Порядок на диске / по времени изменения (от новых к старым)
            // allVideos.sort((a, b) => b.mtime - a.mtime);

            // Вариант 2: Порядок на диске / по времени создания
            // allVideos.sort((a, b) => b.birthtime - a.birthtime);

            // Вариант 3: Случайный порядок (перемешивание один раз при сканировании)
            cachedRandomVideos = shuffleArray(allVideos);
            
            lastScanTime = now;
        }

        const customNamesRes = await db.query('SELECT video_id, custom_name FROM video_custom_names');
        const customNamesMap = new Map(customNamesRes.rows.map(r => [r.video_id, r.custom_name]));
 
        let processedVideos = cachedRandomVideos.map(v => ({
            ...v,
            displayName: customNamesMap.get(v.id) || v.name
        }));

        if (search) {
            processedVideos = processedVideos.filter(v => 
                v.displayName.toLowerCase().includes(search) ||
                v.relativePath.toLowerCase().includes(search)
            );
        }

        const total = processedVideos.length;
        const startIndex = (page - 1) * limit;
        const paginated = processedVideos.slice(startIndex, startIndex + limit);

        res.json({
            date: paginated,
            pagination: { total, totalPage: Math.ceil(total / limit) || 1, currentPage: page, limit }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Ошибка получения списка видео" });
    }
}

exports.streamVideo = (req, res) => {
  try {
    const rawPayload = Buffer.from(req.params.id, 'base64url').toString('utf-8');
    const { baseDir, relativePath } = JSON.parse(rawPayload);
    const filePath = path.join(baseDir, relativePath);

    if (!fs.existsSync(filePath)) return res.status(404).send('File not found');

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(filePath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      });
      file.pipe(res);
    } else {
      res.writeHead(200, { 'Content-Length': fileSize, 'Content-Type': 'video/mp4' });
      fs.createReadStream(filePath).pipe(res);
    }
  } catch (err) {
    res.status(500).send('Server Error');
  }
};

exports.suggestName = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { rightName, queryName } = req.body;

    await db.query(
      `INSERT INTO query_video_name (video_id, right_name, query_name, user_id)
       VALUES ($1, $2, $3, $4)`,
      [videoId, rightName, queryName, req.user.id]
    );

    res.json({ message: 'Предложение отправлено на рассмотрение' });
  } catch (err) {
    res.status(500).json({ message: 'Ошибка сохранения предложения' });
  }
};
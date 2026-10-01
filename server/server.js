// server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Сканируемые директории
const VIDEO_DIRS = [
  '/home/vadim/video-for-test-server',
  '/home/vadim/Видео'
];

const SUPPORTED_EXTENSIONS = new Set(['.mp4', '.webm', '.mkv', '.mov', '.avi']);

app.use(cors());
app.use(express.json());

/**
 * Рекурсивное асинхронное сканирование папки
 */
async function scanDirectory(dir, baseDir = dir) {
  let results = [];
  try {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      if (entry.isDirectory()) {
        const subResults = await scanDirectory(fullPath, baseDir);
        results = results.concat(subResults);
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (SUPPORTED_EXTENSIONS.has(ext)) {
          const stats = await fs.promises.stat(fullPath);
          const relativePath = path.relative(baseDir, fullPath);
          
          // Кодируем пути в безопасный Base64URL ID
          const filePayload = JSON.stringify({ baseDir, relativePath });
          const id = Buffer.from(filePayload).toString('base64url');

          results.push({
            id,
            name: entry.name,
            relativePath,
            baseDirName: path.basename(baseDir),
            size: stats.size,
            ext,
            createdAt: stats.birthtime,
            updatedAt: stats.mtime
          });
        }
      }
    }
  } catch (err) {
    console.error(`Ошибка чтения директории ${dir}:`, err.message);
  }
  return results;
}

/**
 * Сбор списка видео со всех зарегистрированных директорий
 */
async function getAllVideos() {
  let allVideos = [];
  for (const dir of VIDEO_DIRS) {
    if (fs.existsSync(dir)) {
      const videos = await scanDirectory(dir);
      allVideos = allVideos.concat(videos);
    }
  }
  return allVideos;
}

/**
 * API: Получение списка видео с пагинацией и поиском
 */
app.get('/api/videos', async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 12;
  const search = (req.query.q || req.query.search || '').trim().toLowerCase();

  let allVideos = await getAllVideos();

  if (search) {
    allVideos = allVideos.filter(v => 
      v.name.toLowerCase().includes(search) || 
      v.relativePath.toLowerCase().includes(search)
    );
  }

  const total = allVideos.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const startIndex = (page - 1) * limit;
  const paginatedVideos = allVideos.slice(startIndex, startIndex + limit);

  res.json({
    data: paginatedVideos,
    pagination: {
      total,
      totalPages,
      currentPage: page,
      limit
    }
  });
});

/**
 * API: Стриминг видео по чанкам (HTTP Range 206)
 */
app.get('/api/videos/:id/stream', (req, res) => {
  try {
    const rawPayload = Buffer.from(req.params.id, 'base64url').toString('utf-8');
    const { baseDir, relativePath } = JSON.parse(rawPayload);
    const filePath = path.join(baseDir, relativePath);

    if (!fs.existsSync(filePath)) {
      return res.status(404).send('File not found');
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mkv': 'video/x-matroska',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo'
    };
    const contentType = mimeTypes[ext] || 'video/mp4';

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(filePath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes \({start}-\){end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': contentType,
      });
      file.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': contentType,
      });
      fs.createReadStream(filePath).pipe(res);
    }
  } catch (err) {
    console.error('Ошибка при стриминге:', err);
    res.status(500).send('Server Error');
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
  console.log(`Сканируемые папки:`, VIDEO_DIRS);
});
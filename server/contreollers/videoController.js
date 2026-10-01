const fs = require('fs');
const path = require('path');
const db = require('../config/db')

const VIDEO_DIRS = [
    '/home/vadim/video-for-test-server',
    '/home/vadim/Видео'
]
const SUPPORtED_EXTENSIONS = new Set(['.mp4', '.webm', '.mkv', '.mov', '.avi'])

async function scanDirectory(dir, baseDir = dir) {
    let results = [];
    try {
        const entries = await fs.promises.readdir(dir, {withFileTypes:true})
        for(const entry of entries) {
            const fullPath = path.join(dir, entry.name)
            if(entry.isDirectory()) {
                results = results.concat(await scanDirectory(fullPath, baseDir))
            } else {
                const ext = path.extname(entry.name).toLowerCase();
                if(SUPPORtED_EXTENSIONS.has(ext)) {
                    const stats = await fs.promises.stat(fullPath)
                    const relativePath = path.relative(baseDir, fullPath)
                    const filePayload = JSON.stringify({baseDir, relativePath})
                    const id = Buffer.from(filePayload).toString('base64url')
                
                    results.push({
                        id, 
                        name: entry.name,
                        relativePath,
                        baseDirName: path.basename(baseDir),
                        size: stat.size,
                        ext
                    })
                }
            }
        }
    } catch (err) {
        console.error(`Ошибка чтения дириктории ${dir}`, err.message)
    }
    return results
}

exports.getVideo = async (req, res) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 12;
        const search = (req.query.q || '').trim().toLowerCase();

        let allVideos = []
        for(const dir of VIDEO_DIRS) {
            if (fs.existsSync(dir)) {
                allVideos = allVideos.concat(await scanDirectory(dir))
            }
        }

        const customNamesRes = await db.query('SELECT video_id, custom_name FROM video_custom_names');
        const customNamesMap = new Map(customNamesRes.rowCount.map(r => [r.video_id, r.custom_name]))
 
        allVideos = allVideos.map(v => ({
            ...v,
            displayName: customNamesMap.get(v.id) || v.name
        }))

        if (search) {
            allVideos = allVideos.filter(v => 
                v.displayName.toLowerCase().includes(search) ||
                v.relativePath.toLowerCase().includes(search)
            )
        }

        const total = allVideos.length
        const startIndex = (page - 1) * limit
        const paginated = allVideos.slice(startIndex, startIndex + limit)

        res.json({
            date: paginated,
            pagination: { total, totalPage: Math.ceil(total / limit) || 1, currentPage: page, limit}
        })
    } catch (err) {
        res.status(500).json({message: "Ошибка получения списка видео"})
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
        'Content-Range': `bytes \({start}-\){end}/${fileSize}`,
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
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadRoot = path.resolve(__dirname, '..', 'uploads');
const videoDir = path.join(uploadRoot, 'videos');
const imageDir = path.join(uploadRoot, 'posters');

[uploadRoot, videoDir, imageDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination(req, file, cb) {
    if (file.mimetype.startsWith('video/')) {
      cb(null, videoDir);
    } else {
      cb(null, imageDir);
    }
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname) || '';
    const safeName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9-_]/g, '_')
      .slice(0, 48);
    cb(null, `${Date.now()}-${safeName}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  const allowedVideo = ['video/mp4', 'video/webm', 'video/quicktime'];
  const allowedImage = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedVideo.includes(file.mimetype) || allowedImage.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Unsupported file type. Upload MP4/WebM videos or JPEG/PNG/WebP images.'));
  }
}

const uploadMedia = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 250 * 1024 * 1024, // 250 MB for large MP4 trailers
  },
});

module.exports = { uploadMedia, uploadRoot };

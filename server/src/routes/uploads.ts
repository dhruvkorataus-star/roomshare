import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { uploadImage } from '../lib/cloudinary.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const parseImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files can be uploaded'));
    }
  },
}).single('image');

// Multer reports bad files by passing an error along, which would otherwise
// surface as an HTML 500. Turn those into a plain 400 instead.
function handleImageUpload(req: Request, res: Response, next: NextFunction) {
  parseImage(req, res, (err) => {
    if (err) {
      const message =
        err.code === 'LIMIT_FILE_SIZE' ? 'Images must be smaller than 5MB' : err.message;
      res.status(400).json({ error: message });
      return;
    }
    next();
  });
}

router.post('/', requireAuth, handleImageUpload, async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No image was provided' });
      return;
    }

    const image = await uploadImage(req.file.buffer);
    res.status(201).json({ image });
  } catch (err) {
    console.error('upload error:', err);
    res.status(500).json({ error: 'Could not upload the image' });
  }
});

export default router;

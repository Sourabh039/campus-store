// Photo upload middleware (uses the multer library).
// The phone sends photos as "multipart/form-data" (not JSON). Multer reads that,
// saves each photo into backend/uploads/products/ (utils/storage.js may then move it
// to Cloudinary), and gives us:
//   req.files -> the saved photos     req.body -> the normal text fields
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const PRODUCT_DIR = path.join(__dirname, '..', '..', 'uploads', 'products');
fs.mkdirSync(PRODUCT_DIR, { recursive: true }); // create the folder if it is missing

const MAX_PHOTOS = 5;
const MAX_SIZE_MB = 5;

// Allowed photo types -> file extension we save them with.
const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: PRODUCT_DIR,
  // Random file name, so two students uploading "photo.jpg" never clash,
  // and nobody can guess other file names.
  filename: (req, file, cb) => {
    cb(null, crypto.randomBytes(16).toString('hex') + ALLOWED_TYPES[file.mimetype]);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024, files: MAX_PHOTOS },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    const err = new Error('Photos must be JPG, PNG or WebP');
    err.status = 400;
    return cb(err);
  },
}).array('images', MAX_PHOTOS); // the form field is called "images"

// Wraps multer so its errors become friendly 400 messages.
function uploadProductImages(req, res, next) {
  upload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: `Each photo must be ${MAX_SIZE_MB} MB or smaller` });
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ message: `You can add up to ${MAX_PHOTOS} photos` });
    }
    if (err.status === 400) {
      return res.status(400).json({ message: err.message });
    }
    return next(err);
  });
}

// (Storing photos in the cloud and deleting them is done by utils/storage.js.)

// ---- Profile photo (FR-2.1): ONE photo in the form field "photo", saved in uploads/profiles/ ----
const PROFILE_DIR = path.join(__dirname, '..', '..', 'uploads', 'profiles');
fs.mkdirSync(PROFILE_DIR, { recursive: true });

const profileUpload = multer({
  storage: multer.diskStorage({
    destination: PROFILE_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + ALLOWED_TYPES[file.mimetype]),
  }),
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    const err = new Error('Photo must be JPG, PNG or WebP');
    err.status = 400;
    return cb(err);
  },
}).single('photo');

function uploadProfilePhoto(req, res, next) {
  profileUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: `The photo must be ${MAX_SIZE_MB} MB or smaller` });
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ message: 'Send one photo in the field "photo"' });
    }
    if (err.status === 400) return res.status(400).json({ message: err.message });
    return next(err);
  });
}

module.exports = { uploadProductImages, uploadProfilePhoto, MAX_PHOTOS };

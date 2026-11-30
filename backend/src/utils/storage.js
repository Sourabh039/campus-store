// Where photos are kept. Every upload and delete goes through these functions.
//
//   CLOUDINARY_URL set in .env  -> photos go to Cloudinary (a cloud image service).
//                                  The database stores the full https://res.cloudinary.com/... link.
//   not set (laptop development) -> photos stay in backend/uploads/ like before.
//                                  The database stores "/uploads/products/abc.jpg".
//
// Why the cloud: online hosts wipe their disk on every restart / deploy, so photos saved
// in uploads/ would disappear. Cloudinary keeps them, and serves them fast from a CDN.
//
// multer (middleware/upload.js) first saves each photo in uploads/ with a random name.
// In cloud mode we upload that file to Cloudinary and then delete the local copy.
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');
const KINDS = ['products', 'profiles']; // the two photo folders
const CLOUD_FOLDER = 'campus-store';

function cloudEnabled() {
  return Boolean(process.env.CLOUDINARY_URL);
}

function removeLocalFile(filePath) {
  fs.unlink(filePath, () => {}); // ignore "already gone"
}

// Upload settings for Cloudinary (also used by scripts/migratePhotosToCloudinary.js).
function cloudUploadOptions(kind, fileName) {
  return {
    folder: `${CLOUD_FOLDER}/${kind}`,
    public_id: path.parse(fileName).name, // the same random name multer chose
    resource_type: 'image',
    overwrite: false,
    // Shrink big phone photos once, on upload: at most 1600 px, automatic quality.
    transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
  };
}

// Store ONE photo that multer saved. kind = 'products' | 'profiles'. Returns the URL to save in MySQL.
async function storeImage(file, kind) {
  if (!cloudEnabled()) return `/uploads/${kind}/${file.filename}`;
  try {
    cloudinary.config({ secure: true }); // reads CLOUDINARY_URL from the environment
    const result = await cloudinary.uploader.upload(file.path, cloudUploadOptions(kind, file.filename));
    return result.secure_url;
  } catch (err) {
    // Details (wrong key, no internet...) go to the terminal; the app gets a plain sentence.
    console.error('Cloudinary upload failed:', err.message || err.error?.message || err);
    const friendly = new Error('Could not save the photo right now. Please try again in a minute.');
    friendly.status = 503;
    throw friendly;
  } finally {
    removeLocalFile(file.path); // the copy on our disk is no longer needed
  }
}

// Store several photos. If one fails, the ones already uploaded are deleted again
// (so a half-finished listing never leaves orphan photos), then the error is passed on.
async function storeImages(files, kind) {
  const urls = [];
  try {
    for (const file of files) urls.push(await storeImage(file, kind));
    return urls;
  } catch (err) {
    deleteImages(urls);
    discardUploads(files);
    throw err;
  }
}

// Throw away photos multer saved for a request that was rejected (bad form, not allowed...).
function discardUploads(files = []) {
  for (const file of files) if (file && file.path) removeLocalFile(file.path);
}

// The Cloudinary id of a photo link:
// https://res.cloudinary.com/demo/image/upload/v1712345/campus-store/products/abc123.jpg
//   -> "campus-store/products/abc123"
function cloudinaryPublicId(url) {
  const match = /\/image\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?(campus-store\/[^.]+)\.[a-z0-9]+$/i.exec(url);
  return match ? match[1] : null;
}

// Delete stored photos by the URLs saved in MySQL. Never throws (a leftover photo is
// harmless; a failed delete must not break deleting a listing).
function deleteImages(urls = []) {
  for (const url of urls) {
    if (!url) continue;
    if (url.startsWith('/uploads/')) {
      // Local photo. Only our two folders, and path.basename stops "../" tricks.
      const kind = url.split('/')[2];
      if (KINDS.includes(kind)) removeLocalFile(path.join(UPLOADS_DIR, kind, path.basename(url)));
    } else if (cloudEnabled() && url.includes('res.cloudinary.com')) {
      const publicId = cloudinaryPublicId(url);
      if (publicId) {
        cloudinary.config({ secure: true });
        cloudinary.uploader.destroy(publicId).catch((err) => console.error(`Could not delete photo ${publicId}: ${err.message}`));
      }
    }
  }
}

module.exports = {
  storeImage,
  storeImages,
  deleteImages,
  discardUploads,
  cloudEnabled,
  cloudinaryPublicId,
  cloudUploadOptions,
  UPLOADS_DIR,
};

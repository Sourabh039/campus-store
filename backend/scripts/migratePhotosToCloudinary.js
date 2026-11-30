// ONE-TIME: move photos saved in backend/uploads/ to Cloudinary, and update their links in MySQL.
//
//   npm run photos:migrate -- --dry-run   only LIST what would be moved (changes nothing)
//   npm run photos:migrate                move them
//
// Safe to run again: photos that already have an https:// Cloudinary link are skipped.
// The files in backend/uploads/ are NOT deleted - they stay as a backup. When the app shows
// every photo correctly, you may delete them by hand.
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const pool = require('../src/config/db');
const { cloudEnabled, cloudUploadOptions, UPLOADS_DIR } = require('../src/utils/storage');

const DRY_RUN = process.argv.includes('--dry-run');

// "/uploads/products/abc.jpg" -> { kind: 'products', file: '...\uploads\products\abc.jpg' } (or null if odd)
function localFileOf(url) {
  const kind = url.split('/')[2];
  if (!['products', 'profiles'].includes(kind)) return null;
  const name = path.basename(url); // path.basename blocks "../" tricks
  return { kind, name, file: path.join(UPLOADS_DIR, kind, name) };
}

async function moveOne(url, label) {
  const local = localFileOf(url);
  if (!local) return { status: 'skipped', note: `${label}: not an uploads path (${url})` };
  if (!fs.existsSync(local.file)) return { status: 'missing', note: `${label}: file not found on disk (${url})` };
  if (DRY_RUN) return { status: 'would-move', note: `${label}: ${url}` };
  const result = await cloudinary.uploader.upload(local.file, cloudUploadOptions(local.kind, local.name));
  return { status: 'moved', newUrl: result.secure_url, note: `${label}: ${url} -> ${result.secure_url}` };
}

async function main() {
  if (!cloudEnabled()) {
    console.log('CLOUDINARY_URL is not set in backend/.env - nothing to do.');
    return;
  }
  cloudinary.config({ secure: true });
  console.log(DRY_RUN ? 'DRY RUN - nothing will be changed.\n' : 'Moving photos to Cloudinary...\n');
  const counts = { moved: 0, 'would-move': 0, missing: 0, skipped: 0, failed: 0 };

  // 1. Listing photos
  const [images] = await pool.query("SELECT image_id, product_id, image_url FROM product_images WHERE image_url LIKE '/uploads/%' ORDER BY image_id");
  for (const img of images) {
    const label = `listing #${img.product_id} photo #${img.image_id}`;
    try {
      const r = await moveOne(img.image_url, label);
      if (r.status === 'moved') await pool.query('UPDATE product_images SET image_url = ? WHERE image_id = ?', [r.newUrl, img.image_id]);
      counts[r.status] += 1;
      console.log(`[${r.status}] ${r.note}`);
    } catch (err) {
      counts.failed += 1;
      console.log(`[failed] ${label}: ${err.message || (err.error && err.error.message)}`);
    }
  }

  // 2. Profile photos
  const [users] = await pool.query("SELECT user_id, profile_image FROM users WHERE profile_image LIKE '/uploads/%' ORDER BY user_id");
  for (const u of users) {
    const label = `profile photo of user #${u.user_id}`;
    try {
      const r = await moveOne(u.profile_image, label);
      if (r.status === 'moved') await pool.query('UPDATE users SET profile_image = ? WHERE user_id = ?', [r.newUrl, u.user_id]);
      counts[r.status] += 1;
      console.log(`[${r.status}] ${r.note}`);
    } catch (err) {
      counts.failed += 1;
      console.log(`[failed] ${label}: ${err.message || (err.error && err.error.message)}`);
    }
  }

  console.log('\nSummary:', JSON.stringify(counts));
  if (counts.missing) console.log('"missing" = the database points to a file that is no longer in backend/uploads/ (those photos were already lost).');
  if (!DRY_RUN && counts.moved) console.log('The old files are still in backend/uploads/ as a backup.');
}

main()
  .catch((err) => console.error('Migration stopped:', err.message))
  .finally(() => pool.end());

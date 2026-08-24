const cloudinary = require('cloudinary').v2;

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
} else {
  console.warn(
    'Cloudinary credentials not found. Image uploads will fall back to demo placeholder mode. ' +
      'Add CLOUDINARY_* vars to server/.env to enable real uploads.'
  );
}

/**
 * Uploads a base64/data-uri image buffer to Cloudinary.
 * Falls back to returning a stable placeholder URL if Cloudinary isn't configured,
 * so the app keeps working end-to-end in a credential-free demo environment.
 */
const uploadImage = async (fileDataUri, folder = 'shopsphere') => {
  if (!isCloudinaryConfigured()) {
    return {
      url: `https://picsum.photos/seed/${Date.now()}-${Math.floor(Math.random() * 10000)}/800/800`,
      public_id: `demo_${Date.now()}`,
      demo: true,
    };
  }

  const result = await cloudinary.uploader.upload(fileDataUri, {
    folder,
    resource_type: 'image',
  });

  return { url: result.secure_url, public_id: result.public_id, demo: false };
};

const deleteImage = async (publicId) => {
  if (!isCloudinaryConfigured() || !publicId || publicId.startsWith('demo_')) return;
  await cloudinary.uploader.destroy(publicId);
};

module.exports = { cloudinary, isCloudinaryConfigured, uploadImage, deleteImage };

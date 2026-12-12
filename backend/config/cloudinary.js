const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const isConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

const assertConfigured = () => {
  if (!isConfigured()) {
    throw new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.');
  }
};

const uploadBuffer = (buffer, options = {}) => {
  assertConfigured();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'studyhub/resources', resource_type: 'auto', ...options },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error('Cloudinary returned no upload result'));
        resolve(result);
      }
    );
    stream.end(buffer);
  });
};

const deleteFile = async (publicId, resourceType = 'image') => {
  if (!publicId) return;
  assertConfigured();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });
  if (!['ok', 'not found'].includes(result.result)) {
    throw new Error(`Cloudinary deletion failed: ${result.result}`);
  }
};

const getDownloadUrl = (publicId, resourceType = 'raw') => {
  assertConfigured();
  return cloudinary.url(publicId, {
    resource_type: resourceType,
    secure: true,
    flags: 'attachment',
  });
};

module.exports = { uploadBuffer, deleteFile, getDownloadUrl };

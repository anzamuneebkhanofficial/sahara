import streamifier from 'streamifier';
import cloudinary from '../config/cloudinary.js';

/**
 * Upload buffer to Cloudinary
 * @param {Buffer} fileBuffer 
 * @param {string} folder 
 * @param {'image'|'video'|'raw'|'auto'} resourceType 
 */
export function uploadBufferToCloudinary(fileBuffer, folder = 'Charity/General', resourceType = 'auto') {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary] Upload error:', error);
          return reject(error);
        }
        if (!result) {
          return reject(new Error('Cloudinary returned empty result'));
        }
        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
          format: result.format || 'unknown',
          resource_type: result.resource_type,
          bytes: result.bytes,
        });
      }
    );

    streamifier.createReadStream(fileBuffer).pipe(uploadStream);
  });
}

/**
 * Delete asset from Cloudinary by publicId
 * @param {string} publicId 
 * @param {'image'|'video'|'raw'} resourceType 
 */
export async function deleteFromCloudinary(publicId, resourceType = 'image') {
  try {
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    return result;
  } catch (error) {
    console.error('[Cloudinary] Destroy error:', error);
    throw error;
  }
}

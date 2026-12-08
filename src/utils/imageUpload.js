import { supabase } from '../lib/supabaseClient';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (matches Supabase bucket limit)

export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'Only JPEG, PNG, or WebP images are allowed.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Image must be smaller than 5 MB.';
  }
  return null;
}

/**
 * Compresses large images on an HTMLCanvasElement before uploading
 * to keep storage usage and mobile uploads fast.
 */
async function compressImageIfNeeded(file, maxDimension = 1400, quality = 0.82) {
  if (file.size <= 400 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const scale = maxDimension / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Uploads an image into `issue-photos/{userId}/{subfolder}/{timestamp}-{rand}.{ext}`
 * and returns its public URL.
 */
export async function uploadIssuePhoto(file, userId, subfolder = 'reports') {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }
  if (!userId) {
    throw new Error('You must be signed in to upload a photo.');
  }

  const preparedFile = await compressImageIfNeeded(file);
  const ext = preparedFile.type === 'image/png' ? 'png' : preparedFile.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${userId}/${subfolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('issue-photos')
    .upload(filePath, preparedFile, {
      cacheControl: '3600',
      upsert: false,
      contentType: preparedFile.type,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage.from('issue-photos').getPublicUrl(filePath);
  return data.publicUrl;
}


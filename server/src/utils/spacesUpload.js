import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { ENV } from '../config/env.js';

export function isSpacesConfigured() {
  return Boolean(
    ENV.SPACES_ENDPOINT &&
      ENV.SPACES_KEY &&
      ENV.SPACES_SECRET &&
      ENV.SPACES_BUCKET &&
      ENV.SPACES_PUBLIC_BASE_URL,
  );
}

/**
 * @param {Buffer} buffer
 * @param {string} key object key inside the bucket
 * @param {string} contentType
 * @returns {Promise<string>} public URL
 */
export async function uploadBufferToSpaces(buffer, key, contentType) {
  if (!isSpacesConfigured()) {
    throw new Error('Object storage is not configured');
  }

  const client = new S3Client({
    endpoint: ENV.SPACES_ENDPOINT,
    region: ENV.SPACES_REGION,
    credentials: {
      accessKeyId: ENV.SPACES_KEY,
      secretAccessKey: ENV.SPACES_SECRET,
    },
  });

  await client.send(
    new PutObjectCommand({
      Bucket: ENV.SPACES_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType || 'application/octet-stream',
      // Required for training PDFs/images to load in the app via public URL.
      // If PutObject fails with AccessDenied, either grant this key s3:PutObject on the bucket
      // or in DO: Space → Settings → ensure ACLs / public access rules allow public-read objects.
      ACL: 'public-read',
    }),
  );

  const base = ENV.SPACES_PUBLIC_BASE_URL.replace(/\/$/, '');
  const pathKey = key.startsWith('/') ? key : `/${key}`;
  return `${base}${pathKey}`;
}

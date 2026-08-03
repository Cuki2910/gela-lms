import { createHash, createHmac } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const storageDir = process.env.FILE_STORAGE_DIR ?? join(process.cwd(), '.gela-storage');

const s3Config = process.env.S3_ENDPOINT && process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
  ? { endpoint: process.env.S3_ENDPOINT, bucket: process.env.S3_BUCKET, accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY, region: process.env.S3_REGION ?? 'auto' }
  : null;

function sha256(value: Buffer | string) { return createHash('sha256').update(value).digest('hex'); }
function hmac(key: Buffer | string, value: string) { return createHmac('sha256', key).update(value).digest(); }

async function s3Request(method: 'DELETE' | 'GET' | 'PUT', key: string, body?: Buffer) {
  if (!s3Config) throw new Error('S3 storage is not configured');
  const endpoint = new URL(s3Config.endpoint);
  const url = new URL(`${endpoint.pathname.replace(/\/$/, '')}/${s3Config.bucket}/${encodeURIComponent(key)}`, endpoint.origin);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = amzDate.slice(0, 8);
  const payloadHash = sha256(body ?? Buffer.alloc(0));
  const canonicalHeaders = `host:${url.host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
  const scope = `${date}/${s3Config.region}/s3/aws4_request`;
  const canonicalRequest = `${method}\n${url.pathname}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha256(canonicalRequest)}`;
  const signingKey = hmac(hmac(hmac(hmac(`AWS4${s3Config.secretAccessKey}`, date), s3Config.region), 's3'), 'aws4_request');
  const signature = hmac(signingKey, stringToSign).toString('hex');
  const response = await fetch(url, { method, body: body ? new Uint8Array(body) : undefined, headers: {
    Authorization: `AWS4-HMAC-SHA256 Credential=${s3Config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  } });
  if (!response.ok) throw new Error(`S3 ${method} failed (${response.status})`);
  return response;
}

export async function savePrivateFile(storageKey: string, file: File) {
  if (s3Config) {
    await s3Request('PUT', storageKey, Buffer.from(await file.arrayBuffer()));
    return;
  }
  await mkdir(storageDir, { recursive: true });
  await writeFile(join(storageDir, storageKey), Buffer.from(await file.arrayBuffer()), { flag: 'wx' });
}

export function privateFilePath(storageKey: string) {
  return join(storageDir, storageKey);
}

export async function readPrivateFile(storageKey: string) {
  if (s3Config) return Buffer.from(await (await s3Request('GET', storageKey)).arrayBuffer());
  return readFile(privateFilePath(storageKey));
}

export async function deletePrivateFile(storageKey: string) {
  if (s3Config) {
    await s3Request('DELETE', storageKey);
    return;
  }
  await unlink(privateFilePath(storageKey)).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
  });
}

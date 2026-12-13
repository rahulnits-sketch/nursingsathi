// Stores uploaded PDFs locally (dev/single-server) or on S3 / Cloudflare R2 (production).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('./config');

const MAX_PDF_BYTES = 25 * 1024 * 1024;
const LOCAL_PREFIX = '/api/uploads/';

function isS3Enabled() {
  return Boolean(config.s3Endpoint && config.s3Bucket && config.s3AccessKeyId && config.s3SecretAccessKey && config.s3PublicUrl);
}

function localDir() {
  const dir = path.resolve(config.uploadDir);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function sanitizeName(name) {
  const base = path.basename(String(name || 'document.pdf')).replace(/\.pdf$/i, '');
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${clean || 'notes'}.pdf`;
}

function assertPdfBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 5) throw new Error('Empty or invalid PDF file.');
  if (buf.length > MAX_PDF_BYTES) throw new Error('PDF file must be 25 MB or smaller.');
  if (buf.subarray(0, 5).toString('ascii') !== '%PDF-') throw new Error('File must be a valid PDF.');
}

// AWS Signature V4 for S3-compatible storage (Cloudflare R2, AWS S3, Supabase Storage S3).
function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

async function s3Request(method, key, body = Buffer.alloc(0), contentType) {
  const endpoint = new URL(config.s3Endpoint);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);
  const objectPath = `/${encodeURIComponent(config.s3Bucket)}/${key.split('/').map(encodeURIComponent).join('/')}`;
  const fullPath = `${endpoint.pathname.replace(/\/$/, '')}${objectPath}`;

  const headers = {
    host: endpoint.host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  if (contentType) headers['content-type'] = contentType;

  const sortedKeys = Object.keys(headers).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headers[k]}\n`).join('');
  const signedHeaders = sortedKeys.join(';');
  const canonicalRequest = [method, fullPath, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');

  const scope = `${dateStamp}/${config.s3Region}/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
  const kDate = hmac(`AWS4${config.s3SecretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, config.s3Region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  headers.Authorization = `AWS4-HMAC-SHA256 Credential=${config.s3AccessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(`${endpoint.origin}${fullPath}`, {
    method,
    headers,
    body: method === 'PUT' ? body : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Storage error (${res.status}): ${text.slice(0, 120)}`);
  }
}

async function savePdf(buffer, originalName) {
  assertPdfBuffer(buffer);
  const cleanName = sanitizeName(originalName);
  const key = `${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}-${cleanName}`;

  if (isS3Enabled()) {
    const objectKey = `pdfs/${key}`;
    await s3Request('PUT', objectKey, buffer, 'application/pdf');
    return {
      url: `${config.s3PublicUrl}/${objectKey}`,
      name: cleanName,
      size: buffer.length,
    };
  }

  fs.writeFileSync(path.join(localDir(), key), buffer);
  return {
    url: `${LOCAL_PREFIX}${key}`,
    name: cleanName,
    size: buffer.length,
  };
}

function resolveLocalFile(filename) {
  if (!/^[a-zA-Z0-9._-]+$/.test(String(filename || ''))) return null;
  const target = path.join(localDir(), filename);
  return fs.existsSync(target) ? target : null;
}

async function deleteManagedPdf(url) {
  if (!url || typeof url !== 'string') return;
  if (url.startsWith(LOCAL_PREFIX)) {
    const file = resolveLocalFile(url.slice(LOCAL_PREFIX.length));
    if (file) fs.unlink(file, () => {});
    return;
  }
  if (isS3Enabled() && url.startsWith(`${config.s3PublicUrl}/`)) {
    const key = url.slice(config.s3PublicUrl.length + 1);
    await s3Request('DELETE', key).catch(() => {});
  }
}

module.exports = {
  MAX_PDF_BYTES,
  LOCAL_PREFIX,
  isS3Enabled,
  savePdf,
  resolveLocalFile,
  deleteManagedPdf,
};

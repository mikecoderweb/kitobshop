import { BadRequestException } from '@nestjs/common';
import { closeSync, openSync, readSync, rmSync } from 'fs';

export type FileKind = 'image' | 'pdf' | 'audio' | 'html';

/** Fayl boshidagi baytlar (magic bytes) turga mos keladimi. Brauzer yuborgan MIME sarlavhasiga ishonib bo'lmaydi. */
export function matchesSignature(head: Buffer, kind: FileKind): boolean {
  const s = (off: number, str: string) => head.length >= off + str.length && head.subarray(off, off + str.length).toString('latin1') === str;
  switch (kind) {
    case 'image':
      return (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)                     // JPEG
        || (head.length >= 8 && head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) // PNG
        || (s(0, 'RIFF') && s(8, 'WEBP'));                                                    // WEBP
    case 'pdf':
      return s(0, '%PDF-') || head.subarray(0, 1024).toString('latin1').includes('%PDF-');  // ba'zi PDF'lar boshida axlat bo'ladi
    case 'audio':
      return s(0, 'ID3') || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0)               // MP3
        || s(4, 'ftyp')                                                                       // M4A/MP4
        || s(0, 'OggS');                                                                      // OGG
    case 'html': {
      const t = head.toString('utf8').replace(/^﻿/, '').trimStart().toLowerCase();
      return t.startsWith('<!doctype html') || t.startsWith('<html') || t.startsWith('<head') || t.startsWith('<body') || t.startsWith('<!--') || t.startsWith('<meta') || t.startsWith('<script');
    }
  }
}

export function readHead(path: string, n = 2048): Buffer {
  const fd = openSync(path, 'r');
  try {
    const buf = Buffer.alloc(n);
    const read = readSync(fd, buf, 0, n, 0);
    return buf.subarray(0, read);
  } finally { closeSync(fd); }
}

/** Yuklangan fayl haqiqatan shu turdami; bo'lmasa fayl o'chiriladi va 400 qaytariladi */
export function assertSignature(path: string, kind: FileKind, message = "Fayl mazmuni e'lon qilingan turga mos emas") {
  let ok = false;
  try { ok = matchesSignature(readHead(path), kind); } catch { ok = false; }
  if (!ok) {
    rmSync(path, { force: true });
    throw new BadRequestException(message);
  }
}

export const kindOfFormat = (format: string): FileKind | null => (
  format === 'ebook' ? 'pdf' : format === 'audiobook' ? 'audio' : format === 'interactive' ? 'html' : null
);

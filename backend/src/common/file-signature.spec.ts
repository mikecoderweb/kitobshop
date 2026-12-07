import { mkdtempSync, writeFileSync, existsSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { assertSignature, kindOfFormat, matchesSignature } from './file-signature';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([1, 0, 0, 0]), Buffer.from('WEBPVP8 ')]);

describe('file-signature', () => {
  it("rasm turlarini taniydi; HTML/matn rasm deb o'tmaydi", () => {
    [PNG, JPG, WEBP].forEach((b) => expect(matchesSignature(b, 'image')).toBe(true));
    expect(matchesSignature(Buffer.from('<script>alert(1)</script>'), 'image')).toBe(false);
    expect(matchesSignature(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'image')).toBe(false);
    expect(matchesSignature(Buffer.alloc(0), 'image')).toBe(false);
  });
  it("pdf, audio va html", () => {
    expect(matchesSignature(Buffer.from('%PDF-1.7\n'), 'pdf')).toBe(true);
    expect(matchesSignature(Buffer.from('junk\n%PDF-1.4'), 'pdf')).toBe(true);
    expect(matchesSignature(Buffer.from('MZ\x90\x00'), 'pdf')).toBe(false);
    expect(matchesSignature(Buffer.from('ID3\x04'), 'audio')).toBe(true);
    expect(matchesSignature(Buffer.from([0xff, 0xfb, 0x90]), 'audio')).toBe(true);
    expect(matchesSignature(Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from('ftypM4A ')]), 'audio')).toBe(true);
    expect(matchesSignature(Buffer.from('OggS\0'), 'audio')).toBe(true);
    expect(matchesSignature(Buffer.from('MZ\x90\x00'), 'audio')).toBe(false);
    expect(matchesSignature(Buffer.from('﻿  <!DOCTYPE html><html>'), 'html')).toBe(true);
    expect(matchesSignature(Buffer.from('#!/bin/sh\nrm -rf /'), 'html')).toBe(false);
  });
  it("assertSignature: mos kelmasa faylni o'chiradi va 400 beradi", () => {
    const dir = mkdtempSync(join(tmpdir(), 'sig-'));
    const bad = join(dir, 'a.png'); writeFileSync(bad, 'bu rasm emas');
    expect(() => assertSignature(bad, 'image')).toThrow(/mos emas/);
    expect(existsSync(bad)).toBe(false);
    const good = join(dir, 'b.png'); writeFileSync(good, PNG);
    expect(() => assertSignature(good, 'image')).not.toThrow();
    expect(existsSync(good)).toBe(true);
    expect(() => assertSignature(join(dir, 'yoq.png'), 'image')).toThrow(); // fayl yo'q
    rmSync(dir, { recursive: true, force: true });
  });
  it("kindOfFormat", () => {
    expect(kindOfFormat('ebook')).toBe('pdf');
    expect(kindOfFormat('audiobook')).toBe('audio');
    expect(kindOfFormat('interactive')).toBe('html');
    expect(kindOfFormat('physical')).toBeNull();
  });
});

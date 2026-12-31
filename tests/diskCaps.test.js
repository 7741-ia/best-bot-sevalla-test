'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { enforceDirCap, dirSizeBytes } = require('../lib/diskCaps');

function makeDir() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'diskcaps-'));
}

function writeFile(dir, name, bytes, ageMs) {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.alloc(bytes, 1));
    const when = new Date(Date.now() - ageMs);
    fs.utimesSync(file, when, when);
    return file;
}

test('enforceDirCap supprime les plus anciens jusqu\'au plafond', () => {
    const dir = makeDir();
    writeFile(dir, 'vieux.bin', 600, 60_000);
    writeFile(dir, 'milieu.bin', 600, 30_000);
    writeFile(dir, 'recent.bin', 600, 1_000);
    const result = enforceDirCap(dir, 1000);
    assert.equal(result.capped, true);
    assert.ok(result.bytesAfter <= 1000);
    assert.equal(fs.existsSync(path.join(dir, 'vieux.bin')), false);
    assert.equal(fs.existsSync(path.join(dir, 'recent.bin')), true);
    fs.rmSync(dir, { recursive: true, force: true });
});

test('enforceDirCap épargne les fichiers trop récents', () => {
    const dir = makeDir();
    writeFile(dir, 'vieux.bin', 800, 60_000);
    writeFile(dir, 'en-cours.bin', 800, 500);
    const result = enforceDirCap(dir, 1000, { minAgeMs: 10_000 });
    assert.equal(fs.existsSync(path.join(dir, 'vieux.bin')), false);
    assert.equal(fs.existsSync(path.join(dir, 'en-cours.bin')), true);
    assert.equal(result.deletedFiles, 1);
    fs.rmSync(dir, { recursive: true, force: true });
});

test('enforceDirCap ne touche à rien sous le plafond et gère les sous-dossiers', () => {
    const dir = makeDir();
    writeFile(dir, 'sous/petit.bin', 100, 60_000);
    assert.equal(dirSizeBytes(dir), 100);
    const result = enforceDirCap(dir, 1000);
    assert.equal(result.capped, false);
    assert.equal(result.deletedFiles, 0);
    assert.equal(enforceDirCap(path.join(dir, 'absent'), 1000).bytesAfter, 0);
    fs.rmSync(dir, { recursive: true, force: true });
});

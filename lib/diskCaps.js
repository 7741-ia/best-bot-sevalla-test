'use strict';

const fs = require('fs');
const path = require('path');

const MB = 1024 * 1024;

function envMb(name, fallbackMb, { min = 1, max = 10240 } = {}) {
    const parsed = Number(process.env[name]);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallbackMb * MB;
    return Math.max(min, Math.min(max, parsed)) * MB;
}

function listFilesRecursive(dir) {
    const files = [];
    let entries;
    try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
        return files;
    }
    for (const entry of entries) {
        const target = path.join(dir, entry.name);
        if (entry.isSymbolicLink()) continue;
        if (entry.isDirectory()) {
            files.push(...listFilesRecursive(target));
        } else if (entry.isFile()) {
            try {
                const stat = fs.statSync(target);
                files.push({ path: target, size: stat.size, mtimeMs: stat.mtimeMs });
            } catch { /* fichier disparu entre-temps */ }
        }
    }
    return files;
}

function dirSizeBytes(dir) {
    return listFilesRecursive(dir).reduce((total, file) => total + file.size, 0);
}

/**
 * Ramène un dossier sous un plafond en supprimant les fichiers les plus
 * anciens d'abord. Les fichiers plus récents que minAgeMs sont épargnés
 * (protège les conversions en cours), sauf si le dossier dépasse encore
 * le plafond après avoir tout supprimé d'autre.
 */
function enforceDirCap(dir, maxBytes, options = {}) {
    const minAgeMs = Number(options.minAgeMs) || 0;
    const now = Number(options.now) || Date.now();
    const files = listFilesRecursive(dir).sort((a, b) => a.mtimeMs - b.mtimeMs);
    let bytes = files.reduce((total, file) => total + file.size, 0);
    const bytesBefore = bytes;
    let deletedFiles = 0;

    const tryDelete = (file) => {
        try {
            fs.unlinkSync(file.path);
            bytes -= file.size;
            deletedFiles += 1;
            return true;
        } catch {
            return false;
        }
    };

    for (const file of files) {
        if (bytes <= maxBytes) break;
        if (minAgeMs && now - file.mtimeMs < minAgeMs) continue;
        tryDelete(file);
    }

    return { bytesBefore, bytesAfter: bytes, deletedFiles, capped: bytesBefore > maxBytes };
}

module.exports = { MB, envMb, listFilesRecursive, dirSizeBytes, enforceDirCap };

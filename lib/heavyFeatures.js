'use strict';

// Profil petit hébergeur : DISABLE_HEAVY_FFMPEG=true désactive les commandes
// qui lancent de grosses conversions ffmpeg (stickers animés, attp, igs…)
// pour économiser RAM/CPU sur les offres gratuites limitées.
function heavyFfmpegDisabled() {
    return String(process.env.DISABLE_HEAVY_FFMPEG || '').trim().toLowerCase() === 'true';
}

const HEAVY_FFMPEG_MESSAGE = '⚠️ Cette fonction média est désactivée sur cet hébergement (profil petit serveur). Réessaie plus tard ou contacte le propriétaire.';

module.exports = { heavyFfmpegDisabled, HEAVY_FFMPEG_MESSAGE };

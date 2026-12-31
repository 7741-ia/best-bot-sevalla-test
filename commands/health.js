const fs = require('fs');
const path = require('path');
const settings = require('../settings');
const isOwnerOrSudo = require('../lib/isOwner');
const { dirSizeBytes } = require('../lib/diskCaps');

function formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const parts = [];
    if (days) parts.push(`${days}j`);
    if (hours) parts.push(`${hours}h`);
    if (minutes) parts.push(`${minutes}m`);
    parts.push(`${secs}s`);
    return parts.join(' ');
}

function formatMb(bytes) {
    if (!Number.isFinite(bytes)) return 'inconnu';
    return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}

function countSessions() {
    const root = process.env.MULTISESSION_DATA_DIR;
    if (root) {
        try {
            const sessionsDir = path.join(path.resolve(root), 'sessions');
            const count = fs.readdirSync(sessionsDir, { withFileTypes: true })
                .filter((entry) => entry.isDirectory()).length;
            return { count, source: 'dossiers de sessions' };
        } catch { /* repli ci-dessous */ }
    }
    return { count: 1, source: 'session courante' };
}

function buildHealthReport() {
    const memory = process.memoryUsage();
    const dataDir = process.env.BESTBOT_STATUS_DATA_DIR
        ? path.resolve(process.env.BESTBOT_STATUS_DATA_DIR)
        : path.join(__dirname, '..', 'data');
    const sessions = countSessions();
    const maxSessions = Number(process.env.MAX_SESSIONS) || null;
    return [
        `┏━━〔 🩺 ${settings.botName || 'BestBot'} — santé 〕━━┓`,
        `┃ ⏱ Uptime      : ${formatUptime(process.uptime())}`,
        `┃ 🧠 RAM (RSS)   : ${formatMb(memory.rss)}`,
        `┃ 🧠 Heap utilisé: ${formatMb(memory.heapUsed)} / ${formatMb(memory.heapTotal)}`,
        `┃ 💾 Données     : ${formatMb(dirSizeBytes(dataDir))}`,
        `┃ 👥 Sessions    : ${sessions.count}${maxSessions ? ` / ${maxSessions} max` : ''} (${sessions.source})`,
        `┃ 🔖 Version     : v${settings.version || '?'}`,
        '┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛'
    ].join('\n');
}

async function healthCommand(sock, chatId, message) {
    const senderId = require('../lib/jidUtils').getSender(message);
    if (!message.key.fromMe && !(await isOwnerOrSudo(senderId, sock, chatId))) {
        await sock.sendMessage(chatId, { text: '❌ Cette commande est réservée au propriétaire.' }, { quoted: message });
        return;
    }
    try {
        await sock.sendMessage(chatId, { text: buildHealthReport() }, { quoted: message });
    } catch (error) {
        console.error('Error in health command:', error);
        await sock.sendMessage(chatId, { text: '❌ Impossible de récupérer l’état de santé du bot.' }, { quoted: message });
    }
}

module.exports = healthCommand;
module.exports.buildHealthReport = buildHealthReport;
module.exports.formatUptime = formatUptime;

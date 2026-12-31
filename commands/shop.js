const settings = require('../settings');

const DEFAULT_SHOP_URL = 'https://vitrine-test-delta.vercel.app';

function shopUrl() {
    const configured = String(process.env.SHOP_URL || '').trim();
    return configured || DEFAULT_SHOP_URL;
}

function buildShopMessage() {
    const shopName = process.env.SHOP_NAME || settings.botName || 'Best King';
    return [
        `🛍️ *Bienvenue chez ${shopName} !*`,
        '',
        'Découvre nos produits dans la vitrine en ligne,',
        'ajoute-les au panier et commande directement via WhatsApp :',
        '',
        `👉 ${shopUrl()}`,
        '',
        'Merci de ta visite ! 🙏'
    ].join('\n');
}

async function shopCommand(sock, chatId, message) {
    try {
        await sock.sendMessage(chatId, { text: buildShopMessage() }, { quoted: message });
    } catch (error) {
        console.error('Error in shop command:', error);
        await sock.sendMessage(chatId, { text: `🛍️ Notre vitrine : ${shopUrl()}` }, { quoted: message });
    }
}

module.exports = shopCommand;
module.exports.buildShopMessage = buildShopMessage;
module.exports.shopUrl = shopUrl;

const express = require('express');
const router = express.Router();
const OpenAI = require('openai');
const db = require('../config/db');
require('dotenv').config();

const rawKey = (process.env.OPENAI_API_KEY || '').trim();
const hasValidOpenAIKey =
    rawKey.startsWith('sk-') &&
    rawKey.length > 20 &&
    !rawKey.includes('dien-api-key');

const openai = hasValidOpenAIKey ? new OpenAI({ apiKey: rawKey }) : null;

// Danh sách từ dừng cần bỏ qua khi trích xuất từ khóa tìm sản phẩm
const STOP_WORDS = new Set([
    'hi', 'hello', 'hey', 'want', 'buy', 'need', 'for', 'the', 'and', 'with',
    'show', 'me', 'can', 'you', 'please', 'recommend', 'suggest', 'best',
    'what', 'which', 'have', 'any', 'some', 'looking', 'find', 'price',
    'cost', 'how', 'much', 'about', 'tell', 'are', 'there', 'your', 'store',
    'shop', 'item', 'items', 'product', 'products', 'fishing', 'gear', 'equipment',
    'chao', 'toi', 'minh', 'muon', 'mua', 'tim', 'xem', 'cho', 'hoi', 'co',
    'khong', 'nao', 'gia', 'bao', 'nhieu', 'tu', 'van', 'giup', 'san', 'pham',
    'hang', 'trong', 'cua', 'ban', 'loai', 'tot', 'nhat'
]);

// Ánh xạ từ tiếng Việt phổ biến sang tiếng Anh khớp với tên sản phẩm trong DB
const VI_TO_EN_MAP = {
    'can': ['rod', 'spinning'],
    'may': ['reel', 'spinning'],
    'day': ['line', 'braided', 'spectra'],
    'cuoc': ['line', 'braided'],
    'moi': ['lure', 'crankbait', 'bait'],
    'cau': ['fishing']
};

function normalizeText(str) {
    return (str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd');
}

function formatProductLine(p) {
    const price = `$${Number(p.price || 0).toFixed(2)}`;
    const stock = Number(p.stock_quantity || 0) > 0
        ? `${p.stock_quantity} in stock`
        : 'Out of stock';
    return `- ${p.product_name} (${price}, ${stock})`;
}

async function getActiveProducts() {
    const [rows] = await db.query(
        `SELECT product_name, price, stock_quantity, description
         FROM products
         WHERE status = 'active' OR status IS NULL
         ORDER BY stock_quantity DESC, price ASC
         LIMIT 50`
    );
    return rows;
}

function findMatchingProducts(message, products) {
    const clean = normalizeText(message).replace(/[^a-z0-9\s]/g, ' ');
    const rawTokens = clean.split(/\s+/).filter(w => w.length >= 2 && !STOP_WORDS.has(w));

    // Mở rộng từ khóa tiếng Việt sang tiếng Anh
    const searchTokens = new Set();
    for (const token of rawTokens) {
        searchTokens.add(token);
        if (VI_TO_EN_MAP[token]) {
            VI_TO_EN_MAP[token].forEach(mapped => searchTokens.add(mapped));
        }
    }

    if (searchTokens.size === 0) return [];

    const scored = products.map(p => {
        const nameNorm = normalizeText(p.product_name);
        const descNorm = normalizeText(p.description);
        let score = 0;

        for (const kw of searchTokens) {
            if (nameNorm.includes(kw)) score += 3;
            else if (descNorm.includes(kw)) score += 1;
        }
        return { product: p, score };
    });

    return scored
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map(item => item.product);
}

async function getSmartAnglingFallback(message, products) {
    const text = normalizeText(message);

    if (!products || products.length === 0) {
        return 'Currently there are no active products available in the store catalog. Please check back later.';
    }

    // 1. Ưu tiên tìm sản phẩm khớp từ khóa trực tiếp trong bảng products
    const matched = findMatchingProducts(message, products);
    if (matched.length > 0) {
        const list = matched.map(formatProductLine).join('\n');
        let tip = '';
        if (text.includes('rod') || text.includes('can')) {
            tip = ' Tip: A 2.1m–2.4m spinning rod suits freshwater angling well, while heavier rods fit coastal waters.';
        } else if (text.includes('reel') || text.includes('may')) {
            tip = ' Tip: Size 2500–3000 reels are versatile for freshwater; 4000–5000 sealed reels handle saltwater species.';
        } else if (text.includes('line') || text.includes('day') || text.includes('cuoc')) {
            tip = ' Tip: Braided PE line offers high sensitivity and strength with minimal stretch.';
        } else if (text.includes('lure') || text.includes('bait') || text.includes('moi')) {
            tip = ' Tip: Deep-diving crankbaits work well in lakes and rivers with variable depth.';
        }

        return `Here are matching products currently available in our catalog:\n${list}\n\nYou can select any item on the Catalog page to view full specifications or add it to your cart.${tip}`;
    }

    // 2. Nếu người dùng hỏi danh sách sản phẩm / shop có bán gì
    const isCatalogAsk = /(what|list|all|catalog|product|available|sell|co gi|nhung gi|san pham|ban gi)/.test(text);
    if (isCatalogAsk) {
        const featured = products.slice(0, 6).map(formatProductLine).join('\n');
        return `We currently have ${products.length} active fishing gear items in our store, including:\n${featured}\n\nAsk me about a specific brand or type (rod, reel, line, lure) for closer matches.`;
    }

    // 3. Mặc định: Chào mừng kèm gợi ý một vài sản phẩm thật đang có sẵn
    const sample = products.slice(0, 4).map(formatProductLine).join('\n');
    return `Welcome to the Angling Equipment Advisor! Here are some items currently available in our store:\n${sample}\n\nTell me which brand (e.g., Shimano, Daiwa, Penn, PowerPro, Rapala) or gear type (rod, reel, line, lure) you are looking for.`;
}

router.post('/message', async (req, res) => {
    try {
        const { session_id, user_id, message } = req.body;
        if (!message || !message.trim()) {
            return res.status(400).json({ error: 'Message is required.' });
        }

        const cleanMessage = message.trim();
        let activeSessionId = session_id || Date.now();

        // Lưu phiên và tin nhắn khách hàng
        try {
            if (!session_id) {
                const [sessionRes] = await db.query(
                    'INSERT INTO chatbot_sessions (user_id, session_title) VALUES (?, ?)',
                    [user_id || null, cleanMessage.substring(0, 50)]
                );
                activeSessionId = sessionRes.insertId;
            }
            await db.query(
                'INSERT INTO chatbot_messages (session_id, sender, message_content) VALUES (?, ?, ?)',
                [activeSessionId, 'user', cleanMessage]
            );
        } catch (dbLogErr) {
            console.warn('Chatbot DB log warning:', dbLogErr.message);
        }

        // Lấy danh sách sản phẩm thật từ bảng products
        let activeProducts = [];
        try {
            activeProducts = await getActiveProducts();
        } catch (prodErr) {
            console.warn('Chatbot products query warning:', prodErr.message);
        }

        let botReply = '';
        if (openai) {
            try {
                const catalogContext = activeProducts.length > 0
                    ? activeProducts.map(formatProductLine).join('\n')
                    : 'No active products currently in stock.';

                const completion = await openai.chat.completions.create({
                    model: 'gpt-4o-mini',
                    messages: [
                        {
                            role: 'system',
                            content: `You are a helpful angling and fishing gear advisor for our online fishing store.
Always recommend ONLY products that exist in our current store inventory below (include exact product name, price, and stock). If the customer asks for an item not in the list, politely inform them it is not currently in stock and suggest the closest available alternative from the list. Reply clearly and concisely in the same language the customer uses.

Current Store Inventory:
${catalogContext}`
                        },
                        { role: 'user', content: cleanMessage }
                    ],
                    max_tokens: 300
                });
                botReply = completion.choices[0].message.content;
            } catch (aiErr) {
                console.warn('OpenAI error, switching to smart fallback:', aiErr.message);
                botReply = await getSmartAnglingFallback(cleanMessage, activeProducts);
            }
        } else {
            botReply = await getSmartAnglingFallback(cleanMessage, activeProducts);
        }

        // Lưu tin nhắn phản hồi của bot
        try {
            await db.query(
                'INSERT INTO chatbot_messages (session_id, sender, message_content) VALUES (?, ?, ?)',
                [activeSessionId, 'bot', botReply]
            );
        } catch (dbLogErr) {
            console.warn('Chatbot bot reply log warning:', dbLogErr.message);
        }

        res.json({ session_id: activeSessionId, reply: botReply });
    } catch (error) {
        console.error('Chatbot Error:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
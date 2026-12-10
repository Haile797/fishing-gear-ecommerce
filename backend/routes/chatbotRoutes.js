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

async function getSmartAnglingFallback(message) {
    const text = message.toLowerCase();

    // Tìm kiếm trực tiếp sản phẩm khớp từ khóa trong bảng products
    const words = text.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length >= 2 && !['hello', 'want', 'buy', 'need', 'for', 'the', 'and', 'with'].includes(w));
    if (words.length > 0) {
        const keyword = `%${words[0]}%`;
        const [matched] = await db.query(
            `SELECT product_name, price, stock_quantity FROM products 
             WHERE status = 'active' AND (product_name LIKE ? OR description LIKE ?) LIMIT 3`,
            [keyword, keyword]
        );
        if (matched.length > 0) {
            const list = matched.map(p => `${p.product_name} ($${Number(p.price).toFixed(2)}, ${p.stock_quantity} in stock)`).join('; ');
            return `Available matching equipment in catalog: ${list}. Select the product card on the catalog page to view specifications or add it to the shopping cart.`;
        }
    }

    if (text.includes('rod')) {
        return 'For freshwater lake or river angling, a 2.1m to 2.4m Medium-Light Carbon Spinning Rod provides accurate casting and sensitivity. For coastal saltwater species, select a 2.7m Heavy-Duty rod with corrosion-resistant guides.';
    }
    if (text.includes('reel')) {
        return 'A 2500 to 3000 size spinning reel with a smooth drag system is ideal for freshwater angling. For larger saltwater predators, choose a sealed metal-body 4000 to 5000 size reel.';
    }
    if (text.includes('line')) {
        return 'Braided PE line (20lb) delivers near-zero stretch and high bite sensitivity, while fluorocarbon leader line provides low underwater visibility.';
    }
    if (text.includes('lure') || text.includes('bait')) {
        return 'Deep-diving crankbaits and soft plastic swimbaits perform effectively in freshwater lakes, while metallic jigs are recommended for coastal waters.';
    }

    return 'Welcome to the Angling Equipment Advisor! Ask about specific brands (such as Shimano, Daiwa, Penn, PowerPro, Rapala) or specify target fish species and water environment for tailored gear recommendations.';
}

router.post('/message', async (req, res) => {
    try {
        const { session_id, user_id, message } = req.body;
        if (!message) return res.status(400).json({ error: 'Message is required.' });

        let activeSessionId = session_id || Date.now();

        // Lưu lịch sử phiên và tin nhắn khách hàng (bọc try/catch riêng để không chặn phản hồi nếu khác tên cột)
        try {
            if (!session_id) {
                const [sessionRes] = await db.query(
                    'INSERT INTO chatbot_sessions (user_id, session_title) VALUES (?, ?)',
                    [user_id || null, message.substring(0, 50)]
                );
                activeSessionId = sessionRes.insertId;
            }
            await db.query(
                'INSERT INTO chatbot_messages (session_id, sender, message_content) VALUES (?, ?, ?)',
                [activeSessionId, 'user', message]
            );
        } catch (dbLogErr) {
            console.warn('Chatbot DB log warning:', dbLogErr.message);
        }

        let botReply = '';
        if (openai) {
            try {
                const completion = await openai.chat.completions.create({
                    model: 'gpt-4o-mini',
                    messages: [
                        {
                            role: 'system',
                            content: 'You are an expert angling and fishing gear advisor for an ecommerce platform. Help customers select compatible rods, reels, lines, and lures. Use formal academic English without abbreviations, hyphens, or personal pronouns.'
                        },
                        { role: 'user', content: message }
                    ],
                    max_tokens: 250
                });
                botReply = completion.choices[0].message.content;
            } catch {
                botReply = await getSmartAnglingFallback(message);
            }
        } else {
            botReply = await getSmartAnglingFallback(message);
        }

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
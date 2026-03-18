const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// মিডলওয়্যার (সবার জন্য উন্মুক্ত)
app.use(cors());
app.use(express.json());

// ফাইল থেকে ডাটা লোড করার ফাংশন
function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const raw = fs.readFileSync(DATA_FILE, 'utf8');
            return JSON.parse(raw) || [];
        }
    } catch (err) {
        console.error('ডাটা লোড করতে সমস্যা:', err);
    }
    return [];
}

// ফাইলে ডাটা সেভ করার ফাংশন
function saveData(data) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
        console.error('ডাটা সেভ করতে সমস্যা:', err);
    }
}

// সার্ভার চালু হলে আগের ডাটা মেমরিতে লোড করুন
let allData = loadData();

// হোম রুট (টেস্ট করার জন্য)
app.get('/', (req, res) => {
    res.json({
        message: 'Mega API সার্ভার চলছে (ফাইল স্টোরেজ)',
        endpoints: {
            post: 'POST /api/data (যেকোনো ইভেন্ট পাঠান)',
            get: 'GET /api/data (সব ডাটা দেখুন)',
            info: 'GET /api/info (সার্ভার তথ্য)'
        }
    });
});

// নতুন ডাটা জমা দেওয়ার এন্ডপয়েন্ট (সব ইভেন্ট এখানে আসবে)
app.post('/api/data', (req, res) => {
    const { eventType, uid, source, ...rest } = req.body;

    // বাধ্যতামূলক ফিল্ড চেক
    if (!eventType) {
        return res.status(400).json({ error: 'eventType প্রয়োজন' });
    }
    if (!uid) {
        return res.status(400).json({ error: 'uid (masterId) প্রয়োজন' });
    }

    const newEntry = {
        id: Date.now() + '-' + Math.random().toString(36).substring(2, 8),
        timestamp: new Date().toISOString(),
        eventType: eventType,
        uid: uid,
        source: source || 'direct',
        ...rest  // বাকি সব ডাটা (ট্র্যাকিং, পারমিশন, ফর্ম)
    };

    allData.push(newEntry);
    saveData(allData);  // ফাইলে সংরক্ষণ

    console.log(`[${eventType}] from uid ${uid}, মোট ডাটা: ${allData.length}`);

    res.json({ success: true, id: newEntry.id });
});

// সব ডাটা পাওয়ার এন্ডপয়েন্ট (ড্যাশবোর্ড এটা ব্যবহার করবে)
app.get('/api/data', (req, res) => {
    res.json(allData);
});

// সার্ভার তথ্য দেখার এন্ডপয়েন্ট
app.get('/api/info', (req, res) => {
    const networkInterfaces = require('os').networkInterfaces();
    // আপনার লোকাল আইপি বের করা (Wi-Fi বা Ethernet)
    let localIp = 'localhost';
    for (const name of Object.keys(networkInterfaces)) {
        for (const net of networkInterfaces[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                localIp = net.address;
                break;
            }
        }
    }
    res.json({
        localIp: localIp,
        port: PORT,
        dataCount: allData.length,
        storage: 'ফাইল (data.json)'
    });
});

// সার্ভার চালু
app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Mega API সার্ভার চলছে:`);
    console.log(`   লোকাল: http://localhost:${PORT}`);
    // আপনার লোকাল আইপি বের করে দেখানো
    const networkInterfaces = require('os').networkInterfaces();
    for (const name of Object.keys(networkInterfaces)) {
        for (const net of networkInterfaces[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                console.log(`   নেটওয়ার্ক: http://${net.address}:${PORT}`);
                break;
            }
        }
    }
});
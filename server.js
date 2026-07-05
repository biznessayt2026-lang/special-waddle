const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, PUT, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});
app.use(express.static(__dirname));

function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        }
    } catch (e) { /* ignore */ }
    return { products: [], orders: [] };
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Products
app.get('/api/products', (req, res) => {
    const data = loadData();
    res.json(data.products);
});

app.post('/api/products', (req, res) => {
    const product = req.body;
    if (!product || !product.name || !product.price) {
        return res.json({ success: false, error: 'Name and price required' });
    }
    const data = loadData();
    if (!product.id) product.id = Date.now();
    data.products.push(product);
    saveData(data);
    console.log(`📦 Mahsulot qo'shildi: ${product.name} ($${product.price})`);
    res.json({ success: true, product });
});

app.delete('/api/products/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const data = loadData();
    data.products = data.products.filter(p => p.id !== id);
    saveData(data);
    res.json({ success: true });
});

// Orders
app.post('/api/create-payment', (req, res) => {
    const { orderId, amount, profile, cartItems, returnUrl } = req.body;
    if (!orderId || !amount || !profile) {
        return res.json({ success: false, error: 'Missing required fields' });
    }
    const data = loadData();
    data.orders.push({
        orderId, amount, profile,
        items: cartItems || [],
        status: 'pending',
        createdAt: new Date().toISOString()
    });
    saveData(data);
    console.log(`\n📦 YANGI BUYURTMA #${orderId}`);
    console.log(`   👤 ${profile.firstName} ${profile.lastName}`);
    console.log(`   📞 ${profile.phone}`);
    console.log(`   📍 ${profile.location}`);
    console.log(`   💰 ${(amount / 12500).toFixed(2)} USD`);
    if (cartItems && cartItems.length) {
        console.log(`   📋 ${cartItems.map(i => i.name + ' x' + i.quantity).join(', ')}`);
    }
    console.log('');
    res.json({ success: true, paymentUrl: returnUrl || '/' });
});

app.get('/api/orders', (req, res) => {
    const data = loadData();
    res.json(data.orders);
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 UZUNITED server ishga tushdi!`);
    console.log(`   http://localhost:${PORT}`);
    console.log(`   http://localhost:${PORT}/api/orders`);
    console.log(`   http://localhost:${PORT}/api/products`);
});

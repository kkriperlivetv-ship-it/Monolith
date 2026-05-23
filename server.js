import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import nodemailer from 'nodemailer';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const GUILD_ID = process.env.GUILD_ID;
const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;

// Хранилище данных от бота
let botVoiceChannels = [];
let botTotalMembers = 0;
let botOnlineMembers = 0;

// Настройка multer для загрузки файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'public/uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage: storage });

// Настройка почты
const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASS;
const emailTo = process.env.EMAIL_TO || emailUser;

let transporter = null;
if (emailUser && emailPass) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: emailUser,
      pass: emailPass
    }
  });
  console.log('📧 Почта настроена');
} else {
  console.log('⚠️ Почта не настроена');
}

// Раздача статических файлов
app.use('/icons', express.static(path.join(__dirname, 'public/icons')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use(express.static(path.join(__dirname, 'public')));

app.use(cors());
app.use(express.json());

// ==================== API ГОЛОСОВЫХ КАНАЛОВ ОТ БОТА ====================

// Получение обновлений от бота
app.post('/api/voice-update', (req, res) => {
  botVoiceChannels = req.body.channels || [];
  botTotalMembers = req.body.totalMembers || 0;
  botOnlineMembers = req.body.onlineMembers || 0;
  console.log(`🎤 Обновлено: ${botVoiceChannels.length} каналов, Всего: ${botTotalMembers}, Онлайн: ${botOnlineMembers}`);
  res.sendStatus(200);
});

// Получение голосовых каналов (для фронтенда)
app.get('/api/voice-channels', (req, res) => {
  res.json(botVoiceChannels);
});

// Получение статистики сервера (для фронтенда)
app.get('/api/server-stats', (req, res) => {
  res.json({
    totalMembers: botTotalMembers,
    onlineCount: botOnlineMembers,
    serverName: 'Monolith'
  });
});

// ==================== API ЗАЯВОК ====================

const applicationsFile = path.join(__dirname, 'applications.json');
if (!fs.existsSync(applicationsFile)) {
  fs.writeFileSync(applicationsFile, JSON.stringify([], null, 2));
}

app.post('/api/application', async (req, res) => {
  try {
    const { discordNickname, discordId, experience, email, role } = req.body;
    
    let applications = [];
    if (fs.existsSync(applicationsFile)) {
      const data = fs.readFileSync(applicationsFile, 'utf8');
      applications = JSON.parse(data);
    }
    
    const newApplication = {
      id: Date.now(),
      discordNickname,
      discordId,
      experience,
      email,
      role,
      createdAt: new Date().toISOString()
    };
    
    applications.push(newApplication);
    fs.writeFileSync(applicationsFile, JSON.stringify(applications, null, 2));
    
    if (transporter) {
      const emailContent = `
📋 НОВАЯ ЗАЯВКА НА ВАКАНСИЮ

👤 Никнейм: ${discordNickname}
🆔 Discord ID: ${discordId}
📧 Email: ${email}
🎯 Роль: ${role}
💼 Опыт: ${experience}
📅 Дата: ${new Date().toLocaleString()}
      `;
      
      await transporter.sendMail({
        from: `"Monolith" <${emailUser}>`,
        to: emailTo,
        subject: `📋 Новая заявка от ${discordNickname}`,
        text: emailContent
      });
      console.log(`📧 Письмо отправлено на ${emailTo}`);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/applications', (req, res) => {
  try {
    if (fs.existsSync(applicationsFile)) {
      const data = fs.readFileSync(applicationsFile, 'utf8');
      res.json(JSON.parse(data));
    } else {
      res.json([]);
    }
  } catch (error) {
    res.json([]);
  }
});

// ==================== API ГАЛЕРЕИ ====================

const galleryFile = path.join(__dirname, 'gallery.json');
if (!fs.existsSync(galleryFile)) {
  fs.writeFileSync(galleryFile, JSON.stringify({
    funny: [],
    star: [],
    screenshots: []
  }, null, 2));
}

function getGallery() {
  try {
    const data = fs.readFileSync(galleryFile, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { funny: [], star: [], screenshots: [] };
  }
}

function saveGallery(data) {
  fs.writeFileSync(galleryFile, JSON.stringify(data, null, 2));
}

app.get('/api/gallery', (req, res) => {
  const data = getGallery();
  res.json(data);
});

app.post('/api/gallery/:category', upload.single('file'), (req, res) => {
  const { category } = req.params;
  const { title } = req.body;
  const file = req.file;
  
  if (!file) {
    return res.status(400).json({ error: 'Файл не загружен' });
  }
  
  const fileUrl = `/uploads/${file.filename}`;
  const gallery = getGallery();
  
  if (gallery[category]) {
    gallery[category].push({
      id: Date.now(),
      url: fileUrl,
      title: title || file.originalname,
      createdAt: new Date().toISOString()
    });
    saveGallery(gallery);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Категория не найдена' });
  }
});

app.delete('/api/gallery/:category/:id', (req, res) => {
  const { category, id } = req.params;
  const gallery = getGallery();
  
  if (gallery[category]) {
    const item = gallery[category].find(i => i.id === parseInt(id));
    if (item && item.url) {
      const filePath = path.join(__dirname, 'public', item.url);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    gallery[category] = gallery[category].filter(item => item.id !== parseInt(id));
    saveGallery(gallery);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Категория не найдена' });
  }
});

// ==================== API СОБЫТИЙ ====================

const eventsFile = path.join(__dirname, 'events.json');
if (!fs.existsSync(eventsFile)) {
  fs.writeFileSync(eventsFile, JSON.stringify({ events: [] }, null, 2));
}

function getEvents() {
  try {
    const data = fs.readFileSync(eventsFile, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { events: [] };
  }
}

function saveEvents(data) {
  fs.writeFileSync(eventsFile, JSON.stringify(data, null, 2));
}

app.get('/api/events', (req, res) => {
  const data = getEvents();
  res.json(data.events);
});

app.post('/api/events', (req, res) => {
  const data = getEvents();
  const newEvent = { id: Date.now(), ...req.body };
  data.events.push(newEvent);
  saveEvents(data);
  res.json(newEvent);
});

app.put('/api/events/:id', (req, res) => {
  const data = getEvents();
  const id = parseInt(req.params.id);
  const index = data.events.findIndex(e => e.id === id);
  if (index !== -1) {
    data.events[index] = { ...data.events[index], ...req.body };
    saveEvents(data);
    res.json(data.events[index]);
  } else {
    res.status(404).json({ error: 'Событие не найдено' });
  }
});

app.delete('/api/events/:id', (req, res) => {
  const data = getEvents();
  data.events = data.events.filter(e => e.id !== parseInt(req.params.id));
  saveEvents(data);
  res.json({ success: true });
});

// ==================== API СТАТИСТИКИ ЧАТА ====================

const statsFile = path.join(__dirname, 'chat-stats.json');
if (!fs.existsSync(statsFile)) {
  fs.writeFileSync(statsFile, JSON.stringify({ messages: {}, lastReset: Date.now() }, null, 2));
}

function getChatStats() {
  try {
    const data = fs.readFileSync(statsFile, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { messages: {}, lastReset: Date.now() };
  }
}

function saveChatStats(stats) {
  fs.writeFileSync(statsFile, JSON.stringify(stats, null, 2));
}

app.get('/api/top-chatters', async (req, res) => {
  try {
    const stats = getChatStats();
    
    const membersResponse = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/members?limit=100`, {
      headers: { 'Authorization': `Bot ${BOT_TOKEN}` }
    });
    
    const members = await membersResponse.json();
    const userNames = {};
    if (Array.isArray(members)) {
      members.forEach(m => {
        userNames[m.user.id] = m.user.username;
      });
    }
    
    const topList = Object.entries(stats.messages)
      .map(([userId, count]) => ({
        id: userId,
        username: userNames[userId] || userId,
        messages: count
      }))
      .sort((a, b) => b.messages - a.messages)
      .slice(0, 10);
    
    res.json(topList);
  } catch (error) {
    console.error('Ошибка:', error);
    res.json([]);
  }
});

app.post('/api/message-webhook', (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.sendStatus(200);
    
    const stats = getChatStats();
    
    if (!stats.messages[userId]) {
      stats.messages[userId] = 0;
    }
    stats.messages[userId]++;
    
    const now = Date.now();
    if (now - stats.lastReset > 24 * 60 * 60 * 1000) {
      stats.messages = {};
      stats.lastReset = now;
    }
    
    saveChatStats(stats);
    res.sendStatus(200);
  } catch (error) {
    console.error('Ошибка webhook:', error);
    res.sendStatus(500);
  }
});

// ==================== ЗАПУСК ====================

app.listen(PORT, () => {
  console.log(`\n✅ Сервер запущен: http://localhost:${PORT}`);
  console.log(`📁 Загрузки: http://localhost:${PORT}/uploads/`);
  console.log(`🎤 Голосовые каналы: ожидают данных от бота...`);
  console.log(`📧 Почта: ${transporter ? 'настроена ✅' : 'не настроена ⚠️'}`);
});
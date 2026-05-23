import { Client, GatewayIntentBits } from 'discord.js';
import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

// Список ID голосовых каналов, которые нужно показывать
const allowedVoiceChannels = [
  '1504927331406450718', // Room 1
  '1504927335315542026', // Room 2
  '1504927338046160948', // Room 3
  '1504927341644615781', // Room 4
  '1504927345016836207', // Room 5
  '1504927348661813350', // Room 6
  '1504927352122245275', // Room 7
  '1504927356173946911', // Room 8
  '1504927359575261206', // Room 9
  '1504927363132166344', // Room 10
  '1504927367351504987', // Room 11
  '1504927370572857504', // Room 12
  '1504927380945244362', // Room 13
  '1504927383730393239', // Room 14
  '1504927386624593941', // Room 15
  '1504927389371728083', // Room 16
  '1504927392768987266', // Room 17
  '1504927395839475823', // Room 18
  '1504927398846660668', // Room 19
  '1504927401766031360', // Room 20
  '1504927404337139754', // Room 21
  '1504927406799192094', // Room 22
  '1504927409483419749', // Room 23
  '1504927411957924042', // Room 24
  '1504927415686795345', // Room 25
  '1504927419084177502', // Room 26
  '1504927422263332864', // Room 27
  '1504927425589412010', // Room 28
  '1504927429607555152', // Room 29
  '1504927432375930921', // Room 30
  '1504927436070981642', // Room 31
  '1504927439875473478', // Room 32
  '1504927443373527171', // Room 33
  '1504927447035023410', // Room 34
  '1504927450549715045', // Room 35
  '1504927453800431676', // Room 36
  '1504927457646608568', // Room 37
  '1504927460876226632', // Room 38
  '1504927464563146817', // Room 39
  '1504927468258332752', // Room 40
  '1504927471420706856', // Room 41
  '1504927474927140875', // Room 42
  '1504927478123335925', // Room 43
  '1504927482661306469', // Room 44
  '1504927486168006840', // Room 45
  '1504927488734793778', // Room 46
  '1504927492169793708', // Room 47
  '1504927496099987556', // Room 48
  '1504927499057102848', // Room 49
  '1504927503125450773', // Room 50
  // Добавьте сюда ID других каналов, которые хотите показывать
];

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences
  ]
});

let currentVoiceChannels = [];
let totalMembers = 0;
let onlineMembers = 0;
let serverAvailable = false;

// Проверка доступности сервера
async function checkServer() {
  try {
    const res = await fetch('http://localhost:3001/api/voice-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channels: [] })
    });
    serverAvailable = res.ok;
    return serverAvailable;
  } catch (error) {
    serverAvailable = false;
    return false;
  }
}

// Отправка данных на сервер
async function sendVoiceUpdate() {
  if (!serverAvailable) return;
  
  try {
    await fetch('http://localhost:3001/api/voice-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        channels: currentVoiceChannels,
        totalMembers: totalMembers,
        onlineMembers: onlineMembers
      })
    });
  } catch (error) {
    console.error('Ошибка отправки:', error.message);
    serverAvailable = false;
    setTimeout(() => checkServer(), 5000);
  }
}

// Обновление статистики сервера
function updateStats(guild) {
  totalMembers = guild.memberCount;
  onlineMembers = guild.members.cache.filter(m => m.presence?.status === 'online').size;
  console.log(`📊 Всего: ${totalMembers}, Онлайн: ${onlineMembers}`);
}

// Обновление голосовых каналов
function updateVoiceChannels(guild) {
  const channels = [];
  
  allowedVoiceChannels.forEach(channelId => {
    const channel = guild.channels.cache.get(channelId);
    if (channel && channel.type === 2) {
      const members = [];
      channel.members.forEach(member => {
        members.push({
          id: member.id,
          username: member.user.username,
          avatar: member.user.displayAvatarURL()
        });
      });
      
      if (members.length > 0) {
        channels.push({
          id: channel.id,
          name: channel.name,
          members: members
        });
      }
    }
  });
  
  currentVoiceChannels = channels;
  updateStats(guild);
  sendVoiceUpdate();
  
  const totalInVoice = channels.reduce((acc, c) => acc + c.members.length, 0);
  console.log(`🎤 Голосовые каналы: ${channels.length} активных, участников: ${totalInVoice}`);
}

client.once('ready', async () => {
  console.log(`✅ Бот ${client.user.tag} запущен!`);
  
  await checkServer();
  
  const guild = client.guilds.cache.first();
  if (guild) {
    console.log(`📡 Сервер: ${guild.name}`);
    updateVoiceChannels(guild);
  } else {
    console.log('⚠️ Бот не на сервере');
  }
  
  // Проверка сервера каждые 30 секунд
  setInterval(async () => {
    if (!serverAvailable) {
      await checkServer();
    }
  }, 30000);
});

// Отслеживание сообщений для статистики чата
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  
  if (!serverAvailable) return;
  
  try {
    await fetch('http://localhost:3001/api/message-webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: message.author.id,
        username: message.author.username,
        content: message.content
      })
    });
  } catch (error) {
    console.error(`Ошибка: ${error.message}`);
  }
});

// Отслеживание изменений в голосовых каналах
client.on('voiceStateUpdate', (oldState, newState) => {
  const guild = newState.guild || oldState.guild;
  if (guild) {
    setTimeout(() => updateVoiceChannels(guild), 500);
  }
});

// Обновление при добавлении/удалении участника
client.on('guildMemberAdd', (member) => {
  updateStats(member.guild);
  sendVoiceUpdate();
});

client.on('guildMemberRemove', (member) => {
  updateStats(member.guild);
  sendVoiceUpdate();
});

// Обновление при изменении статуса
client.on('presenceUpdate', (oldPresence, newPresence) => {
  const guild = newPresence.guild;
  if (guild) {
    updateStats(guild);
    sendVoiceUpdate();
  }
});

client.login(process.env.DISCORD_BOT_TOKEN);
import React, { useState, useEffect } from 'react';
import LiquidEther from './components/LiquidEther';
import ShinyText from './components/ShinyText';
import './App.css';

const DISCORD_INVITE = 'https://discord.gg/tH6pgC8g6e';

// Компонент уведомления
function Notification({ message, type, onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`notification notification-${type}`}>
      <span>{message}</span>
      <button className="notification-close" onClick={(e) => { e.preventDefault(); onClose(); }}>✕</button>
    </div>
  );
}

// Компонент анкеты с пошаговой анимацией
function ApplicationForm({ onClose, onSubmit }) {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    discordNickname: '',
    discordId: '',
    experience: '',
    email: '',
    role: 'Moderator'
  });
  const [isAnimating, setIsAnimating] = useState(false);

  const questions = [
    { field: 'discordNickname', label: 'Никнейм в Discord', placeholder: 'Введите ваш никнейм...', type: 'text' },
    { field: 'discordId', label: 'Discord ID', placeholder: 'Введите ваш ID...', type: 'text' },
    { field: 'experience', label: 'Был ли опыт в работе?', placeholder: 'Расскажите о вашем опыте...', type: 'textarea' },
    { field: 'email', label: 'Ваш Email', placeholder: 'example@mail.com', type: 'email' },
    { field: 'role', label: 'Выберите роль', type: 'select', options: ['Moderator', 'Creative', 'Support', 'CloseMod', 'Eventer', 'TribuneMod'] }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = (e) => {
    e.preventDefault();
    setIsAnimating(true);
    setTimeout(() => {
      if (step < questions.length - 1) {
        setStep(step + 1);
      } else {
        onSubmit(formData);
        onClose();
      }
      setIsAnimating(false);
    }, 300);
  };

  const handlePrev = (e) => {
    e.preventDefault();
    if (step > 0) {
      setIsAnimating(true);
      setTimeout(() => {
        setStep(step - 1);
        setIsAnimating(false);
      }, 300);
    }
  };

  const currentQuestion = questions[step];
  const isLast = step === questions.length - 1;

  return (
    <div className="vacancy-modal">
      <div className="vacancy-modal-content">
        <button className="vacancy-close" onClick={(e) => { e.preventDefault(); onClose(); }}>✕</button>
        <div className="vacancy-progress">
          <div className="vacancy-progress-bar" style={{ width: `${((step + 1) / questions.length) * 100}%` }}></div>
          <div className="vacancy-progress-text">Шаг {step + 1} из {questions.length}</div>
        </div>
        <div className={`vacancy-question ${isAnimating ? 'fade-out' : 'fade-in'}`}>
          <h3>{currentQuestion.label}</h3>
          {currentQuestion.type === 'select' ? (
            <select 
              value={formData[currentQuestion.field]}
              onChange={(e) => handleInputChange(currentQuestion.field, e.target.value)}
              className="vacancy-input"
            >
              {currentQuestion.options.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : currentQuestion.type === 'textarea' ? (
            <textarea 
              placeholder={currentQuestion.placeholder}
              value={formData[currentQuestion.field]}
              onChange={(e) => handleInputChange(currentQuestion.field, e.target.value)}
              className="vacancy-textarea"
              rows="4"
            />
          ) : (
            <input 
              type={currentQuestion.type}
              placeholder={currentQuestion.placeholder}
              value={formData[currentQuestion.field]}
              onChange={(e) => handleInputChange(currentQuestion.field, e.target.value)}
              className="vacancy-input"
            />
          )}
        </div>
        <div className="vacancy-buttons">
          {step > 0 && (
            <button className="vacancy-btn vacancy-btn-prev" onClick={handlePrev}>Назад</button>
          )}
          <button className="vacancy-btn vacancy-btn-next" onClick={handleNext}>
            {isLast ? 'Отправить' : 'Далее'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Список категорий
const eventCategories = [
  { value: 'anime', label: 'Аниме', icon: 'anime.svg', defaultIcon: '🎬' },
  { value: 'movie', label: 'Кино', icon: 'movie.svg', defaultIcon: '🎥' },
  { value: 'club', label: 'Литературный клуб', icon: 'club.svg', defaultIcon: '📚' },
  { value: 'vote', label: 'Голосование', icon: 'vote.svg', defaultIcon: '🗳️' },
  { value: 'game', label: 'Игровой ивент', icon: 'game.svg', defaultIcon: '🎮' },
  { value: 'stream', label: 'Стрим', icon: 'stream.svg', defaultIcon: '📺' },
  { value: 'music', label: 'Музыкальный вечер', icon: 'music.svg', defaultIcon: '🎵' },
  { value: 'other', label: 'Другое', icon: '', defaultIcon: '📅' }
];

function App() {
  const [channels, setChannels] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('home');
  const [serverStats, setServerStats] = useState({ totalMembers: 0, onlineCount: 0 });
  const [lastUpdate, setLastUpdate] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [showIntro, setShowIntro] = useState(true);
  const [topChatters, setTopChatters] = useState([]);
  const [showVacancy, setShowVacancy] = useState(false);
  const [notification, setNotification] = useState(null);
  const [gallery, setGallery] = useState({ funny: [], star: [], screenshots: [] });
  const [showAddMedia, setShowAddMedia] = useState(false);
  const [addMediaCategory, setAddMediaCategory] = useState('funny');
  const [addMediaForm, setAddMediaForm] = useState({ url: '', title: '', file: null });
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    category: 'other',
    icon: ''
  });

  const ADMIN_PASSWORDS = ['Kedamo1551', 'Morphine19', 'Micazo20'];

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 5000);
  };

  const handleApplicationSubmit = async (data) => {
    try {
      const res = await fetch('http://localhost:3001/api/application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (res.ok) {
        showNotification('✅ Заявка оставлена, ожидайте ответа!', 'success');
      } else {
        showNotification('❌ Ошибка при отправке заявки', 'error');
      }
    } catch (error) {
      showNotification('❌ Ошибка соединения', 'error');
    }
  };

  const loadGallery = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/gallery');
      const data = await res.json();
      setGallery(data);
    } catch (err) {
      console.error('Ошибка загрузки галереи:', err);
    }
  };

  const addMedia = async () => {
  if (!addMediaForm.file) return;
  
  const formData = new FormData();
  formData.append('file', addMediaForm.file);
  formData.append('title', addMediaForm.title);
  
  try {
    const res = await fetch(`http://localhost:3001/api/gallery/${addMediaCategory}`, {
      method: 'POST',
      body: formData
    });
    
    if (res.ok) {
      await loadGallery();
      setShowAddMedia(false);
      setAddMediaForm({ url: '', title: '', file: null });
      showNotification('Медиа добавлено!', 'success');
    } else {
      showNotification('Ошибка добавления', 'error');
    }
  } catch (err) {
    showNotification('Ошибка соединения', 'error');
  }
};

  const deleteMedia = async (category, id) => {
    try {
      await fetch(`http://localhost:3001/api/gallery/${category}/${id}`, { method: 'DELETE' });
      await loadGallery();
      showNotification('Медиа удалено!', 'success');
    } catch (err) {
      showNotification('Ошибка удаления', 'error');
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowIntro(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const handleCategoryChange = (categoryValue) => {
    const category = eventCategories.find(c => c.value === categoryValue);
    setEventForm({
      ...eventForm,
      category: categoryValue,
      icon: category?.icon || ''
    });
  };

  const loadServerStats = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/server-stats');
      const data = await res.json();
      setServerStats({
        totalMembers: data.totalMembers,
        onlineCount: data.onlineCount
      });
    } catch (err) {
      console.error('Ошибка:', err);
    }
  };

  const loadVoiceChannels = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/voice-channels');
      const data = await res.json();
      setChannels(data);
      setLastUpdate(new Date().toLocaleTimeString());
      setLoading(false);
    } catch (err) {
      console.error('Ошибка:', err);
      setLoading(false);
    }
  };

  const loadTopChatters = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/top-chatters');
      const data = await res.json();
      setTopChatters(data);
    } catch (err) {
      console.error('Ошибка загрузки топ чатеров:', err);
    }
  };

  const loadEvents = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/events');
      const data = await res.json();
      setEvents(data);
    } catch (err) {
      console.error('Ошибка загрузки событий:', err);
    }
  };

  const addEvent = async () => {
    if (!eventForm.title || !eventForm.date) return;
    try {
      const res = await fetch('http://localhost:3001/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: eventForm.title,
          description: eventForm.description,
          date: eventForm.date,
          time: eventForm.time,
          type: eventForm.category,
          icon: eventForm.icon
        })
      });
      const newEvent = await res.json();
      setEvents([...events, newEvent]);
      setEventForm({ title: '', description: '', date: '', time: '', category: 'other', icon: '' });
    } catch (err) {
      console.error('Ошибка добавления:', err);
    }
  };

  const updateEvent = async () => {
    if (!editingEvent) return;
    try {
      const res = await fetch(`http://localhost:3001/api/events/${editingEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: eventForm.title,
          description: eventForm.description,
          date: eventForm.date,
          time: eventForm.time,
          type: eventForm.category,
          icon: eventForm.icon
        })
      });
      const updated = await res.json();
      setEvents(events.map(e => e.id === updated.id ? updated : e));
      setEditingEvent(null);
      setEventForm({ title: '', description: '', date: '', time: '', category: 'other', icon: '' });
    } catch (err) {
      console.error('Ошибка обновления:', err);
    }
  };

  const deleteEvent = async (id) => {
    try {
      await fetch(`http://localhost:3001/api/events/${id}`, { method: 'DELETE' });
      setEvents(events.filter(e => e.id !== id));
    } catch (err) {
      console.error('Ошибка удаления:', err);
    }
  };

  const startEdit = (event) => {
    const category = eventCategories.find(c => c.value === event.type) || eventCategories[7];
    setEditingEvent(event);
    setEventForm({
      title: event.title,
      description: event.description || '',
      date: event.date,
      time: event.time || '',
      category: event.type || 'other',
      icon: event.icon || category.icon
    });
  };

  const handleAdminLogin = (e) => {
  e.preventDefault();
  if (ADMIN_PASSWORDS.includes(adminPassword)) {
    setIsAdmin(true);
    setShowAdmin(false);
    setAdminPassword('');
  } else {
    alert('Неверный пароль');
  }
};

  useEffect(() => {
    loadServerStats();
    loadVoiceChannels();
    loadEvents();
    loadTopChatters();
    loadGallery();
  }, []);

  if (showIntro) {
    return (
      <div className="intro-overlay">
        <div className="intro-content">
          <div className="intro-logo">MONOLITH</div>
          <div className="intro-loader">
            <div className="intro-loader-bar"></div>
          </div>
        </div>
      </div>
    );
  }

  const totalVoiceMembers = channels.reduce((acc, c) => acc + c.members.length, 0);
  
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  };

  const getEventIcon = (event) => {
    const iconPaths = {
      anime: 'anime.svg',
      movie: 'movie.svg',
      club: 'club.svg',
      vote: 'vote.svg',
      game: 'game.svg',
      stream: 'stream.svg',
      music: 'music.svg'
    };
    
    const iconFile = iconPaths[event.type];
    if (iconFile) {
      return (
        <img 
          src={`http://localhost:3001/icons/${iconFile}`}
          alt={event.title}
          className="event-icon-img"
          onError={(e) => {
            e.target.onerror = null;
            e.target.style.display = 'none';
            const parent = e.target.parentElement;
            if (parent) {
              const emoji = document.createElement('span');
              emoji.className = 'event-icon-emoji';
              const category = eventCategories.find(c => c.value === event.type);
              emoji.textContent = category?.defaultIcon || '📅';
              parent.appendChild(emoji);
            }
          }}
        />
      );
    }
    
    const category = eventCategories.find(c => c.value === event.type);
    return <span className="event-icon-emoji">{category?.defaultIcon || '📅'}</span>;
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
        <LiquidEther />
      </div>

      <div className="content">
        <header className="glass-header">
  <div className="logo-container">
    <img src="/logo-icon.svg" alt="Monolith" className="logo-icon" onError={(e) => e.target.style.display = 'none'} />
    <div className="logo">MONOLITH</div>
  </div>
  <nav className="nav-links">
    <button className={`nav-link ${activeTab === 'home' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('home'); }}>Главная</button>
    <button className={`nav-link ${activeTab === 'roles' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('roles'); }}>Роли</button>
    <button className={`nav-link ${activeTab === 'vacancy' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('vacancy'); }}>Вакансия</button>
    <button className={`nav-link ${activeTab === 'gallery' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('gallery'); }}>Галерея</button>
  </nav>
  <div className="right-buttons">
    <a href="#" className="join-btn" onClick={(e) => { e.preventDefault(); window.open(DISCORD_INVITE, '_blank'); }}>Присоединиться</a>
    {!isAdmin && (
      <button className="admin-icon-btn" onClick={(e) => { e.preventDefault(); setShowAdmin(true); }}>
        <img src="/admin-icon.png" alt="Admin" className="admin-icon-img" onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }} />
      </button>
    )}
    {isAdmin && (
      <button className={`nav-link ${activeTab === 'admin' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('admin'); }}>Админ</button>
    )}
  </div>
</header>

        {showAdmin && (
          <div className="modal">
            <div className="modal-content">
              <h3>Админ-панель</h3>
              <div className="modal-subtitle">Введите пароль для доступа</div>
              <input 
                type="password" 
                placeholder="Пароль" 
                value={adminPassword} 
                onChange={(e) => setAdminPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAdminLogin(e)}
              />
              <div className="modal-buttons">
                <button onClick={handleAdminLogin}>Войти</button>
                <button onClick={(e) => { e.preventDefault(); setShowAdmin(false); }}>Отмена</button>
              </div>
            </div>
          </div>
        )}

        {showVacancy && (
          <ApplicationForm 
            onClose={() => setShowVacancy(false)} 
            onSubmit={handleApplicationSubmit}
          />
        )}

        {notification && (
          <Notification 
            message={notification.message} 
            type={notification.type} 
            onClose={() => setNotification(null)} 
          />
        )}

        <main>
          {activeTab === 'home' && (
            <>
              <h1>MONOLITH</h1>
              <p className="subtitle">Присоединяйся к нам. Внутри темных стен, вы найдете большой круг общения, сторонников просмотра фильмов и аниме, а также их озвучки!</p>

              <section>
                <div className="stats-grid" style={{ 
  display: 'flex', 
  justifyContent: 'center', 
  gap: '24px', 
  flexWrap: 'wrap',
  gridTemplateColumns: 'none'
}}>
  <div className="stat-card" style={{ minWidth: '300px', padding: '70px 72px' }}>
    <ShinyText 
      text={String(serverStats.totalMembers)} 
      speed={3}
      color="#aaaaaa"
      shineColor="#ffffff"
      spread={120}
      direction="left"
    />
    <div className="stat-label">Всего участников</div>
  </div>
  <div className="stat-card" style={{ minWidth: '300px', padding: '70px 72px' }}>
    <ShinyText 
      text={String(serverStats.onlineCount)} 
      speed={3}
      color="#aaaaaa"
      shineColor="#ffffff"
      spread={120}
      direction="left"
    />
    <div className="stat-label">Сейчас онлайн</div>
  </div>
  <div className="stat-card" style={{ minWidth: '300px', padding: '70px 72px' }}>
    <ShinyText 
      text={String(totalVoiceMembers)} 
      speed={3}
      color="#aaaaaa"
      shineColor="#ffffff"
      spread={120}
      direction="left"
    />
    <div className="stat-label">В голосовых каналах</div>
  </div>
</div>
              </section>

              <section>
                <h2 className="section-title">Ближайшие события</h2>
                <div className="events-grid">
                  {events.length === 0 ? (
                    <div className="empty">Пока нет запланированных событий</div>
                  ) : (
                    events.map(event => (
                      <div key={event.id} className="event-card">
                        <div className="event-icon">{getEventIcon(event)}</div>
                        <div className="event-info">
                          <h3 className="event-title">{event.title}</h3>
                          <p className="event-description">{event.description}</p>
                          <div className="event-datetime">
                            <span><img src="/calendar-icon.png" alt="date" className="datetime-icon" onError={(e) => e.target.style.display = 'none'} />{formatDate(event.date)}</span>
                            {event.time && <span><img src="/clock-icon.png" alt="time" className="datetime-icon" onError={(e) => e.target.style.display = 'none'} />{event.time}</span>}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section>
                <h2 className="section-title">Топ активных в чате</h2>
                <div className="top-card-full">
                  <div className="top-list-full">
                    {topChatters.length === 0 ? (
                      <div className="top-empty">Статистика собирается...</div>
                    ) : (
                      topChatters.map((member, index) => (
                        <div key={member.id} className="top-item-full">
                          <div className="top-number-full">{index + 1}</div>
                          <div className="top-avatar-full">{member.username[0].toUpperCase()}</div>
                          <div className="top-name-full">{member.username}</div>
                          <div className="top-channel-full">{member.messages} сообщений</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>

              <section>
                <h2 className="section-title">По голосовым каналам</h2>
                <div className="voice-container">
                  {loading ? (
                    <div className="loader"></div>
                  ) : channels.length === 0 ? (
                    <div className="empty">Сейчас в голосовых каналах никого нет</div>
                  ) : (
                    channels.map(channel => (
                      <div key={channel.id} className="channel-card">
                        <div className="channel-header">
                          <span className="channel-name">{channel.name}</span>
                          <span className="member-count">{channel.members.length}</span>
                        </div>
                        <div className="members-list">
                          {channel.members.map(member => (
                            <div key={member.id} className="member-card">
                              <div className="member-avatar">{member.username[0].toUpperCase()}</div>
                              <span>{member.username}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}

          {activeTab === 'roles' && (
            <>
              <h1>Роли сервера</h1>
              <p className="subtitle">Наши команды и их обязанности</p>
              <section><div style={{ textAlign: 'center' }}><h2 className="section-title">Стафф</h2></div>
                <div className="cards">
                  <div className="card"><h3>Основатель</h3><p>Главный администратор сервера</p></div>
                  <div className="card"><h3>CEO</h3><p>Лицо сервера, правая рука главного администратора</p></div>
                  <div className="card"><h3>Moderator</h3><p>Ответственный за порядок на сервере</p></div>
                </div>
              </section>
              <section><div style={{ textAlign: 'center' }}><h2 className="section-title">Творческие роли</h2></div>
                <div className="cards creative">
                  <div className="card"><h3>Creative</h3><p>озвучка, кино, литературный клуб</p></div>
                  <div className="card"><h3>Support</h3><p>принимать прибывших людей на сервер</p></div>
                  <div className="card"><h3>CloseMod</h3><p>проводить ивенты по играм</p></div>
                  <div className="card"><h3>Eventer</h3><p>проводить творческие ивенты</p></div>
                  <div className="card"><h3>TribuneMod</h3><p>проводить события по типу "Быстрые свидания"</p></div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'vacancy' && (
            <div className="vacancy-page">
              <h1>Вакансии</h1>
              <p className="subtitle">Присоединяйся к нашей команде!</p>
              
              <div className="vacancy-cards">
                <div className="vacancy-info-card">
                  <h3>О нас</h3>
                  <p>Мы ищем талантливых и ответственных людей для развития нашего сервера. Если ты хочешь стать частью команды Monolith - заполни анкету ниже!</p>
                </div>
                
                <div className="vacancy-info-card">
                  <h3>Требования</h3>
                  <p>• Активность на сервере<br/>• Ответственность<br/>• Желание развиваться<br/>• Знание правил сервера</p>
                </div>
              </div>
              
              <button className="vacancy-start-btn" onClick={(e) => { e.preventDefault(); setShowVacancy(true); }}>
                Заполнить анкету →
              </button>
            </div>
          )}

          {activeTab === 'gallery' && (
  <>
    <h1>Галерея</h1>
    <p className="subtitle">Самые яркие моменты нашего сообщества</p>
    
    {isAdmin && (
      <button className="add-media-btn" onClick={(e) => { e.preventDefault(); setShowAddMedia(true); }}>
        + Добавить медиа
      </button>
    )}
    
    <div className="gallery-categories">
      {/* Смешные моменты */}
<div className="gallery-category">
  <h2 className="gallery-category-title">Смешные моменты</h2>
  <div className="gallery-grid">
    {[...Array(6)].map((_, idx) => {
      const item = gallery.funny?.[idx];
      if (item) {
        return (
          <div key={item.id} className="gallery-card">
            {item.url?.match(/\.(mp4|webm|ogg)$/i) ? (
              <video src={item.url} controls className="gallery-video" />
            ) : (
              <img src={item.url} alt={item.title} className="gallery-image" />
            )}
            <div className="gallery-card-info">
              <h4>{item.title}</h4>
            </div>
            {isAdmin && (
              <button className="gallery-delete" onClick={() => deleteMedia('funny', item.id)}>🗑️</button>
            )}
          </div>
        );
      } else {
        return (
          <div key={`empty-funny-${idx}`} className="gallery-empty-card">
            <div className="gallery-empty-placeholder"></div>
          </div>
        );
      }
    })}
  </div>
</div>
      
      {/* Звездные моменты на озвучке */}
      <div className="gallery-category">
        <h2 className="gallery-category-title">Звездные моменты на озвучке</h2>
        <div className="gallery-grid">
          {gallery.star?.length === 0 ? (
            [...Array(6)].map((_, idx) => (
              <div key={`empty-star-${idx}`} className="gallery-empty-card">
                <div className="gallery-empty-placeholder"></div>
              </div>
            ))
          ) : (
            <>
              {gallery.star?.map(item => (
                <div key={item.id} className="gallery-card">
                  {item.url?.match(/\.(mp4|webm|ogg)$/i) ? (
                    <video src={item.url} controls className="gallery-video" />
                  ) : (
                    <img src={item.url} alt={item.title} className="gallery-image" />
                  )}
                  <div className="gallery-card-info">
                    <h4>{item.title}</h4>
                  </div>
                  {isAdmin && (
                    <button className="gallery-delete" onClick={() => deleteMedia('star', item.id)}>🗑️</button>
                  )}
                </div>
              ))}
              {gallery.star.length < 6 && [...Array(6 - gallery.star.length)].map((_, idx) => (
                <div key={`empty-star-extra-${idx}`} className="gallery-empty-card">
                  <div className="gallery-empty-placeholder"></div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      
      {/* Скриншоты */}
      <div className="gallery-category">
        <h2 className="gallery-category-title">Скриншоты</h2>
        <div className="gallery-grid">
          {gallery.screenshots?.length === 0 ? (
            [...Array(6)].map((_, idx) => (
              <div key={`empty-screenshot-${idx}`} className="gallery-empty-card">
                <div className="gallery-empty-placeholder"></div>
              </div>
            ))
          ) : (
            <>
              {gallery.screenshots?.map(item => (
                <div key={item.id} className="gallery-card">
                  <img src={item.url} alt={item.title} className="gallery-image" />
                  <div className="gallery-card-info">
                    <h4>{item.title}</h4>
                  </div>
                  {isAdmin && (
                    <button className="gallery-delete" onClick={() => deleteMedia('screenshots', item.id)}>🗑️</button>
                  )}
                </div>
              ))}
              {gallery.screenshots.length < 6 && [...Array(6 - gallery.screenshots.length)].map((_, idx) => (
                <div key={`empty-screenshot-extra-${idx}`} className="gallery-empty-card">
                  <div className="gallery-empty-placeholder"></div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
    
    {/* Модальное окно добавления медиа */}
    {showAddMedia && (
      <div className="modal">
        <div className="modal-content">
          <h3>Добавить медиа</h3>
          <select value={addMediaCategory} onChange={(e) => setAddMediaCategory(e.target.value)} className="modal-select">
            <option value="funny">Смешные моменты</option>
            <option value="star">Звездные моменты на озвучке</option>
            <option value="screenshots">Скриншоты</option>
          </select>
          <input 
            type="file" 
            accept="image/*,video/*" 
            onChange={(e) => {
              const file = e.target.files[0];
              if (file) {
                setAddMediaForm({ ...addMediaForm, file: file, title: file.name });
              }
            }}
            className="modal-file-input"
          />
          <input 
            type="text" 
            placeholder="Название" 
            value={addMediaForm.title} 
            onChange={(e) => setAddMediaForm({...addMediaForm, title: e.target.value})}
            className="modal-input"
          />
          <div className="modal-buttons">
            <button onClick={addMedia}>Добавить</button>
            <button onClick={() => {
              setShowAddMedia(false);
              setAddMediaForm({ url: '', title: '', file: null });
            }}>Отмена</button>
          </div>
        </div>
      </div>
    )}
  </>
)}

          {activeTab === 'admin' && isAdmin && (
            <>
              <h1>Управление событиями</h1>
              <p className="subtitle">Добавляй, редактируй и удаляй события</p>
              <section>
                <h2 className="section-title">{editingEvent ? 'Редактировать событие' : 'Добавить событие'}</h2>
                <div className="admin-form">
                  <input type="text" placeholder="Название события" value={eventForm.title} onChange={(e) => setEventForm({...eventForm, title: e.target.value})} />
                  <textarea placeholder="Описание" rows="3" value={eventForm.description} onChange={(e) => setEventForm({...eventForm, description: e.target.value})} />
                  <div className="form-row">
                    <input type="date" value={eventForm.date} onChange={(e) => setEventForm({...eventForm, date: e.target.value})} />
                    <input type="time" value={eventForm.time} onChange={(e) => setEventForm({...eventForm, time: e.target.value})} />
                  </div>
                  <select value={eventForm.category} onChange={(e) => handleCategoryChange(e.target.value)}>
                    {eventCategories.map(cat => (<option key={cat.value} value={cat.value}>{cat.label}</option>))}
                  </select>
                  <div className="icon-preview">
                    <span>Иконка: </span>
                    <span className="preview-emoji">{eventCategories.find(c => c.value === eventForm.category)?.defaultIcon || '📅'}</span>
                    <span className="icon-hint">(автоматически)</span>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button className="admin-btn save" onClick={(e) => { e.preventDefault(); editingEvent ? updateEvent() : addEvent(); }}>
                      {editingEvent ? 'Сохранить' : 'Добавить'}
                    </button>
                    {editingEvent && (
                      <button className="admin-btn cancel" onClick={(e) => { 
                        e.preventDefault(); 
                        setEditingEvent(null); 
                        setEventForm({ title: '', description: '', date: '', time: '', category: 'other', icon: '' }); 
                      }}>Отмена</button>
                    )}
                  </div>
                </div>
              </section>
              <section>
                <h2 className="section-title">Существующие события</h2>
                <div className="events-admin">
                  {events.map(event => {
                    const category = eventCategories.find(c => c.value === event.type);
                    return (
                      <div key={event.id} className="event-admin-item">
                        <div className="event-admin-info">
                          <span className="admin-icon-emoji">{category?.defaultIcon || '📅'}</span>
                          <div><strong>{event.title}</strong><small>{event.date} {event.time}</small></div>
                        </div>
                        <div className="event-admin-buttons">
                          <button className="edit" onClick={(e) => { e.preventDefault(); startEdit(event); }}>✏️</button>
                          <button className="delete" onClick={(e) => { e.preventDefault(); deleteEvent(event.id); }}>🗑️</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </main>
        <footer className="footer">
  <div className="footer-content">
    <div className="footer-row">
      <div className="footer-item">
        <img src="/email-icon.png" alt="Email" className="footer-icon" onError={(e) => e.target.style.display = 'none'} />
        <span>marathon868@gmail.com</span>
      </div>
      <div className="footer-item">
        <img src="/support-icon.png" alt="Support" className="footer-icon" onError={(e) => e.target.style.display = 'none'} />
        <a href="#" className="footer-link" onClick={(e) => { e.preventDefault(); window.open('https://www.youtube.com/watch?v=GBIIQ0kP15E', '_blank'); }}>Поддержка</a>
      </div>
    </div>
    <div className="footer-row">
      <div className="footer-copyright">
        Официальный сервер Monolith. 2026.
      </div>
    </div>
  </div>
</footer>
        
      </div>
    </div>
  );
}
     

export default App;
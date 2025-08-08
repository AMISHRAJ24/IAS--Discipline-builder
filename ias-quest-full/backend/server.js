const express = require('express');
const { Low, JSONFile } = require('lowdb');
const { nanoid } = require('nanoid');
const cors = require('cors');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json());

const file = path.join(__dirname, 'db.json');
const adapter = new JSONFile(file);
const db = new Low(adapter);

async function init() {
  await db.read();
  db.data ||= { users: [], tasks: [], events: [], settings: { streakFreezeTokens: 2 } };
  if (!db.data.users.length) {
    db.data.users.push({ id: 'u1', name: 'You', xp: 0, disciplineXP: 0, streak: 0, lastActive: null, createdAt: new Date().toISOString() });
  }
  await db.write();
}
init();

function calculateXP({ minutes = 15, difficulty = 1, multiplier = 1, streak = 0 }) {
  const base = 5;
  const timeFactor = Math.max(1, minutes / 15);
  const streakBonus = Math.min(0.5, 0.05 * streak);
  return Math.round(base * timeFactor * Math.sqrt(difficulty) * (1 + streakBonus) * multiplier);
}

// Create user
app.post('/api/users', async (req, res) => {
  await db.read();
  const u = { id: nanoid(8), name: req.body.name || 'New', xp:0, disciplineXP:0, streak:0, lastActive:null, createdAt: new Date().toISOString() };
  db.data.users.push(u);
  await db.write();
  res.json(u);
});

// Get user
app.get('/api/user/:id', async (req, res) => {
  await db.read();
  const user = db.data.users.find(u => u.id === req.params.id);
  res.json(user || null);
});

// Tasks for user
app.get('/api/tasks/:userId', async (req, res) => {
  await db.read();
  const tasks = db.data.tasks ? db.data.tasks.filter(t => t.userId === req.params.userId) : [];
  res.json(tasks);
});

// Add task
app.post('/api/tasks', async (req, res) => {
  await db.read();
  const t = { id: nanoid(8), userId: req.body.userId, title: req.body.title, duration: req.body.duration || 25, difficulty: req.body.difficulty || 1, done: false, createdAt: new Date().toISOString() };
  db.data.tasks.push(t);
  await db.write();
  res.json(t);
});

// Complete task -> awards XP, records event, updates streak
app.post('/api/tasks/:id/complete', async (req, res) => {
  await db.read();
  const task = db.data.tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'task not found' });

  if (task.done) return res.status(400).json({ error: 'already completed' });
  task.done = true;
  task.completedAt = new Date().toISOString();

  const user = db.data.users.find(u => u.id === task.userId);
  if (!user) return res.status(404).json({ error: 'user not found' });

  const today = new Date().toISOString().slice(0,10);
  const last = user.lastActive ? user.lastActive.slice(0,10) : null;
  let newStreak = 1;
  if (last === today) newStreak = user.streak;
  else {
    const dlast = user.lastActive ? new Date(user.lastActive) : null;
    if (dlast) {
      const diff = Math.floor((new Date() - dlast) / (1000*60*60*24));
      if (diff === 1) newStreak = user.streak + 1;
    }
  }

  const xp = calculateXP({ minutes: task.duration || 25, difficulty: task.difficulty || 1, streak: newStreak });
  user.xp = (user.xp || 0) + xp;
  user.streak = newStreak;
  user.lastActive = new Date().toISOString();

  // record event (for historical graph)
  db.data.events.push({ id: nanoid(8), userId: user.id, type: 'task_complete', xp: xp, createdAt: new Date().toISOString() });

  await db.write();
  res.json({ xp, user });
});

// Award discipline XP (micro-goal)
app.post('/api/discipline/:userId', async (req, res) => {
  await db.read();
  const user = db.data.users.find(u => u.id === req.params.userId);
  if (!user) return res.status(404).json({ error: 'user not found' });
  const points = parseInt(req.body.points) || 1;
  user.disciplineXP = (user.disciplineXP || 0) + points;
  db.data.events.push({ id: nanoid(8), userId: user.id, type: 'discipline', xp: points, createdAt: new Date().toISOString() });
  await db.write();
  res.json({ user });
});

// Leaderboard
app.get('/api/leaderboard', async (req, res) => {
  await db.read();
  const users = db.data.users.slice().sort((a,b) => b.xp - a.xp).slice(0,50);
  res.json(users);
});

// Mind gym sample questions (small quiz)
const QUIZZES = [
  { q: 'Which article deals with Fundamental Rights?', a: 'Article 12-35' },
  { q: 'Who is the chairman of the UPSC?', a: 'The President appoints the chairman' },
  { q: 'What is the capital of India?', a: 'New Delhi' }
];
app.get('/api/mindgym', async (req, res) => {
  const idx = Math.floor(Math.random()*QUIZZES.length);
  res.json(QUIZZES[idx]);
});

// Consistency benchmark endpoint: returns arrays for last N days: user cumulative xp and bot cumulative xp
app.get('/api/consistency-benchmark/:userId', async (req, res) => {
  await db.read();
  const days = parseInt(req.query.days) || 60;
  const userId = req.params.userId;
  const end = new Date();
  const start = new Date(); start.setDate(end.getDate() - (days-1));
  // Build date array
  const timeline = [];
  for (let i=0;i<days;i++) {
    const d = new Date(start); d.setDate(start.getDate()+i);
    timeline.push(d.toISOString().slice(0,10));
  }
  // compute user's cumulative XP by day using events
  const events = (db.data.events || []).filter(e => e.userId === userId).sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
  const dailyMap = {};
  events.forEach(e => {
    const day = e.createdAt.slice(0,10);
    dailyMap[day] = (dailyMap[day] || 0) + (e.xp || 0);
  });
  const userCum = [];
  let cum = 0;
  timeline.forEach(d => {
    cum += (dailyMap[d] || 0);
    userCum.push(cum);
  });
  // Bot: simulate a consistent bot: fixed xp per day equal to user's average of nonzero days or default 30 xp/day
  const nonzeroDays = Object.values(dailyMap).filter(x=>x>0);
  const avg = nonzeroDays.length ? Math.round(nonzeroDays.reduce((a,b)=>a+b,0)/nonzeroDays.length) : 30;
  const botCum = timeline.map((_,i)=> avg*(i+1));
  res.json({ days: timeline, user: userCum, bot: botCum });
});

// Planner endpoint: uses OpenAI if API key present, otherwise fallback simple planner
app.post('/api/planner', async (req, res) => {
  const prompt = req.body.prompt || '';
  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      // Using OpenAI Chat Completions API (model name can be changed to gpt-5 if you have access)
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type':'application/json', 'Authorization': `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [{ role: 'user', content: `Create a timeboxed daily planner for this user: ${prompt}. Output JSON with slots.` }],
          max_tokens: 600
        })
      });
      const data = await resp.json();
      const text = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : JSON.stringify(data);
      return res.json({ from: 'openai', text });
    } catch (e) {
      console.error('openai error', e);
    }
  }
  // fallback simple planner (no AI)
  const slots = [
    { time: '06:00-07:00', task: 'Wake up, light exercise, meditation 10 min' },
    { time: '07:00-09:00', task: 'Study Session 1 — NCERT / Theory (Pomodoro 25/5)' },
    { time: '10:00-12:00', task: 'Study Session 2 — Current Affairs & Notes' },
    { time: '15:00-17:00', task: 'Practice / Answer Writing' },
    { time: '20:00-21:00', task: 'Revision & Summary' }
  ];
  res.json({ from: 'fallback', slots, note: 'No OpenAI key configured. Add OPENAI_API_KEY to backend env to enable GPT-powered planner.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log('Backend listening on', PORT));

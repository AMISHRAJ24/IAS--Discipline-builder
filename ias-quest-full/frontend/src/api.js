const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
export async function fetchTasks(userId){ const r = await fetch(`${API}/tasks/${userId}`); return r.json(); }
export async function completeTask(taskId){ const r = await fetch(`${API}/tasks/${taskId}/complete`, { method:'POST' }); return r.json(); }
export async function createUser(name){ const r = await fetch(`${API}/users`, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({name}) }); return r.json(); }
export async function addTask(task){ const r = await fetch(`${API}/tasks`, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(task) }); return r.json(); }
export async function fetchUser(id){ const r = await fetch(`${API}/user/${id}`); return r.json(); }
export async function fetchLeaderboard(){ const r = await fetch(`${API}/leaderboard`); return r.json(); }
export async function fetchBenchmark(userId, days=60){ const r = await fetch(`${API}/consistency-benchmark/${userId}?days=${days}`); return r.json(); }
export async function getPlanner(prompt){ const r = await fetch(`${API}/planner`, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ prompt }) }); return r.json(); }
export async function disciplineAction(userId, points=1){ const r = await fetch(`${API}/discipline/${userId}`, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ points }) }); return r.json(); }
export async function getMindGym(){ const r = await fetch(`${API}/mindgym`); return r.json(); }

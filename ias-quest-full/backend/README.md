IAS Quest — Backend (Express + lowdb)

Quickstart:
1. cd backend
2. npm install
3. npm run dev   # requires nodemon, or npm start

API endpoints (examples):
- POST /api/users { name }
- GET  /api/user/:id
- GET  /api/tasks/:userId
- POST /api/tasks  { userId, title, duration, difficulty }
- POST /api/tasks/:id/complete
- POST /api/discipline/:userId { points }
- GET  /api/leaderboard
- GET  /api/mindgym
- GET  /api/consistency-benchmark/:userId?days=60
- POST /api/planner { prompt }  -> uses OpenAI if OPENAI_API_KEY env is set

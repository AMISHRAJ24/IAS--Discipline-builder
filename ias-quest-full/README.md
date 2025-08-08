IAS Quest — Full-featured MVP (Frontend + Backend)

This package contains a full-featured MVP for the IAS Quest habit & discipline app.
Upload the frontend and backend folders to your GitHub repository and then deploy as described below.

To enable GPT-powered planner: add your OpenAI API key to the backend environment variable `OPENAI_API_KEY` on your host (e.g., Render) and optionally `OPENAI_MODEL=gpt-5` if you have access.

Quick (no-code) steps:
1. Create a GitHub repo and upload 'frontend' and 'backend' folders via the web UI (Add file -> Upload files).
2. Deploy backend to Render (point to /backend). Set env var OPENAI_API_KEY if you want GPT planner.
3. Deploy frontend to Vercel (point to /frontend). Set env var VITE_API_URL to your Render backend api URL (e.g., https://your-render.onrender.com/api).

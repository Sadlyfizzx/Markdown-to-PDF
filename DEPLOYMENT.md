# Deployment Guide 🚀

Your **Markdown to PDF** app is ready for the world. Because it uses **WeasyPrint** (which relies on system libraries like Pango and Cairo), the best way to deploy it is using **Docker**.

## Option 1: Railway (Recommended - Easiest)
Railway detects the `Dockerfile` automatically and sets everything up.

1.  **Push your code to GitHub**.
2.  Sign up at [railway.app](https://railway.app/).
3.  Click **"New Project"** -> **"Deploy from GitHub repo"**.
4.  Select your repository.
5.  **Done!** Railway will build the Docker container and give you a URL (e.g., `https://markdown-pdf-production.up.railway.app`).

## Option 2: Render
1.  Sign up at [render.com](https://render.com/).
2.  Click **"New +"** -> **"Web Service"**.
3.  Connect your GitHub repo.
4.  Select **"Docker"** as the Runtime (it should detect the Dockerfile).
5.  Click **"Create Web Service"**.

## Local Docker Testing
If you have Docker installed locally, you can test the build:

```bash
# Build the image
docker build -t markdown-pdf .

# Run container on port 8000
docker run -p 8000:8000 markdown-pdf
```

## Why Docker?
The `backend/main.py` uses `WeasyPrint` to generate PDFs. This Python library needs C-based Linux libraries installed (`libcairo`, `libpango`) to draw fonts and graphics. Standard "Python Hosting" often misses these. Docker ensures they are always present.

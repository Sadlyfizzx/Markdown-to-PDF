# Markdown to PDF Converter

A simple, split-view Markdown editor with real-time preview and clean PDF export.
Built with **FastAPI**, **WeasyPrint**, **Tailwind CSS**, and **Vanilla JS**.

## Requirements
- Python 3.8+
- Modern Web Browser

## Setup

1. **Backend Setup**
   ```bash
   cd backend
   # Optional: Create a virtual environment
   # python -m venv venv
   # source venv/bin/activate
   
   pip install -r requirements.txt
   ```

2. **Frontend Setup**
   - No installation required! The frontend uses CDN links for Tailwind and Marked.js.

## Running the App

1. **Start the Backend Server**
   ```bash
   # From the 'backend' directory
   # We use port 8001 to avoid conflicts
   uvicorn main:app --reload --port 8001
   ```
   The application will be available at `http://localhost:8001`.

2. **Open the App**
   - Simply visit `http://localhost:8001` in your browser.
   - The backend now serves the frontend directly!

## Features
- **Real-time Preview**: Type on the left, see changes on the right.
- **Smart Page Breaks**: Automatic handling of headers, lists, and code blocks to prevent cutting.
- **Manual Page Breaks**: Click the **"+ Page Break"** button to force a new page exactly where you want it.
- **System Emojis**: Uses your OS's native emoji font for consistency.
- **PDF Export**: Generates a clean A4 PDF with matching typography.

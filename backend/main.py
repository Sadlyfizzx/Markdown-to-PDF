from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, FileResponse
from fastapi.staticfiles import StaticFiles
from weasyprint import HTML, CSS
from pydantic import BaseModel
from typing import Dict
from bs4 import BeautifulSoup 
import uvicorn
import os

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Robust Path Resolution (Fixes Docker/Deployment 404s)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(BASE_DIR, '..', 'frontend')

# Verify frontend exists (good for logs)
if not os.path.exists(FRONTEND_DIR):
    print(f"WARNING: Frontend directory not found at {FRONTEND_DIR}")

# --- CSS Styles for PDF Generation ---
PDF_STYLESHEET_TEMPLATE = """
@page {{
    size: {paper_size};
    margin: {margin_size};
    background-color: {background_color};
}}
body {{
    font-family: {font_family};
    line-height: {line_height}; 
    font-size: {font_size};
    color: #334155;
}}
/* ... (Rest of CSS is kept in memory/file, using simplified placeholder here only if needed, but replace_chunk tries to keep context) ... */
/* Wait, I need to be careful not to delete the CSS var since I am replacing the top block */
/* The user provided range stops at 200, but I need to ensure I don't delete PDF_STYLESHEET_TEMPLATE if I overwrite it. */
/* Just rewriting the app definition and mount logic */
""" 
# Wait, replace_file_content replaces the chunk. I must include the CSS variable if I touch it.
# The `PDF_STYLESHEET_TEMPLATE` starts at line 23.
# Let's just update the top imports and the mount logic at the bottom of the imports, 
# avoiding the big CSS block if possible.

# imports are 1-10. app=FastAPI at 12.
# path logic can go after app definition.
# mounts are at 187.
# handlers at 189.

# Let's do 2 edits.
# 1. Insert BASE_DIR logic after app creation.
# 2. Update mounts and handlers to use BASE_DIR.

# Edit 1: Insert BASE_DIR


# --- CSS Styles for PDF Generation ---
PDF_STYLESHEET_TEMPLATE = """
@page {{
    size: {paper_size};
    margin: {margin_size};
    background-color: {background_color};
}}
body {{
    font-family: {font_family};
    line-height: {line_height}; 
    font-size: {font_size};
    color: #334155;
}}

/* HEADINGS */
h1, h2, h3, h4, h5, h6 {{
    color: #0f172a;
    font-weight: 700;
    break-after: avoid; 
    page-break-after: avoid; 
}}

h1 {{ 
    font-size: 2.25em; 
    margin-top: 0; 
    margin-bottom: 0.8888889em; 
    line-height: 1.1111111;
}}
h2 {{ 
    font-size: 1.5em; 
    margin-top: 2em; 
    margin-bottom: 1em; 
    line-height: 1.3333333;
}}
h3 {{ 
    font-size: 1.25em; 
    margin-top: 1.6em; 
    margin-bottom: 0.6em; 
    line-height: 1.6;
}}

/* TEXT CONTENT */
p {{ 
    margin-top: 1.25em;
    margin-bottom: 1.25em; 
    break-inside: auto;
    orphans: 3; 
    widows: 3;
}}

/* SEMANTIC WRAPPER */
.semantic-group {{
    break-inside: avoid;
    page-break-inside: avoid;
    margin-bottom: 0; 
}}

hr {{
    border: 0;
    border-top: 1px solid #e2e8f0;
    margin-top: 3em;
    margin-bottom: 3em;
}}

a {{ color: #4f46e5; text-decoration: none; }}

blockquote {{
    break-inside: auto; 
    border-left: 4px solid #6366f1;
    background-color: #f8fafc;
    margin: 1.5em 0;
    padding: 1em 1.5em;
    color: #475569;
    font-style: italic;
}}

table {{
    width: 100%;
    border-collapse: collapse;
    margin: 1.5em 0;
    font-size: 0.9em;
    break-inside: auto; 
}}
th, td {{
    border: 1px solid #cbd5e1;
    padding: 0.6em 0.8em;
    text-align: left;
    vertical-align: top;
}}
th {{
    background-color: #f1f5f9;
    font-weight: 700;
    color: #1e293b;
    border-bottom: 2px solid #94a3b8;
}}
tr:nth-child(even) {{
    background-color: #f8fafc;
}}
tr {{ break-inside: avoid; }}

/* LISTS */
li {{
    break-inside: auto; 
    margin-bottom: 0.25em;
}}
ul, ol {{
    break-inside: auto; 
    margin-bottom: 1em;
    padding-left: 1.5em;
}}

/* CODE BLOCKS */
pre {{
    background-color: #1e293b; 
    color: #f8fafc;
    padding: 1em;
    border-radius: 0.5em;
    overflow-x: hidden;
    white-space: pre-wrap;
    font-family: Consolas, "Courier New", monospace;
    margin-bottom: 1em;
    break-inside: auto;      
}}
pre code {{
    background-color: transparent;
    color: inherit;
    padding: 0;
    border: none;
    font-size: 1em;
}}

:not(pre) > code {{
    font-family: Consolas, "Courier New", monospace;
    background-color: #f1f5f9;
    color: #be185d; 
    padding: 0.2em 0.4em;
    border: 1px solid #e2e8f0;
    border-radius: 0.25em;
    font-size: 0.9em;
}}

.page-break {{
    break-after: page;
    page-break-after: always;
    /* Ensure it has presence */
    display: block;
    height: 1px;
    width: 100%;
    margin: 0;
    visibility: hidden;
}}

img, figure {{
    max-width: 100%;
    break-inside: avoid;
    display: block;
    margin: 1em auto;
}}

body {{
    overflow-wrap: break-word;
    word-wrap: break-word;
}}
"""

app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

@app.get("/")
async def read_index():
    return FileResponse(os.path.join(FRONTEND_DIR, 'index.html'))

@app.get("/script.js")
async def read_script():
    return FileResponse(os.path.join(FRONTEND_DIR, 'script.js'))

class PDFRequest(BaseModel):
    html_content: str
    config: Dict[str, str] = {} 

def preprocess_html(raw_html: str) -> str:
    soup = BeautifulSoup(raw_html, "html.parser")
    BREAK_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'div'] 
    headers = soup.find_all(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
    
    for header in headers:
        if header.parent and 'semantic-group' in header.parent.get('class', []):
            continue
            
        sib = header.find_next_sibling()
        should_group = False
        if sib:
            is_break_tag = sib.name in BREAK_TAGS
            is_page_break = sib.get('class') and 'page-break' in sib.get('class')
            if not is_break_tag and not is_page_break:
                should_group = True
        
        if should_group:
            wrapper = soup.new_tag("div", **{"class": "semantic-group"})
            header.replace_with(wrapper)
            wrapper.append(header)
            wrapper.append(sib)
            
    return str(soup)

@app.post("/generate-pdf")
async def generate_pdf(request: PDFRequest):
    try:
        processed_html = preprocess_html(request.html_content)

        paper_size = request.config.get("paperSize", "A4")
        margin_size = request.config.get("margins", "2cm")
        font_selection = request.config.get("font", "Modern")
        background_color = request.config.get("backgroundColor", "#ffffff")
        
        # New Settings
        font_size = request.config.get("fontSize", "12pt")
        line_height = request.config.get("lineHeight", "1.5")

        font_map = {
            "Modern": 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Liberation Sans", Arial, sans-serif',
            "Helvetica": 'Helvetica, Arial, "Liberation Sans", sans-serif',
            "Classic": '"Times New Roman", Times, "Liberation Serif", Georgia, serif',
            "Georgia": 'Georgia, "Times New Roman", Times, serif',
            "Garamond": '"Garamond", "Georgia", "Times New Roman", serif',
            "Technical": '"Courier New", Courier, "Liberation Mono", monospace'
        }
        
        if font_selection in font_map:
            font_family = font_map[font_selection]
        else:
            font_family = f'"{font_selection}", sans-serif'

        formatted_css = PDF_STYLESHEET_TEMPLATE.format(
            paper_size=paper_size,
            margin_size=margin_size,
            font_family=font_family,
            background_color=background_color,
            font_size=font_size,
            line_height=line_height
        )
        
        pdf_css = CSS(string=formatted_css)

        full_html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
        </head>
        <body>
            {processed_html} 
        </body>
        </html>
        """

        pdf_bytes = HTML(string=full_html).write_pdf(stylesheets=[pdf_css])
        
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=output.pdf"}
        )
    except Exception as e:
        print(f"Error generating PDF: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

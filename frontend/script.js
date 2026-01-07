const preview = document.getElementById('preview');
const downloadBtn = document.getElementById('downloadBtn');

// --- EasyMDE Initialization ---
const easyMDE = new EasyMDE({
    element: document.getElementById('editor'),
    spellChecker: false,
    autosave: {
        enabled: true,
        uniqueId: "markdown-pdf-autosave",
        delay: 1000,
    },
    toolbar: [
        'bold', 'italic', 'strikethrough', '|',
        'heading-1', 'heading-2', 'heading-3', '|', 
        'code', 'quote', 'unordered-list', 'ordered-list', '|', 
        'link', 'image', 'table', '|', 
        'horizontal-rule', 'clean-block'
    ],
    status: false, // hide status bar for cleaner UI
    placeholder: "# Start typing your masterpiece...",
});

// Mobile Tabs Logic
const tabWrite = document.getElementById('tabWrite');
const tabPreview = document.getElementById('tabPreview');
const editorPane = document.getElementById('editorPane');
const previewPane = document.getElementById('previewPane');

function switchTab(mode) {
    if (mode === 'write') {
        editorPane.classList.remove('hidden');
        previewPane.classList.add('hidden');
        previewPane.classList.remove('flex'); // Explicitly remove flex to hide
        
        // Active State: White bg, Shadow, Indigo Text
        tabWrite.className = "px-3 py-1 text-xs font-semibold rounded-md bg-white text-indigo-600 shadow-sm transition-all";
        // Inactive State: Slate Text
        tabPreview.className = "px-3 py-1 text-xs font-semibold rounded-md text-slate-500 hover:text-slate-700 transition-all";
    } else {
        editorPane.classList.add('hidden');
        previewPane.classList.remove('hidden');
        previewPane.classList.add('flex');
        
        // Active State
        tabPreview.className = "px-3 py-1 text-xs font-semibold rounded-md bg-white text-indigo-600 shadow-sm transition-all";
        // Inactive State
        tabWrite.className = "px-3 py-1 text-xs font-semibold rounded-md text-slate-500 hover:text-slate-700 transition-all";
    }
}

tabWrite.addEventListener('click', () => switchTab('write'));
tabPreview.addEventListener('click', () => switchTab('preview'));

// Resizable Panels Logic
const resizer = document.getElementById('resizer');
const mainContainer = document.getElementById('mainContainer');
let isResizing = false;

resizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    document.body.style.cursor = 'col-resize';
    resizer.classList.add('bg-indigo-100');
});

document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    
    // Calculate percentage
    const containerWidth = mainContainer.offsetWidth;
    const newLeftWidth = (e.clientX / containerWidth) * 100;
    
    // Limits (10% to 90%)
    if (newLeftWidth > 10 && newLeftWidth < 90) {
        editorPane.style.width = `${newLeftWidth}%`;
        previewPane.style.width = `${100 - newLeftWidth}%`;
    }
});

document.addEventListener('mouseup', () => {
    if (isResizing) {
        isResizing = false;
        document.body.style.cursor = 'default';
        resizer.classList.remove('bg-indigo-100');
    }
});

// Debounce function to limit render frequency
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// --- View Mode State ---
let viewMode = 'continuous'; // Default to Continuous/Scroll as requested
const viewContinuousBtn = document.getElementById('viewContinuousBtn');
const viewPagedBtn = document.getElementById('viewPagedBtn');
const previewElement = document.getElementById('preview');
const pagesContainer = document.getElementById('pagesContainer');
const stagingArea = document.getElementById('stagingArea');

// Toggle Logic
function setViewMode(mode) {
    viewMode = mode;
    
    // Switch DOM State
    if (mode === 'continuous') {
        previewElement.classList.remove('hidden');
        pagesContainer.classList.add('hidden');
        
        viewContinuousBtn.className = "px-3 py-1 text-xs font-semibold rounded-md bg-white text-indigo-600 shadow-sm transition-all flex items-center gap-1.5";
        viewPagedBtn.className = "px-3 py-1 text-xs font-semibold rounded-md text-slate-600 hover:text-slate-900 transition-all flex items-center gap-1.5";
    } else {
        previewElement.classList.add('hidden');
        pagesContainer.classList.remove('hidden');
        pagesContainer.classList.add('flex');
        
        viewPagedBtn.className = "px-3 py-1 text-xs font-semibold rounded-md bg-white text-indigo-600 shadow-sm transition-all flex items-center gap-1.5";
        viewContinuousBtn.className = "px-3 py-1 text-xs font-semibold rounded-md text-slate-600 hover:text-slate-900 transition-all flex items-center gap-1.5";
    }
    
    render(); // Re-render in new mode
}

viewContinuousBtn.addEventListener('click', () => setViewMode('continuous'));
viewPagedBtn.addEventListener('click', () => setViewMode('paged'));
// ... (initial setup call below will need update if it exists)

// --- Config State ---
let config = {
    paperSize: 'A4',
    margins: '2cm',
    font: 'Modern',
    backgroundColor: '#ffffff'
};

// Render Markdown to HTML
function render() {
    const markdown = easyMDE.value();
    const html = marked.parse(markdown);
    
    // In Continuous Mode: Just dump HTML
    if (viewMode === 'continuous') {
        previewElement.innerHTML = html;
        if (window.hljs) previewElement.querySelectorAll('pre code').forEach((block) => hljs.highlightElement(block));
    } else {
        // In Paged Mode: Run Pagination Logic
        // We use a slight debounce for pagination as it is expensive
        // But for typing responsiveness, we might need a mix.
        // For now, run directly to ensure sync.
        renderPaged(html);
    }
    
    // Apply Styles (to both continuous and pages)
    updatePreviewStyles();
}

// Pagination Logic
function renderPaged(html) {
    pagesContainer.innerHTML = '';
    
    // 1. Render to Staging to measure heights
    stagingArea.innerHTML = html;
    
    // 2. Semantic Wrapping (Match Backend Logic - Refined Header Unit)
    // Strictly groups Header + First Immediate Sibling ONLY.
    const headers = stagingArea.querySelectorAll('h1, h2, h3, h4, h5, h6');
    const BREAK_TAGS = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'DIV'];

    headers.forEach(header => {
        // Skip if already inside a group (mutation safety)
        if (header.parentElement.classList.contains('semantic-group')) return;

        const next = header.nextElementSibling;
        let shouldGroup = false;

        if (next) {
            const isBreakTag = BREAK_TAGS.includes(next.tagName);
            const isPageBreak = next.classList.contains('page-break');
            
            if (!isBreakTag && !isPageBreak) {
                shouldGroup = true;
            }
        }

        if (shouldGroup) {
            const wrapper = document.createElement('div');
            wrapper.className = 'semantic-group';
            
            // Insert wrapper before header
            header.parentNode.insertBefore(wrapper, header);
            
            // Move header and sibling into wrapper
            wrapper.appendChild(header);
            wrapper.appendChild(next);
        }
    });
    
    // 3. Syntax Highlight Staging (so we measure code blocks correctly)
    if (window.hljs) stagingArea.querySelectorAll('pre code').forEach((block) => hljs.highlightElement(block));

    // 4. Constants
    const mmToPx = 3.7795275591; // 1mm = ~3.78px
    const pageHeightMm = (config.paperSize === 'A4') ? 297 : 279.4;
    const pageWidthMm = (config.paperSize === 'A4') ? 210 : 215.9;
    
    // Parse margins (assume "Xcm")
    const marginCm = parseFloat(config.margins) || 2;
    const marginMm = marginCm * 10;
    
    // Calculate content area height in pixels
    // printable height = total height - (top + bottom padding)
    const pageTotalHeightPx = pageHeightMm * mmToPx;
    const verticalPaddingPx = (marginMm * 2) * mmToPx;
    const contentHeightLimit = pageTotalHeightPx - verticalPaddingPx - 10; // -10px buffer
    
    // 4. Create First Sheet
    let currentSheet = createSheet();
    let currentHeight = 0;
    
    // 5. Iterate Blocks
    const children = Array.from(stagingArea.children);
    
    children.forEach(child => {
        // Handle Manual Page Break
        if (child.classList.contains('page-break') || child.querySelector('.page-break')) {
            currentSheet = createSheet();
            currentHeight = 0;
            return;
        }

        // Calculate Outer Height (Height + Margins)
        const style = window.getComputedStyle(child);
        const marginTop = parseFloat(style.marginTop) || 0;
        const marginBottom = parseFloat(style.marginBottom) || 0;
        
        // Use getBoundingClientRect for sub-pixel precision on height
        const rect = child.getBoundingClientRect();
        const totalHeight = rect.height + marginTop + marginBottom;
        
        // Check fit
        // Optimization: If it's a huge single element (larger than page), 
        // we force it to start on a new page (if not already) and let it clip/scroll
        // or rely on CSS break-inside: auto (which we can't fully simulate in JS without splitting nodes)
        
        // If it fits:
        if (currentHeight + totalHeight <= contentHeightLimit) {
             // Append
             const clone = child.cloneNode(true);
             currentSheet.appendChild(clone);
             currentHeight += totalHeight;
        } 
        // If it doesn't fit:
        else {
            // If current page is empty, it MUST go here (even if it mistakenly overflows)
            // Otherwise, start new page
            if (currentHeight > 0) {
                currentSheet = createSheet();
                currentHeight = 0;
            }
            
            const clone = child.cloneNode(true);
            currentSheet.appendChild(clone);
            currentHeight += totalHeight;
        }
    });
}

function createSheet() {
    const sheet = document.createElement('div');
    sheet.className = 'sheet prose prose-slate max-w-none prose-headings:font-semibold prose-a:text-indigo-600 hover:prose-a:text-indigo-500 transition-all';
    
    // Apply current config styles to match continuous
    // Dimensions are handled via style, matching config
    // updatePreviewStyles will apply fonts/padding to ALL .sheet classes
    
    pagesContainer.appendChild(sheet);
    return sheet;
}

// Initial View Mode Setup
setViewMode('continuous'); 

// Link EasyMDE to Render
easyMDE.codemirror.on("change", () => {
    // Save to local storage (redundant with autosave but safe)
    // localStorage.setItem('markdown-content', easyMDE.value()); 
    // EasyMDE handles autosave if uniqueId is set.
    
    // De-bounce render
    debouncedRender();
});

// Create debounced render function
const debouncedRender = debounce(render, 100);

// Sync Scrolling (EasyMDE uses CodeMirror)
const previewContainer = document.getElementById('previewContainer');

// We need to attach scroll listener to the CodeMirror scroll element
// EasyMDE exposes .codemirror instance
// Sync Scrolling REMOVED per user request
// easyMDE.codemirror.on("scroll", (cm) => { ... });


// Handle Page Break Insertion
document.getElementById('pageBreakBtn').addEventListener('click', () => {
    const marker = '\n<div class="page-break"></div>\n';
    
    // Use EasyMDE API
    const doc = easyMDE.codemirror.getDoc();
    const cursor = doc.getCursor();
    doc.replaceRange(marker, cursor);
    
    // Trigger render manually if needed (change event should handle it)
});

// --- Settings State ---
// (Already defined above at line 117, so we don't redeclare 'config')
// We just need the DOM elements and logic below.

// --- Modal Elements ---
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettings = document.getElementById('closeSettings');
const cancelSettings = document.getElementById('cancelSettings');
const saveSettings = document.getElementById('saveSettings');
const marginSelect = document.getElementById('marginSelect');
const fontSelect = document.getElementById('fontSelect');
const bgColorInput = document.getElementById('bgColorInput');

// --- Input Helpers ---
function setActive(selector, value) {
    document.querySelectorAll(selector).forEach(btn => {
        if (btn.dataset.value === value) {
            btn.classList.add('border-indigo-600', 'text-indigo-700', 'bg-indigo-50');
            btn.classList.remove('border-slate-200', 'text-slate-600');
        } else {
            btn.classList.remove('border-indigo-600', 'text-indigo-700', 'bg-indigo-50');
            btn.classList.add('border-slate-200', 'text-slate-600');
        }
    });
}

function setActiveColor(value) {
    document.querySelectorAll('.color-preset').forEach(btn => {
        if (btn.dataset.value === value) {
            btn.classList.add('ring-2', 'ring-offset-2', 'ring-indigo-500');
        } else {
            btn.classList.remove('ring-2', 'ring-offset-2', 'ring-indigo-500');
        }
    });
}

// Open Modal
settingsBtn.addEventListener('click', () => {
    // Sync UI with current config
    setActive('.setting-opt-paper', config.paperSize);
    marginSelect.value = config.margins;
    fontSelect.value = config.font;
    bgColorInput.value = config.backgroundColor;
    setActiveColor(config.backgroundColor);
    
    settingsModal.classList.remove('hidden');
});

// Close Modal
function close() { settingsModal.classList.add('hidden'); }
closeSettings.addEventListener('click', close);
cancelSettings.addEventListener('click', close);
settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) close();
});

// Selection Logic
document.querySelectorAll('.setting-opt-paper').forEach(btn => {
    btn.addEventListener('click', () => setActive('.setting-opt-paper', btn.dataset.value));
});

// Color Presets
document.querySelectorAll('.color-preset').forEach(btn => {
    btn.addEventListener('click', () => {
        const color = btn.dataset.value;
        bgColorInput.value = color; // Sync color picker
        setActiveColor(color);
    });
});
// Sync custom color input with presets highlighting? 
// If user picks custom, we just clear preset rings if it doesn't match.
bgColorInput.addEventListener('input', (e) => {
    setActiveColor(e.target.value); 
});


// --- Local Fonts Logic ---
const addLocalFontsBtn = document.getElementById('addLocalFontsBtn');

addLocalFontsBtn.addEventListener('click', async () => {
    // Feature Detection
    if (!window.queryLocalFonts) {
        alert('Your browser does not support the Local Fonts Access API (Chrome/Edge/Opera only). \n\nClick "OK" to enter a font name manually.');
        const manualFont = prompt("Enter the exact name of the font (e.g., 'Verdana' or 'Comic Sans MS'):");
        if (manualFont) {
            addCustomFontOption(manualFont);
        }
        return;
    }

    try {
        const fonts = await window.queryLocalFonts();
        
        // Filter unique families
        const families = new Set();
        fonts.forEach(f => families.add(f.family));
        const sortedFamilies = Array.from(families).sort();

        // Add to Select
        let localGroup = document.getElementById('optgroup-local');
        if (!localGroup) {
            localGroup = document.createElement('optgroup');
            localGroup.id = 'optgroup-local';
            localGroup.label = 'Local System Fonts';
            fontSelect.appendChild(localGroup);
        }
        
        // Clear previous autogenerated options in this group to prevent dupes if clicked twice
        localGroup.innerHTML = '';

        sortedFamilies.forEach(family => {
            const option = document.createElement('option');
            option.value = family;
            option.textContent = family;
            localGroup.appendChild(option);
        });

        alert(`Successfully loaded ${sortedFamilies.length} local fonts! Select one from the list.`);
        
    } catch (err) {
        console.error(err);
        // Browsers throw if user denies permission
        alert(`Could not access local fonts: ${err.message}`);
    }
});

function addCustomFontOption(fontName) {
    let customGroup = document.getElementById('optgroup-custom');
    if (!customGroup) {
        customGroup = document.createElement('optgroup');
        customGroup.id = 'optgroup-custom';
        customGroup.label = 'Custom Fonts';
        fontSelect.appendChild(customGroup);
    }
    const option = document.createElement('option');
    option.value = fontName;
    option.textContent = fontName;
    option.selected = true; // Auto-select
    customGroup.appendChild(option);
    
    // Trigger update
    fontSelect.dispatchEvent(new Event('change'));
}


// Save Settings
saveSettings.addEventListener('click', () => {
    // Read values
    const newPaper = document.querySelector('.setting-opt-paper.border-indigo-600').dataset.value;
    const newMargins = marginSelect.value;
    const newFont = fontSelect.value;
    const newBg = bgColorInput.value;
    
    // Update Global Config
    config.paperSize = newPaper;
    config.margins = newMargins;
    config.font = newFont;
    config.backgroundColor = newBg;
    
    updatePreviewStyles();
    close();
});

// Update Preview Styles
function updatePreviewStyles() {
    // Target both View Modes: Preview element, Sheets, and Staging
    // We update everything to keep them in sync
    const targets = [previewElement, ...document.querySelectorAll('.sheet'), stagingArea];
    
    // 1. Font Family
    // Map short codes to stacks (Mirroring backend map)
    const fontMap = {
        'Modern': 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Liberation Sans", Arial, sans-serif',
        'Helvetica': 'Helvetica, Arial, "Liberation Sans", sans-serif',
        'Classic': '"Times New Roman", Times, "Liberation Serif", Georgia, serif',
        'Georgia': 'Georgia, "Times New Roman", Times, serif',
        'Garamond': '"Garamond", "Georgia", "Times New Roman", serif',
        'Technical': '"Courier New", Courier, "Liberation Mono", monospace'
    };
    
    // Use the map if it exists, otherwise use the font name directly (Custom/Local font)
    const fontFamilyStack = fontMap[config.font] || `"${config.font}", sans-serif`;
    
    targets.forEach(el => {
        if (!el) return; // Guard clause
        
        el.style.fontFamily = fontFamilyStack;
        el.style.padding = config.margins;
        
        // Background - Apply to sheets and continuous preview
        // Staging area doesn't need bg but won't hurt
        el.style.backgroundColor = config.backgroundColor;
        
        // Dimensions (Dynamic Lookup)
        const dims = paperDimensions[config.paperSize] || paperDimensions['A4'];
        
        el.style.width = `${dims.width}px`;
        el.style.padding = config.margins;
        el.style.backgroundColor = config.backgroundColor;

        if (el.id === 'preview') {
            // Scroll View: Min-height Only
            el.style.minHeight = `${dims.height}px`;
            el.style.height = 'auto'; 
        } else {
            // Page View: Fixed Height
            el.style.minHeight = `${dims.height}px`; // Guard
            el.style.height = `${dims.height}px`;
        }
    });
    
    // Visual feedback helper
    previewElement.style.transition = 'width 0.3s ease, padding 0.3s ease, background-color 0.3s ease';
}

// --- Deprecated Toolbar Logic ---
// Removed (superseded by EasyMDE)


function createSheet() {
    const sheet = document.createElement('div');
    // REMOVED 'prose' classes to ensure strict 1:1 parity with backend CSS
    sheet.className = 'sheet relative bg-white shadow-sm ring-1 ring-slate-200 mx-auto overflow-hidden';
    
    pagesContainer.appendChild(sheet);
    return sheet;
}


// Handle PDF Download
// Handle PDF Download
downloadBtn.addEventListener('click', async () => {
    const originalText = downloadBtn.innerHTML;
    downloadBtn.disabled = true;
    downloadBtn.innerHTML = `
        <i class="fa-solid fa-circle-notch fa-spin"></i> Converting...
    `;

    try {
        // CRITICAL FIX: Generate FRESH HTML from the editor content.
        // Do NOT use preview.innerHTML because:
        // 1. It might be stale (due to debounce).
        // 2. It isn't updated in 'Paged Mode' (viewMode === 'paged').
        
        const freshMarkdown = easyMDE.value();
        const rawHtml = marked.parse(freshMarkdown);
        
        // Enhance HTML with Syntax Highlighting (manually, since it usually runs on DOM)
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = rawHtml;
        
        if (window.hljs) {
            tempDiv.querySelectorAll('pre code').forEach((block) => hljs.highlightElement(block));
        }

        const finalHtml = tempDiv.innerHTML;

        // Send JSON payload with content and config
        const response = await fetch('http://localhost:8000/generate-pdf', {
            method: 'POST',
            body: JSON.stringify({
                html_content: finalHtml,
                config: config
            }),
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error('Generation failed');

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'document.pdf';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

    } catch (error) {
        console.error('Error:', error);
        alert('Failed to generate PDF. Make sure the backend is running!');
    } finally {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = 'Download <i class="fa-solid fa-download"></i>';
    }
});

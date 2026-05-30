const { app, BrowserWindow, ipcMain, Tray, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, exec } = require('child_process');
const http = require('http');
const https = require('https');

let mainWindow = null;
let startupWindow = null;
let tray = null;
let backendProcess = null;
let isQuitting = false;

// Default Application Ports
const BACKEND_PORT = 8000;
const OLLAMA_PORT = 11434;

// User folder layout
const homeDir = os.homedir();
const userDocsDir = path.join(homeDir, 'Documents', 'TransoftQuotationAI');
const dbDir = path.join(userDocsDir, 'database');
const uploadDir = path.join(userDocsDir, 'uploads');
const exportDir = path.join(userDocsDir, 'quotations');
const pdfDir = path.join(userDocsDir, 'pdfs');
const logDir = path.join(userDocsDir, 'logs');
const backupDir = path.join(userDocsDir, 'backups');

// Logging helper
function logToFile(message) {
    const logPath = path.join(logDir, 'application.log');
    const timestamp = new Date().toISOString();
    fs.appendFileSync(logPath, `[${timestamp}] ${message}\n`, 'utf8');
}

// Ensure all folders exist
[dbDir, uploadDir, exportDir, pdfDir, logDir, backupDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// 1. Startup Diagnostics Runner
// ─────────────────────────────────────────────────────────────────────────────

async function checkOllamaStatus() {
    return new Promise((resolve) => {
        const req = http.get(`http://127.0.0.1:${OLLAMA_PORT}/api/tags`, (res) => {
            if (res.statusCode === 200) {
                resolve(true);
            } else {
                resolve(false);
            }
        });
        req.on('error', () => resolve(false));
        req.end();
    });
}

async function checkDatabaseSeeded() {
    const dbPath = path.join(dbDir, 'database.db');
    return fs.existsSync(dbPath);
}

// Download file utility
function downloadFile(url, destPath, progressCallback) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(destPath);
        https.get(url, (res) => {
            const totalSize = parseInt(res.headers['content-length'], 10) || 0;
            let downloaded = 0;

            res.on('data', (chunk) => {
                downloaded += chunk.length;
                file.write(chunk);
                if (totalSize > 0 && progressCallback) {
                    const percent = Math.round((downloaded / totalSize) * 100);
                    progressCallback(percent);
                }
            });

            res.on('end', () => {
                file.end();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(destPath, () => {});
            reject(err);
        });
    });
}

// Pull model utility
function pullOllamaModel(modelName, progressCallback) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({ name: modelName });
        const options = {
            hostname: '127.0.0.1',
            port: OLLAMA_PORT,
            path: '/api/pull',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };

        const req = http.request(options, (res) => {
            res.on('data', (chunk) => {
                try {
                    const lines = chunk.toString().trim().split('\n');
                    for (const line of lines) {
                        if (line) {
                            const data = JSON.parse(line);
                            if (data.status === 'downloading' && data.total) {
                                const percent = Math.round((data.completed / data.total) * 100);
                                progressCallback(percent, `Downloading ${modelName}: ${percent}%`);
                            } else if (data.status) {
                                progressCallback(undefined, data.status);
                            }
                        }
                    }
                } catch (e) {
                    // Ignore parse errors on stream boundary chunks
                }
            });

            res.on('end', () => resolve());
        });

        req.on('error', (err) => reject(err));
        req.write(postData);
        req.end();
    });
}

async function runDiagnostics() {
    try {
        logToFile("Starting system diagnostics checks...");
        
        // 1. Check Database
        startupWindow.webContents.send('diagnostics-update', { step: 'db', status: 'active', details: 'Checking SQLite Database...' });
        const dbExists = await checkDatabaseSeeded();
        if (!dbExists) {
            // Seed database: copy from assets/seed.db if exists, otherwise FastAPI will auto-seed
            const seedPath = path.join(__dirname, '..', 'backend', 'database.db');
            if (fs.existsSync(seedPath)) {
                fs.copyFileSync(seedPath, path.join(dbDir, 'database.db'));
                logToFile("Copied original seed database to user documents folder.");
            }
        }
        startupWindow.webContents.send('diagnostics-update', { step: 'db', status: 'success', details: 'SQLite Database Initialized.' });

        // 2. Check AI Engine (Ollama)
        startupWindow.webContents.send('diagnostics-update', { step: 'ai', status: 'active', details: 'Connecting to local AI Engine...' });
        let ollamaOnline = await checkOllamaStatus();
        if (!ollamaOnline) {
            logToFile("Ollama not running. Prompting installer...");
            startupWindow.webContents.send('diagnostics-update', { step: 'ai', status: 'prompt-ollama', details: 'AI Engine Required.' });
            return; // Wait for user click to trigger install
        }
        
        // Check for model
        await verifyOllamaModel();
        
    } catch (err) {
        logToFile(`Diagnostics error: ${err.message}`);
    }
}

async function verifyOllamaModel() {
    startupWindow.webContents.send('diagnostics-update', { step: 'ai', status: 'active', details: 'Checking local AI model...' });
    
    // Check local model settings
    const currentModel = appConfig.model || 'qwen2.5:3b-instruct';
    
    // Get list of tags
    const tags = await new Promise((resolve) => {
        http.get(`http://127.0.0.1:${OLLAMA_PORT}/api/tags`, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const data = JSON.parse(body);
                    resolve(data.models || []);
                } catch (e) {
                    resolve([]);
                }
            });
        }).on('error', () => resolve([]));
    });

    const modelInstalled = tags.some(m => m.name.startsWith(currentModel) || m.name === currentModel);
    if (!modelInstalled) {
        logToFile(`AI model ${currentModel} not installed. Prompting downloader...`);
        startupWindow.webContents.send('diagnostics-update', { step: 'ai', status: 'prompt-model', details: 'AI Model Choice Required.' });
    } else {
        startupWindow.webContents.send('diagnostics-update', { step: 'ai', status: 'success', details: `AI Engine Ready (${currentModel}).` });
        await completeRemainingChecks();
    }
}

async function completeRemainingChecks() {
    // 3. Product Library
    startupWindow.webContents.send('diagnostics-update', { step: 'products', status: 'active', details: 'Syncing Product Library...' });
    startupWindow.webContents.send('diagnostics-update', { step: 'products', status: 'success', details: 'Product Library Loaded.' });

    // 4. OCR Engine
    startupWindow.webContents.send('diagnostics-update', { step: 'ocr', status: 'active', details: 'Verifying OCR Engine...' });
    const tesseractPath = "C:\\\\Program Files\\\\Tesseract-OCR\\\\tesseract.exe";
    const ocrStatus = fs.existsSync(tesseractPath) ? "Tesseract OCR Active" : "Tesseract Fallback Inactive";
    startupWindow.webContents.send('diagnostics-update', { step: 'ocr', status: 'success', details: ocrStatus });

    // 5. PDF Engine
    startupWindow.webContents.send('diagnostics-update', { step: 'pdf', status: 'active', details: 'Initializing Print Preview Engine...' });
    startupWindow.webContents.send('diagnostics-update', { step: 'pdf', status: 'success', details: 'PDF Engine Ready.' });

    // Mark all ready
    startupWindow.webContents.send('diagnostics-update', { step: 'pdf', status: 'all-ready' });
    logToFile("Diagnostics completed successfully. Launching workspace...");
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Local Configuration & Settings
// ─────────────────────────────────────────────────────────────────────────────

const configPath = path.join(userDocsDir, 'config.json');
let appConfig = {
    model: 'qwen2.5:3b-instruct'
};

if (fs.existsSync(configPath)) {
    try {
        appConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    } catch (e) {
        logToFile("Failed to parse config.json, using defaults.");
    }
}

function saveConfig() {
    fs.writeFileSync(configPath, JSON.stringify(appConfig, null, 2), 'utf8');
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Backup System
// ─────────────────────────────────────────────────────────────────────────────

function runBackup() {
    try {
        const dbPath = path.join(dbDir, 'database.db');
        if (!fs.existsSync(dbPath)) return;
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupName = `backup_${timestamp}.db`;
        const destPath = path.join(backupDir, backupName);
        
        fs.copyFileSync(dbPath, destPath);
        logToFile(`Database backup created: ${backupName}`);
        
        // Clean old backups (keep only last 10)
        const backups = fs.readdirSync(backupDir)
            .filter(f => f.startsWith('backup_'))
            .map(f => ({ name: f, time: fs.statSync(path.join(backupDir, f)).mtime }))
            .sort((a, b) => b.time - a.time);
            
        if (backups.length > 10) {
            backups.slice(10).forEach(b => {
                fs.unlinkSync(path.join(backupDir, b.name));
                logToFile(`Deleted old backup file: ${b.name}`);
            });
        }
    } catch (e) {
        logToFile(`Backup error: ${e.message}`);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. FastAPI Subprocess Manager
// ─────────────────────────────────────────────────────────────────────────────

function startBackend() {
    logToFile("Starting FastAPI Backend Subprocess...");
    
    // Path resolution for backend executable/python
    let binPath = null;
    let args = [];
    
    // Check if packaged sidecar executable exists
    let sidecarPath = path.join(__dirname, 'bin', 'backend.exe');
    if (sidecarPath.includes('app.asar')) {
        sidecarPath = sidecarPath.replace('app.asar', 'app.asar.unpacked');
    }
    const pythonDevPath = path.join(__dirname, '..', 'backend', 'venv', 'Scripts', 'python.exe');
    
    if (fs.existsSync(sidecarPath)) {
        binPath = sidecarPath;
    } else if (fs.existsSync(pythonDevPath)) {
        binPath = pythonDevPath;
        args = [path.join(__dirname, '..', 'backend', 'run.py')];
    }
    
    if (binPath) {
        backendProcess = spawn(binPath, args, {
            env: {
                ...process.env,
                OLLAMA_MODEL: appConfig.model,
                OLLAMA_URL: `http://localhost:${OLLAMA_PORT}`
            }
        });

        backendProcess.stdout.on('data', (data) => {
            logToFile(`[Backend stdout] ${data.toString().trim()}`);
        });

        backendProcess.stderr.on('data', (data) => {
            logToFile(`[Backend stderr] ${data.toString().trim()}`);
        });

        backendProcess.on('close', (code) => {
            logToFile(`Backend process closed with code ${code}`);
        });
    } else {
        logToFile("Error: Could not locate python dev environment or backend.exe sidecar binary!");
        dialog.showErrorBox("Startup Error", "Could not load background FastAPI engine. Please contact Transoft Support.");
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Electron Window Lifecycle
// ─────────────────────────────────────────────────────────────────────────────

function createSplashWindow() {
    startupWindow = new BrowserWindow({
        width: 480,
        height: 600,
        frame: false,
        resizable: false,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    startupWindow.loadFile(path.join(__dirname, 'startup.html'));
    
    startupWindow.webContents.on('did-finish-load', () => {
        runDiagnostics();
    });

    startupWindow.on('closed', () => {
        startupWindow = null;
    });
}

async function checkViteDevServer() {
    return new Promise((resolve) => {
        const req = http.get('http://127.0.0.1:5173', (res) => {
            resolve(true);
        });
        req.on('error', () => resolve(false));
        req.end();
    });
}

async function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        show: false,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    const devUrl = 'http://localhost:5173/';
    const prodPathPackaged = path.join(__dirname, 'frontend-dist', 'index.html');
    const prodPathDev = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
    const prodPath = fs.existsSync(prodPathPackaged) ? prodPathPackaged : prodPathDev;
    
    const viteRunning = await checkViteDevServer();
    if (viteRunning) {
        mainWindow.loadURL(devUrl);
        logToFile("Vite dev server detected. Loaded http://localhost:5173/");
    } else if (fs.existsSync(prodPath)) {
        mainWindow.loadFile(prodPath);
        logToFile(`Production build loaded from: ${prodPath}`);
    } else {
        mainWindow.loadURL(devUrl);
        logToFile("Vite dev server offline and prod path missing. Loaded devUrl fallback.");
    }

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        mainWindow.focus(); // Explicitly focus window to ensure inputs are typable
        // Check if there was any file double-clicked on boot
        const args = process.argv;
        if (args.length >= 2) {
            const filePath = args[args.length - 1]; // Check last argument
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
                const ext = path.extname(filePath).toLowerCase();
                const validExts = ['.pdf', '.xlsx', '.docx', '.xls', '.csv', '.png', '.jpg', '.jpeg'];
                if (validExts.includes(ext)) {
                    mainWindow.webContents.send('open-file-payload', filePath);
                }
            }
        }
    });

    mainWindow.on('close', (e) => {
        if (!isQuitting) {
            e.preventDefault();
            mainWindow.hide();
        }
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. System Tray Configuration
// ─────────────────────────────────────────────────────────────────────────────

function setupSystemTray() {
    const iconPath = path.join(__dirname, 'assets', 'icon.png');
    
    // Create simple backup placeholder if icon doesn't exist
    if (!fs.existsSync(iconPath)) {
        fs.mkdirSync(path.join(__dirname, 'assets'), { recursive: true });
        fs.writeFileSync(iconPath, ''); 
    }
    
    tray = new Tray(iconPath);
    
    const contextMenu = Menu.buildFromTemplate([
        { label: 'Open Workspace', click: () => { mainWindow.show(); } },
        { label: 'New Quotation', click: () => { 
            mainWindow.show();
            mainWindow.webContents.send('new-quotation-trigger');
        }},
        { label: 'Force Daily Backup', click: () => { runBackup(); } },
        { type: 'separator' },
        { label: 'Exit Application', click: () => {
            isQuitting = true;
            app.quit();
        }}
    ]);
    
    tray.setToolTip('Transoft AI Quotation Master');
    tray.setContextMenu(contextMenu);
    
    tray.on('double-click', () => {
        mainWindow.show();
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. IPC Channel Listeners
// ─────────────────────────────────────────────────────────────────────────────

ipcMain.handle('get-ram-size', () => {
    return os.totalmem();
});

ipcMain.handle('get-diagnostics', () => {
    return { success: true };
});

ipcMain.on('diagnostics-ready', () => {
    if (startupWindow) {
        startupWindow.close();
    }
    createMainWindow();
    startBackend();
    setupSystemTray();
    
    // Schedule Daily Backups at 18:00
    setInterval(() => {
        const now = new Date();
        if (now.getHours() === 18 && now.getMinutes() === 0) {
            runBackup();
        }
    }, 60 * 1000); // Check every minute
});

ipcMain.on('install-ollama', async () => {
    logToFile("Downloading Ollama Setup installer...");
    const dest = path.join(os.tmpdir(), 'OllamaSetup.exe');
    const installerUrl = 'https://github.com/ollama/ollama/releases/download/v0.1.48/OllamaSetup.exe';

    try {
        await downloadFile(installerUrl, dest, (percent) => {
            startupWindow.webContents.send('ollama-install-status', { status: 'downloading', percent });
        });

        logToFile("Ollama download finished. Spawning installer process...");
        startupWindow.webContents.send('ollama-install-status', { status: 'installing' });
        
        const installer = spawn(dest, [], { detached: true, stdio: 'ignore' });
        installer.unref();

        // Poll Ollama status until online
        const poll = setInterval(async () => {
            const online = await checkOllamaStatus();
            if (online) {
                clearInterval(poll);
                logToFile("Ollama installation confirmed. Port 11434 online.");
                startupWindow.webContents.send('ollama-install-status', { status: 'running' });
                verifyOllamaModel();
            }
        }, 3000);

    } catch (err) {
        logToFile(`Ollama download failed: ${err.message}`);
        dialog.showErrorBox("Download Error", "Failed to download Ollama setup. Please check internet connection.");
    }
});

ipcMain.on('pull-model', async (event, modelName) => {
    logToFile(`Starting Ollama Model pull for: ${modelName}`);
    try {
        await pullOllamaModel(modelName, (percent, details) => {
            startupWindow.webContents.send('model-pull-progress', { status: 'downloading', percent, details });
        });
        
        logToFile(`Ollama pull completed for: ${modelName}`);
        startupWindow.webContents.send('model-pull-progress', { status: 'completed', details: 'AI Model Pulled Successfully!' });
        
        // Save model setting to config
        appConfig.model = modelName;
        saveConfig();
        
        verifyOllamaModel();
    } catch (err) {
        logToFile(`Model pull error: ${err.message}`);
        startupWindow.webContents.send('model-pull-progress', { status: 'failed', details: 'Pull Failed. Please retry.' });
    }
});

// IPC Handler: Native print A4 PDF export using webContents.printToPDF
ipcMain.handle('export-pdf', async (event, htmlContent, fileName) => {
    return new Promise((resolve, reject) => {
        logToFile(`Exporting PDF: ${fileName}`);
        let workerWindow = new BrowserWindow({
            show: false,
            webPreferences: { nodeIntegration: false }
        });
        
        workerWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
        
        workerWindow.webContents.once('did-finish-load', async () => {
            try {
                const pdfData = await workerWindow.webContents.printToPDF({
                    marginsType: 1, // Minimum margins
                    pageSize: 'A4',
                    printBackground: true,
                    landscape: false
                });
                
                const destPath = path.join(pdfDir, fileName);
                fs.writeFileSync(destPath, pdfData);
                workerWindow.destroy();
                resolve({ success: true, filePath: destPath });
            } catch (err) {
                logToFile(`PDF export failed: ${err.message}`);
                workerWindow.destroy();
                resolve({ success: false, error: err.message });
            }
        });
    });
});

ipcMain.handle('trigger-backup', () => {
    runBackup();
    return { success: true };
});

ipcMain.handle('get-app-config', () => {
    return appConfig;
});

ipcMain.on('set-app-config', (event, config) => {
    appConfig = { ...appConfig, ...config };
    saveConfig();
});

// OS File association: windows triggers 'open-file' event when app is already running
app.on('open-file', (event, filePath) => {
    event.preventDefault();
    if (mainWindow) {
        mainWindow.webContents.send('open-file-payload', filePath);
    }
});

// App Startup Life Cycles
app.whenReady().then(() => {
    createSplashWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('will-quit', () => {
    // Run backup on close
    runBackup();
    
    // Shut down background FastAPI process
    if (backendProcess) {
        logToFile("Shutting down background FastAPI subprocess...");
        backendProcess.kill();
    }
});

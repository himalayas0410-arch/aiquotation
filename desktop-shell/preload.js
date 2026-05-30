const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
    // RAM detection
    getRAMSize: () => ipcRenderer.invoke('get-ram-size'),

    // Ollama installation & download
    installOllama: () => ipcRenderer.send('install-ollama'),
    onOllamaInstallStatus: (callback) => ipcRenderer.on('ollama-install-status', (event, data) => callback(data)),

    // Model management
    pullModel: (modelName) => ipcRenderer.send('pull-model', modelName),
    onModelPullProgress: (callback) => ipcRenderer.on('model-pull-progress', (event, data) => callback(data)),

    // Diagnostics / Setup status
    getDiagnostics: () => ipcRenderer.invoke('get-diagnostics'),
    onDiagnosticsUpdate: (callback) => ipcRenderer.on('diagnostics-update', (event, data) => callback(data)),
    signalReady: () => ipcRenderer.send('diagnostics-ready'),

    // File Associations & double-click file open
    onFileOpen: (callback) => ipcRenderer.on('open-file-payload', (event, data) => callback(data)),

    // Tray/Menu new quotation trigger
    onNewQuotation: (callback) => ipcRenderer.on('new-quotation-trigger', (event, data) => callback()),

    // Native PDF Export
    exportPdf: (htmlContent, fileName) => ipcRenderer.invoke('export-pdf', htmlContent, fileName),

    // Local Backups
    triggerBackup: () => ipcRenderer.invoke('trigger-backup'),
    
    // Check local settings
    getAppConfig: () => ipcRenderer.invoke('get-app-config'),
    setAppConfig: (config) => ipcRenderer.send('set-app-config', config)
});

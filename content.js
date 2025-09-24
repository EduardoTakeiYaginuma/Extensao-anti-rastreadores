// Injetar script de detecção na página
function injectDetector() {
    try {
        const script = document.createElement('script');
        script.src = browser.runtime.getURL('detector.js');
        script.onload = function() {
            this.remove();
        };
        (document.head || document.documentElement).appendChild(script);
    } catch (error) {
        console.error('Erro ao injetar detector:', error);
    }
}

// Injetar imediatamente se o DOM já existe, senão aguardar
if (document.head || document.documentElement) {
    injectDetector();
} else {
    const observer = new MutationObserver(function(mutations) {
        if (document.head || document.documentElement) {
            injectDetector();
            observer.disconnect();
        }
    });
    observer.observe(document, { childList: true, subtree: true });
}

// Análise de armazenamento local expandida
function analisarArmazenamento() {
    try {
        const localStorageData = {};
        const sessionStorageData = {};
        
        // Analisar localStorage
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            const value = localStorage.getItem(key);
            localStorageData[key] = {
                size: value ? value.length : 0,
                type: typeof value,
                isEncoded: value && (value.includes('%') || value.includes('base64'))
            };
        }
        
        // Analisar sessionStorage
        for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            const value = sessionStorage.getItem(key);
            sessionStorageData[key] = {
                size: value ? value.length : 0,
                type: typeof value,
                isEncoded: value && (value.includes('%') || value.includes('base64'))
            };
        }
        
        // Calcular estatísticas
        const localStorageSize = Object.values(localStorageData)
            .reduce((total, item) => total + item.size, 0);
        const sessionStorageSize = Object.values(sessionStorageData)
            .reduce((total, item) => total + item.size, 0);
        
        const storageAnalysis = {
            localStorageCount: Object.keys(localStorageData).length,
            sessionStorageCount: Object.keys(sessionStorageData).length,
            localStorageSize: localStorageSize,
            sessionStorageSize: sessionStorageSize,
            localStorageData: localStorageData,
            sessionStorageData: sessionStorageData,
            lastAnalyzed: Date.now()
        };
        
        // Detectar dados suspeitos
        const suspiciousPatterns = [
            'fingerprint', 'tracking', 'analytics', 'beacon',
            'userid', 'sessionid', 'visitor', 'uuid'
        ];
        
        storageAnalysis.suspiciousEntries = [];
        
        [...Object.keys(localStorageData), ...Object.keys(sessionStorageData)]
            .forEach(key => {
                const lowerKey = key.toLowerCase();
                if (suspiciousPatterns.some(pattern => lowerKey.includes(pattern))) {
                    storageAnalysis.suspiciousEntries.push(key);
                }
            });
        
        // Enviar para background
        browser.runtime.sendMessage({
            type: 'STORAGE_ANALYSIS',
            data: storageAnalysis
        });
        
        // Salvar localmente também
        browser.storage.local.set({ storageAnalysis });
        
    } catch (error) {
        console.error('Erro na análise de armazenamento:', error);
    }
}

// Detectar IndexedDB e WebSQL
function detectarBancosLocais() {
    try {
        const databases = {
            indexedDB: !!window.indexedDB,
            webSQL: !!window.openDatabase,
            websql_databases: []
        };
        
        // Tentar detectar bancos IndexedDB
        if (window.indexedDB && window.indexedDB.databases) {
            window.indexedDB.databases().then(dbs => {
                databases.indexedDB_databases = dbs.map(db => ({
                    name: db.name,
                    version: db.version
                }));
                
                browser.storage.local.set({ localDatabases: databases });
            }).catch(error => {
                console.warn('Erro ao detectar IndexedDB:', error);
            });
        }
        
        browser.storage.local.set({ localDatabases: databases });
        
    } catch (error) {
        console.error('Erro na detecção de bancos:', error);
    }
}

// Analisar fontes externas carregadas
function analisarRecursosExternos() {
    try {
        const currentDomain = window.location.hostname;
        const externalResources = {
            scripts: [],
            stylesheets: [],
            images: [],
            iframes: [],
            other: []
        };
        
        // Scripts externos
        document.querySelectorAll('script[src]').forEach(script => {
            try {
                const url = new URL(script.src, window.location.href);
                if (url.hostname !== currentDomain) {
                    externalResources.scripts.push({
                        src: script.src,
                        domain: url.hostname,
                        async: script.async,
                        defer: script.defer
                    });
                }
            } catch (e) {
                // URL inválida
            }
        });
        
        // CSS externos
        document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
            try {
                const url = new URL(link.href, window.location.href);
                if (url.hostname !== currentDomain) {
                    externalResources.stylesheets.push({
                        href: link.href,
                        domain: url.hostname
                    });
                }
            } catch (e) {
                // URL inválida
            }
        });
        
        // Imagens externas
        document.querySelectorAll('img[src]').forEach(img => {
            try {
                const url = new URL(img.src, window.location.href);
                if (url.hostname !== currentDomain) {
                    externalResources.images.push({
                        src: img.src,
                        domain: url.hostname
                    });
                }
            } catch (e) {
                // URL inválida
            }
        });
        
        // iFrames externos
        document.querySelectorAll('iframe[src]').forEach(iframe => {
            try {
                const url = new URL(iframe.src, window.location.href);
                if (url.hostname !== currentDomain) {
                    externalResources.iframes.push({
                        src: iframe.src,
                        domain: url.hostname
                    });
                }
            } catch (e) {
                // URL inválida
            }
        });
        
        browser.storage.local.set({ externalResources });
        
    } catch (error) {
        console.error('Erro na análise de recursos externos:', error);
    }
}

// Listener para mensagens do detector injetado
window.addEventListener('message', function(event) {
    if (event.source !== window) return;
    
    if (event.data.type === 'SECURITY_THREAT') {
        console.log('[AMEAÇA DETECTADA]', event.data);
        
        // Repassar para background script
        browser.runtime.sendMessage({
            type: 'SECURITY_THREAT',
            threat: event.data.threat,
            details: event.data
        });
    }
});

// Monitorar mudanças no armazenamento
let storageCheckInterval;

function iniciarMonitoramentoArmazenamento() {
    analisarArmazenamento();
    detectarBancosLocais();
    analisarRecursosExternos();
    
    // Verificar mudanças a cada 5 segundos
    storageCheckInterval = setInterval(() => {
        analisarArmazenamento();
    }, 5000);
}

// Parar monitoramento quando sair da página
window.addEventListener('beforeunload', function() {
    if (storageCheckInterval) {
        clearInterval(storageCheckInterval);
    }
});

// Aguardar página carregar completamente
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarMonitoramentoArmazenamento);
} else {
    iniciarMonitoramentoArmazenamento();
}

// Executar análise adicional após carregamento completo
window.addEventListener('load', function() {
    setTimeout(() => {
        analisarRecursosExternos();
        detectarBancosLocais();
    }, 1000);
});

console.log('[CONTENT SCRIPT] Sistema de monitoramento de privacidade ativo');

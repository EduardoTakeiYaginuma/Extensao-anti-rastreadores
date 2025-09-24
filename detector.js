// Script injetado na página para detectar ameaças em tempo real
(function() {
    'use strict';
    
    // Detectar Canvas Fingerprinting
    const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;
    const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    
    let canvasFingerprinting = 0;
    
    // Interceptar getImageData
    CanvasRenderingContext2D.prototype.getImageData = function(...args) {
        canvasFingerprinting++;
        console.warn('[CANVAS FINGERPRINTING] getImageData() detectado');
        
        // Notificar content script
        window.postMessage({
            type: 'SECURITY_THREAT',
            threat: 'canvas_fingerprinting',
            method: 'getImageData',
            timestamp: Date.now()
        }, '*');
        
        return originalGetImageData.apply(this, args);
    };
    
    // Interceptar toDataURL
    HTMLCanvasElement.prototype.toDataURL = function(...args) {
        canvasFingerprinting++;
        console.warn('[CANVAS FINGERPRINTING] toDataURL() detectado');
        
        window.postMessage({
            type: 'SECURITY_THREAT',
            threat: 'canvas_fingerprinting',
            method: 'toDataURL',
            timestamp: Date.now()
        }, '*');
        
        return originalToDataURL.apply(this, args);
    };
    
    // Interceptar getContext para canvas
    HTMLCanvasElement.prototype.getContext = function(contextType, ...args) {
        if (contextType === '2d' || contextType === 'webgl' || contextType === 'experimental-webgl') {
            console.info('[CANVAS] Contexto canvas solicitado:', contextType);
        }
        return originalGetContext.apply(this, [contextType, ...args]);
    };
    
    // Detectar modificações em objetos críticos (Hijacking)
    const criticalObjects = {
        'window.XMLHttpRequest': window.XMLHttpRequest,
        'window.fetch': window.fetch,
        'document.cookie': Object.getOwnPropertyDescriptor(Document.prototype, 'cookie'),
        'navigator.userAgent': Object.getOwnPropertyDescriptor(Navigator.prototype, 'userAgent'),
        'window.localStorage': window.localStorage,
        'window.sessionStorage': window.sessionStorage
    };
    
    // Monitorar modificações
    function detectObjectModification() {
        let modificationsDetected = 0;
        
        // Verificar XMLHttpRequest
        if (window.XMLHttpRequest !== criticalObjects['window.XMLHttpRequest']) {
            modificationsDetected++;
            console.warn('[HIJACKING] XMLHttpRequest foi modificado!');
        }
        
        // Verificar fetch
        if (window.fetch !== criticalObjects['window.fetch']) {
            modificationsDetected++;
            console.warn('[HIJACKING] fetch() foi modificado!');
        }
        
        // Verificar localStorage
        if (window.localStorage !== criticalObjects['window.localStorage']) {
            modificationsDetected++;
            console.warn('[HIJACKING] localStorage foi modificado!');
        }
        
        if (modificationsDetected > 0) {
            window.postMessage({
                type: 'SECURITY_THREAT',
                threat: 'hijacking_attempt',
                modifications: modificationsDetected,
                timestamp: Date.now()
            }, '*');
        }
    }
    
    // Verificar modificações periodicamente
    setInterval(detectObjectModification, 2000);
    
    // Detectar tentativas de redirecionamento suspeito
    const originalReplace = window.location.replace;
    const originalAssign = window.location.assign;
    
    window.location.replace = function(url) {
        console.warn('[HIJACKING] Tentativa de redirecionamento via replace():', url);
        window.postMessage({
            type: 'SECURITY_THREAT',
            threat: 'hijacking_attempt',
            method: 'location.replace',
            url: url,
            timestamp: Date.now()
        }, '*');
        return originalReplace.call(this, url);
    };
    
    window.location.assign = function(url) {
        console.warn('[HIJACKING] Tentativa de redirecionamento via assign():', url);
        window.postMessage({
            type: 'SECURITY_THREAT',
            threat: 'hijacking_attempt',
            method: 'location.assign',
            url: url,
            timestamp: Date.now()
        }, '*');
        return originalAssign.call(this, url);
    };
    
    // Detectar JavaScript injetado dinamicamente
    const originalCreateElement = document.createElement;
    document.createElement = function(tagName) {
        const element = originalCreateElement.call(this, tagName);
        
        if (tagName.toLowerCase() === 'script') {
            console.info('[SCRIPT INJECTION] Novo script sendo criado dinamicamente');
            
            // Monitorar quando o script é adicionado
            const originalAppendChild = element.appendChild || function() {};
            element.addEventListener('load', function() {
                if (this.src && !this.src.startsWith(window.location.origin)) {
                    window.postMessage({
                        type: 'SECURITY_THREAT',
                        threat: 'script_injection',
                        src: this.src,
                        timestamp: Date.now()
                    }, '*');
                }
            });
        }
        
        return element;
    };
    
    // Monitorar mudanças no DOM para scripts externos
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType === 1 && node.tagName === 'SCRIPT') {
                    if (node.src && !node.src.startsWith(window.location.origin)) {
                        console.warn('[EXTERNAL SCRIPT] Script externo adicionado:', node.src);
                        window.postMessage({
                            type: 'SECURITY_THREAT',
                            threat: 'external_script',
                            src: node.src,
                            timestamp: Date.now()
                        }, '*');
                    }
                }
            });
        });
    });
    
    observer.observe(document, {
        childList: true,
        subtree: true
    });
    
    console.log('[DETECTOR] Sistema de detecção de ameaças ativo');
    
})();

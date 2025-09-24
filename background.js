// URL da lista de rastreamento EasyList
const EASYLIST_URL = 'https://easylist.to/easylist/easylist.txt';

// Lista manual de domínios de rastreamento por categoria (backup e complemento)
const manualTrackerDatabase = {
  analytics: [
    "google-analytics.com", "googletagmanager.com", "omniture.com", 
    "scorecardresearch.com", "quantserve.com", "chartbeat.com", 
    "kissmetrics.com", "mixpanel.com", "segment.com",
    "hotjar.com", "crazyegg.com", "mouseflow.com", "fullstory.com"
  ],
  advertising: [
    "doubleclick.net", "googleadservices.com", "googlesyndication.com",
    "facebook.com", "facebook.net", "adsystem.com", "amazon-adsystem.com",
    "adscdn.com", "adsafeprotected.com", "moatads.com", "outbrain.com",
    "taboola.com", "criteo.com", "rlcdn.com", "rubiconproject.com"
  ],
  social: [
    "facebook.net", "connect.facebook.net", "twitter.com", "platform.twitter.com",
    "linkedin.com", "platform.linkedin.com", "instagram.com", "youtube.com",
    "pinterest.com", "widgets.pinterest.com", "plus.google.com"
  ],
  fingerprinting: [
    "fingerprintjs.com", "maxmind.com", "device-metrics.com",
    "canvas-fingerprinting.com", "browserleaks.com"
  ],
  malicious: [
    "malware-domain.com", "phishing-site.com", "suspicious-tracker.net"
  ]
};

// Armazenar listas de rastreamento combinadas
let trackerDatabase = { ...manualTrackerDatabase };
let allTrackers = [];
let lastListUpdate = 0;

// Função para baixar e processar EasyList
async function downloadEasyList() {
  try {
    console.log('📥 Baixando EasyList...');
    const response = await fetch(EASYLIST_URL);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const text = await response.text();
    return parseEasyList(text);
  } catch (error) {
    console.error('❌ Erro ao baixar EasyList:', error);
    return [];
  }
}

// Função para processar formato EasyList
function parseEasyList(content) {
  const domains = new Set();
  const lines = content.split('\n');
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Pular comentários e linhas vazias
    if (!trimmed || trimmed.startsWith('!') || trimmed.startsWith('[')) {
      continue;
    }
    
    let domain = '';
    
    // Formato EasyList: ||domain.com^
    if (trimmed.includes('||')) {
      const match = trimmed.match(/\|\|([^\/\^\$\*]+)/);
      if (match) {
        domain = match[1];
      }
    }
    // Formato simples: domain.com
    else if (trimmed.match(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)) {
      domain = trimmed;
    }
    
    // Validar e adicionar domínio
    if (domain && domain.includes('.') && !domain.includes('*') && domain.length > 3) {
      domains.add(domain.toLowerCase());
    }
  }
  
  console.log(`✅ EasyList: ${domains.size} domínios processados`);
  return Array.from(domains);
}

// Função para atualizar lista EasyList
async function updateTrackerLists() {
  const updateInterval = 24 * 60 * 60 * 1000; // 24 horas
  const now = Date.now();
  
  // Verificar se precisa atualizar
  const stored = await browser.storage.local.get(['lastListUpdate']);
  if (stored.lastListUpdate && (now - stored.lastListUpdate) < updateInterval) {
    console.log('📋 EasyList atualizada recentemente, usando cache');
    await loadCachedLists();
    return;
  }
  
  console.log('🔄 Atualizando EasyList...');
  
  // Baixar EasyList
  const easylistDomains = await downloadEasyList();
  
  // Combinar lista baixada com lista manual
  trackerDatabase = { ...manualTrackerDatabase };
  
  // Adicionar domínios do EasyList
  for (const domain of easylistDomains) {
    // Categorizar domínios baseado em heurísticas
    const category = categorizeDomain(domain);
    
    if (!trackerDatabase[category]) {
      trackerDatabase[category] = [];
    }
    
    if (!trackerDatabase[category].includes(domain)) {
      trackerDatabase[category].push(domain);
    }
  }
  
  // Atualizar lista compilada
  allTrackers = [].concat(...Object.values(trackerDatabase));
  
  // Salvar no cache
  await browser.storage.local.set({
    trackerDatabase,
    lastListUpdate: now,
    allTrackers
  });
  
  const totalDomains = allTrackers.length;
  console.log(`✅ EasyList atualizada! Total: ${totalDomains} domínios`);
  
  // Notificar usuário
  browser.notifications.create('lists-updated', {
    type: 'basic',
    iconUrl: 'icon48.png',
    title: 'Anti-Rastreadores',
    message: `EasyList atualizada: ${totalDomains} domínios de rastreamento`
  });
}

// Função para carregar listas do cache
async function loadCachedLists() {
  try {
    const stored = await browser.storage.local.get(['trackerDatabase', 'allTrackers']);
    
    if (stored.trackerDatabase && stored.allTrackers) {
      trackerDatabase = stored.trackerDatabase;
      allTrackers = stored.allTrackers;
      console.log(`📋 Listas carregadas do cache: ${allTrackers.length} domínios`);
    } else {
      // Se não há cache, usar lista manual e tentar atualizar
      allTrackers = [].concat(...Object.values(trackerDatabase));
      updateTrackerLists();
    }
  } catch (error) {
    console.error('❌ Erro ao carregar cache:', error);
    allTrackers = [].concat(...Object.values(trackerDatabase));
  }
}

// Função para categorizar domínios baseado em heurísticas
function categorizeDomain(domain) {
  const lowerDomain = domain.toLowerCase();
  
  // Analytics
  if (lowerDomain.includes('analytic') || lowerDomain.includes('stats') || 
      lowerDomain.includes('metric') || lowerDomain.includes('tracking')) {
    return 'analytics';
  }
  
  // Advertising
  if (lowerDomain.includes('ads') || lowerDomain.includes('doubleclick') || 
      lowerDomain.includes('amazon-adsystem') || lowerDomain.includes('googlesyndication')) {
    return 'advertising';
  }
  
  // Social
  if (lowerDomain.includes('facebook') || lowerDomain.includes('twitter') || 
      lowerDomain.includes('linkedin') || lowerDomain.includes('social')) {
    return 'social';
  }
  
  // Fingerprinting
  if (lowerDomain.includes('fingerprint') || lowerDomain.includes('device') || 
      lowerDomain.includes('browser')) {
    return 'fingerprinting';
  }
  
  // Default para advertising (maioria dos rastreadores)
  return 'advertising';
}

// Estatísticas da sessão
let sessionStats = {
  blocked: 0,
  requests: 0,
  trackersByCategory: {},
  cookieSyncDetected: 0,
  canvasFingerprinting: 0,
  hijackingAttempts: 0,
  startTime: Date.now()
};

// Inicializar estatísticas por categoria
Object.keys(trackerDatabase).forEach(category => {
  sessionStats.trackersByCategory[category] = 0;
});

// Intercepta e bloqueia rastreadores
browser.webRequest.onBeforeRequest.addListener(
  function(details) {
    sessionStats.requests++;
    
    const url = new URL(details.url);
    const domain = url.hostname;
    
    // Verificar se é um rastreador conhecido
    for (let [category, trackers] of Object.entries(trackerDatabase)) {
      for (let tracker of trackers) {
        if (domain.includes(tracker) || url.href.includes(tracker)) {
          sessionStats.blocked++;
          sessionStats.trackersByCategory[category]++;
          
          // Salvar estatísticas
          browser.storage.local.set({ sessionStats });
          
          console.log(`[BLOQUEADO] Categoria: ${category}, Domínio: ${domain}, URL: ${details.url}`);
          
          // Notificar usuário sobre bloqueios importantes
          if (category === 'malicious' || category === 'fingerprinting') {
            browser.notifications.create({
              type: 'basic',
              iconUrl: 'icons/icon.svg',
              title: 'Ameaça Detectada!',
              message: `Bloqueado: ${category} - ${domain}`
            });
          }
          
          return { cancel: true };
        }
      }
    }
    
    return {};
  },
  { urls: ["<all_urls>"] },
  ["blocking"]
);

// Monitorar cookies para detectar sincronização
let cookieCache = new Map();

browser.cookies.onChanged.addListener(async (changeInfo) => {
  try {
    const cookie = changeInfo.cookie;
    const domain = cookie.domain;
    const currentTime = Date.now();
    
    // Detectar sincronização de cookies entre domínios
    if (cookieCache.has(cookie.name)) {
      const lastSeen = cookieCache.get(cookie.name);
      if (currentTime - lastSeen.time < 1000 && lastSeen.domain !== domain) {
        sessionStats.cookieSyncDetected++;
        console.log(`[COOKIE SYNC] Detectado sincronismo entre ${lastSeen.domain} e ${domain}`);
        
        browser.storage.local.set({ sessionStats });
      }
    }
    
    cookieCache.set(cookie.name, {
      domain: domain,
      time: currentTime
    });
    
  } catch (error) {
    console.error("Erro no monitoramento de cookies:", error);
  }
});

// Função melhorada para contar cookies
async function analisarCookies(tabId, url) {
  try {
    const urlObj = new URL(url);
    const mainDomain = urlObj.hostname;
    
    let cookies = await browser.cookies.getAll({ url: url });
    
    // Categorizar cookies
    let firstParty = cookies.filter(c => 
      c.domain.includes(mainDomain) || mainDomain.includes(c.domain.replace('.', ''))
    );
    let thirdParty = cookies.filter(c => 
      !c.domain.includes(mainDomain) && !mainDomain.includes(c.domain.replace('.', ''))
    );
    
    // Detectar cookies de sessão vs persistentes
    let sessionCookies = cookies.filter(c => c.session);
    let persistentCookies = cookies.filter(c => !c.session);
    
    // Detectar supercookies (cookies com domínios de nível superior)
    let superCookies = cookies.filter(c => 
      c.domain.startsWith('.') && c.domain.split('.').length <= 3
    );
    
    const cookieAnalysis = {
      total: cookies.length,
      firstParty: firstParty.length,
      thirdParty: thirdParty.length,
      session: sessionCookies.length,
      persistent: persistentCookies.length,
      superCookies: superCookies.length,
      lastAnalyzed: Date.now()
    };
    
    browser.storage.local.set({ cookieAnalysis });
    
    // Calcular pontuação de privacidade
    calcularScorePrivacidade();
    
  } catch (error) {
    console.error("Erro na análise de cookies:", error);
  }
}

// Sistema de pontuação de privacidade
function calcularScorePrivacidade() {
  browser.storage.local.get(['sessionStats', 'cookieAnalysis', 'storageAnalysis', 'securityThreats'])
    .then(data => {
      const stats = data.sessionStats || sessionStats;
      const cookies = data.cookieAnalysis || {};
      const storage = data.storageAnalysis || {};
      const threats = data.securityThreats || {};
      
      let score = 100; // Começa com score perfeito
      
      // Penalidades baseadas em rastreamento
      score -= Math.min(stats.trackersByCategory.analytics * 2, 20);
      score -= Math.min(stats.trackersByCategory.advertising * 3, 30);
      score -= Math.min(stats.trackersByCategory.fingerprinting * 10, 40);
      score -= Math.min(stats.trackersByCategory.malicious * 20, 60);
      
      // Penalidades por cookies
      score -= Math.min(cookies.thirdParty * 0.5, 15);
      score -= Math.min(cookies.superCookies * 2, 10);
      score -= Math.min(stats.cookieSyncDetected * 5, 15);
      
      // Penalidades por armazenamento local
      score -= Math.min((storage.localStorageCount || 0) * 0.3, 10);
      score -= Math.min((storage.sessionStorageCount || 0) * 0.2, 5);
      
      // Penalidades por ameaças de segurança
      score -= Math.min((threats.canvasFingerprinting || 0) * 8, 25);
      score -= Math.min((threats.hijackingAttempts || 0) * 15, 40);
      
      // Garantir que o score não seja negativo
      score = Math.max(0, Math.round(score));
      
      // Determinar categoria de privacidade
      let privacyLevel;
      if (score >= 90) privacyLevel = 'Excelente';
      else if (score >= 75) privacyLevel = 'Bom';
      else if (score >= 60) privacyLevel = 'Regular';
      else if (score >= 40) privacyLevel = 'Ruim';
      else privacyLevel = 'Crítico';
      
      browser.storage.local.set({ 
        privacyScore: score,
        privacyLevel: privacyLevel
      });
    });
}

// Atualizar análises quando mudar de aba
browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url && !tab.url.startsWith('chrome://')) {
    analisarCookies(tabId, tab.url);
    
    // Resetar cache de cookies antigas (limpar entradas antigas)
    const now = Date.now();
    for (let [key, value] of cookieCache.entries()) {
      if (now - value.time > 60000) { // 1 minuto
        cookieCache.delete(key);
      }
    }
  }
});

// Listener para mensagens do content script e popup
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SECURITY_THREAT') {
    switch (message.threat) {
      case 'canvas_fingerprinting':
        sessionStats.canvasFingerprinting++;
        console.log('[AMEAÇA] Canvas fingerprinting detectado');
        break;
      case 'hijacking_attempt':
        sessionStats.hijackingAttempts++;
        console.log('[AMEAÇA] Tentativa de hijacking detectada');
        break;
    }
    
    browser.storage.local.set({ 
      sessionStats: sessionStats,
      securityThreats: {
        canvasFingerprinting: sessionStats.canvasFingerprinting,
        hijackingAttempts: sessionStats.hijackingAttempts
      }
    });
    
    // Recalcular score
    calcularScorePrivacidade();
    
    // Notificar sobre ameaças críticas
    if (message.threat === 'hijacking_attempt') {
      browser.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon.svg',
        title: 'ALERTA DE SEGURANÇA!',
        message: 'Tentativa de hijacking detectada na página atual!'
      });
    }
  }
  
  // Comandos de controle das listas de rastreamento
  if (message.type === 'UPDATE_TRACKER_LISTS') {
    updateTrackerLists().then(() => {
      sendResponse({ 
        success: true, 
        totalDomains: allTrackers.length,
        message: 'Listas atualizadas com sucesso!' 
      });
    }).catch(error => {
      sendResponse({ 
        success: false, 
        error: error.message 
      });
    });
    return true; // Para resposta assíncrona
  }
  
  if (message.type === 'GET_TRACKER_STATS') {
    const stats = {
      totalDomains: allTrackers.length,
      categoryCounts: {},
      lastUpdate: lastListUpdate,
      sources: ['EasyList']
    };
    
    // Contar domínios por categoria
    for (const [category, domains] of Object.entries(trackerDatabase)) {
      stats.categoryCounts[category] = domains.length;
    }
    
    sendResponse(stats);
    return true;
  }
  
  if (message.type === 'STORAGE_ANALYSIS') {
    // Salvar análise de armazenamento recebida do content script
    browser.storage.local.set({ 
      storageAnalysis: message.data 
    });
    
    // Recalcular score com novos dados
    calcularScorePrivacidade();
  }
  
  return true;
});

// Inicializar extensão
browser.runtime.onStartup.addListener(async () => {
  // Resetar estatísticas de sessão
  sessionStats.startTime = Date.now();
  browser.storage.local.set({ sessionStats });
  
  // Carregar listas de rastreamento
  await loadCachedLists();
  
  console.log('🔄 Extensão iniciada - Listas de rastreamento carregadas');
});

// Inicializar na instalação
browser.runtime.onInstalled.addListener(async () => {
  browser.storage.local.set({ sessionStats });
  
  // Baixar listas na primeira instalação
  await updateTrackerLists();
  
  console.log('✅ Anti-Rastreadores Extension instalada com sucesso!');
});

// Inicializar listas imediatamente ao carregar
(async () => {
  await loadCachedLists();
  console.log('🚀 Background script carregado - Listas prontas');
})();

// Atualizar listas periodicamente (diariamente)
setInterval(updateTrackerLists, 24 * 60 * 60 * 1000);

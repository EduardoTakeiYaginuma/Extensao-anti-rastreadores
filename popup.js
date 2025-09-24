// Estado atual da interface
let currentData = {};

// Inicializar interface
document.addEventListener('DOMContentLoaded', function() {
    initializeTabs();
    updateAllData();
    
    // Auto-refresh a cada 5 segundos
    setInterval(updateAllData, 5000);
    
    // Event listeners
    document.getElementById('refreshStats').addEventListener('click', updateAllData);
    document.getElementById('resetStats').addEventListener('click', resetStatistics);
    document.getElementById('addDomain').addEventListener('click', addCustomDomain);
    document.getElementById('exportSettings').addEventListener('click', exportSettings);
    document.getElementById('importSettings').addEventListener('click', importSettings);
    document.getElementById('updateLists').addEventListener('click', updateTrackerLists);
    document.getElementById('viewListStats').addEventListener('click', toggleListDetails);
    
    // Carregar estatísticas das listas
    loadTrackerListStats();
});

// Sistema de abas
function initializeTabs() {
    const tabs = document.querySelectorAll('.tab');
    const contents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const targetTab = this.dataset.tab;
            
            // Remover active de todas as abas
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));
            
            // Ativar aba clicada
            this.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
            
            // Atualizar dados da aba específica
            updateTabData(targetTab);
        });
    });
}

// Atualizar todos os dados
async function updateAllData() {
    try {
        const data = await browser.storage.local.get([
            'sessionStats',
            'cookieAnalysis', 
            'storageAnalysis',
            'securityThreats',
            'privacyScore',
            'privacyLevel',
            'externalResources',
            'localDatabases'
        ]);
        
        currentData = data;
        
        updateOverviewTab();
        updatePrivacyScore();
        
        // Atualizar aba ativa
        const activeTab = document.querySelector('.tab.active').dataset.tab;
        updateTabData(activeTab);
        
    } catch (error) {
        console.error('Erro ao atualizar dados:', error);
    }
}

// Atualizar score de privacidade
function updatePrivacyScore() {
    const score = currentData.privacyScore || 0;
    const level = currentData.privacyLevel || 'Analisando...';
    
    const scoreCircle = document.getElementById('scoreCircle');
    const scoreValue = document.getElementById('scoreValue');
    const scoreLevel = document.getElementById('scoreLevel');
    
    scoreValue.textContent = score;
    scoreLevel.textContent = level;
    
    // Atualizar classe do círculo baseado no score
    scoreCircle.className = 'score-circle';
    if (score >= 90) scoreCircle.classList.add('score-excellent');
    else if (score >= 75) scoreCircle.classList.add('score-good');
    else if (score >= 60) scoreCircle.classList.add('score-regular');
    else if (score >= 40) scoreCircle.classList.add('score-bad');
    else scoreCircle.classList.add('score-critical');
}

// Atualizar aba visão geral
function updateOverviewTab() {
    const stats = currentData.sessionStats || {};
    const cookies = currentData.cookieAnalysis || {};
    const storage = currentData.storageAnalysis || {};
    
    // Estatísticas da sessão
    document.getElementById('totalBlocked').textContent = stats.blocked || 0;
    document.getElementById('totalRequests').textContent = stats.requests || 0;
    
    const blockRate = stats.requests > 0 ? 
        Math.round((stats.blocked / stats.requests) * 100) : 0;
    document.getElementById('blockRate').textContent = blockRate + '%';
    
    // Cookies
    document.getElementById('cookiesTotal').textContent = cookies.total || 0;
    document.getElementById('cookiesFirst').textContent = cookies.firstParty || 0;
    document.getElementById('cookiesThird').textContent = cookies.thirdParty || 0;
    document.getElementById('cookieSync').textContent = stats.cookieSyncDetected || 0;
    
    // Armazenamento
    document.getElementById('localStorage').textContent = 
        `${storage.localStorageCount || 0} itens`;
    document.getElementById('sessionStorage').textContent = 
        `${storage.sessionStorageCount || 0} itens`;
}

// Atualizar dados de aba específica
function updateTabData(tabName) {
    switch(tabName) {
        case 'trackers':
            updateTrackersTab();
            break;
        case 'cookies':
            updateCookiesTab();
            break;
        case 'security':
            updateSecurityTab();
            break;
        case 'settings':
            updateSettingsTab();
            break;
    }
}

// Atualizar aba de rastreadores
function updateTrackersTab() {
    const stats = currentData.sessionStats || {};
    const categories = stats.trackersByCategory || {};
    
    const container = document.getElementById('trackersByCategory');
    container.innerHTML = '';
    
    // Mostrar estatísticas por categoria
    Object.entries(categories).forEach(([category, count]) => {
        if (count > 0) {
            const item = document.createElement('div');
            item.className = 'stat-item';
            item.innerHTML = `
                <span class="stat-label">${getCategoryDisplayName(category)}</span>
                <span class="stat-value warning">${count}</span>
            `;
            container.appendChild(item);
        }
    });
    
    if (container.children.length === 0) {
        container.innerHTML = '<div class="empty-state">Nenhum rastreador detectado</div>';
    }
}

// Atualizar aba de cookies
function updateCookiesTab() {
    const cookies = currentData.cookieAnalysis || {};
    const storage = currentData.storageAnalysis || {};
    
    document.getElementById('sessionCookies').textContent = cookies.session || 0;
    document.getElementById('persistentCookies').textContent = cookies.persistent || 0;
    document.getElementById('superCookies').textContent = cookies.superCookies || 0;
    
    // Mostrar armazenamento suspeito
    const suspiciousContainer = document.getElementById('suspiciousStorage');
    suspiciousContainer.innerHTML = '';
    
    const suspicious = storage.suspiciousEntries || [];
    if (suspicious.length > 0) {
        suspicious.forEach(entry => {
            const item = document.createElement('div');
            item.className = 'list-item';
            item.innerHTML = `<span class="domain">${entry}</span> - Padrão suspeito detectado`;
            suspiciousContainer.appendChild(item);
        });
    } else {
        suspiciousContainer.innerHTML = '<div class="empty-state">Nenhum padrão suspeito detectado</div>';
    }
}

// Atualizar aba de segurança
function updateSecurityTab() {
    const threats = currentData.securityThreats || {};
    const external = currentData.externalResources || {};
    
    document.getElementById('canvasThreats').textContent = threats.canvasFingerprinting || 0;
    document.getElementById('hijackingThreats').textContent = threats.hijackingAttempts || 0;
    document.getElementById('externalScripts').textContent = 
        (external.scripts || []).length;
    
    // Mostrar alertas de segurança
    const alertsContainer = document.getElementById('securityAlerts');
    alertsContainer.innerHTML = '';
    
    // Adicionar alertas baseados nas ameaças
    if (threats.canvasFingerprinting > 0) {
        addSecurityAlert(alertsContainer, 
            'Canvas Fingerprinting Detectado', 
            `${threats.canvasFingerprinting} tentativas de fingerprinting detectadas`);
    }
    
    if (threats.hijackingAttempts > 0) {
        addSecurityAlert(alertsContainer, 
            'Tentativas de Hijacking', 
            `${threats.hijackingAttempts} tentativas de modificação do navegador detectadas`);
    }
    
    if ((external.scripts || []).length > 5) {
        addSecurityAlert(alertsContainer, 
            'Muitos Scripts Externos', 
            `${(external.scripts || []).length} scripts de domínios externos carregados`);
    }
}

// Adicionar alerta de segurança
function addSecurityAlert(container, title, description) {
    const alert = document.createElement('div');
    alert.className = 'threat-alert';
    alert.innerHTML = `
        <strong>${title}</strong><br>
        ${description}
    `;
    container.appendChild(alert);
}

// Atualizar aba de configurações
function updateSettingsTab() {
    // Placeholder para configurações
}

// Obter nome de exibição da categoria
function getCategoryDisplayName(category) {
    const names = {
        'analytics': 'Analytics',
        'advertising': 'Publicidade',
        'social': 'Social Media',
        'fingerprinting': 'Fingerprinting',
        'malicious': 'Malicioso'
    };
    return names[category] || category;
}

// Resetar estatísticas
async function resetStatistics() {
    if (confirm('Tem certeza que deseja limpar todas as estatísticas?')) {
        try {
            await browser.storage.local.clear();
            
            // Reinicializar dados básicos
            await browser.storage.local.set({
                sessionStats: {
                    blocked: 0,
                    requests: 0,
                    trackersByCategory: {},
                    cookieSyncDetected: 0,
                    canvasFingerprinting: 0,
                    hijackingAttempts: 0,
                    startTime: Date.now()
                }
            });
            
            updateAllData();
            alert('Estatísticas resetadas.');
        } catch (error) {
            console.error('Erro ao resetar:', error);
            alert('Erro ao resetar estatísticas.');
        }
    }
}

// Adicionar domínio personalizado
async function addCustomDomain() {
    const domain = document.getElementById('newDomain').value.trim();
    const category = document.getElementById('domainCategory').value;
    
        if (!domain) {
            alert('Insira um domínio válido.');
            return;
        }    try {
        // Obter lista atual
        const data = await browser.storage.local.get(['customDomains']);
        const customDomains = data.customDomains || {};
        
        if (!customDomains[category]) {
            customDomains[category] = [];
        }
        
        if (!customDomains[category].includes(domain)) {
            customDomains[category].push(domain);
            await browser.storage.local.set({ customDomains });
            
            document.getElementById('newDomain').value = '';
            alert(`Domínio ${domain} adicionado.`);
        } else {
            alert('Domínio já existe.');
        }
    } catch (error) {
        console.error('Erro ao adicionar domínio:', error);
        alert('Erro ao adicionar domínio.');
    }
}

// Exportar configurações
async function exportSettings() {
    try {
        const data = await browser.storage.local.get();
        const exportData = {
            timestamp: Date.now(),
            version: '2.0',
            data: data
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], 
            { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `anti-rastreadores-config-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
    } catch (error) {
        console.error('Erro ao exportar:', error);
        alert('Erro ao exportar configurações');
    }
}

// Importar configurações
function importSettings() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = async function(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        try {
            const text = await file.text();
            const importData = JSON.parse(text);
            
            if (importData.version && importData.data) {
                if (confirm('Isso irá sobrescrever as configurações atuais. Continuar?')) {
                    await browser.storage.local.clear();
                    await browser.storage.local.set(importData.data);
                    updateAllData();
                    alert('Configurações importadas.');
                }
            } else {
                alert('Arquivo de configuração inválido.');
            }
        } catch (error) {
            console.error('Erro ao importar:', error);
            alert('Erro ao importar configurações.');
        }
    };
    
    input.click();
}

// Carregar estatísticas das listas de rastreamento
async function loadTrackerListStats() {
    try {
        const response = await browser.runtime.sendMessage({
            type: 'GET_TRACKER_STATS'
        });
        
        if (response) {
            document.getElementById('totalTrackerDomains').textContent = response.totalDomains.toLocaleString();
            
            if (response.lastUpdate) {
                const lastUpdate = new Date(response.lastUpdate);
                document.getElementById('lastListUpdate').textContent = lastUpdate.toLocaleDateString();
            } else {
                document.getElementById('lastListUpdate').textContent = 'Nunca';
            }
            
            // EasyList é a única fonte
            // document.getElementById('activeSources').textContent = 'EasyList';
            
            // Mostrar estatísticas por categoria
            const categoryStats = document.getElementById('categoryStats');
            categoryStats.innerHTML = '';
            
            for (const [category, count] of Object.entries(response.categoryCounts)) {
                const categoryName = {
                    'analytics': 'Analytics',
                    'advertising': 'Publicidade', 
                    'social': 'Social Media',
                    'fingerprinting': 'Fingerprinting',
                    'malicious': 'Maliciosos'
                }[category] || category;
                
                const statItem = document.createElement('div');
                statItem.className = 'stat-item';
                statItem.innerHTML = `
                    <span class="stat-label">${categoryName}:</span>
                    <span class="stat-value">${count.toLocaleString()}</span>
                `;
                categoryStats.appendChild(statItem);
            }
        }
    } catch (error) {
        console.error('Erro ao carregar estatísticas das listas:', error);
        document.getElementById('totalTrackerDomains').textContent = 'Erro';
    }
}

// Atualizar EasyList
async function updateTrackerLists() {
    const button = document.getElementById('updateLists');
    const originalText = button.textContent;
    
    button.textContent = '🔄 Atualizando...';
    button.disabled = true;
    
    try {
        const response = await browser.runtime.sendMessage({
            type: 'UPDATE_TRACKER_LISTS'
        });
        
        if (response.success) {
            alert(`✅ EasyList atualizada!\n${response.totalDomains.toLocaleString()} domínios carregados.`);
            await loadTrackerListStats();
        } else {
            alert(`❌ Erro ao atualizar EasyList:\n${response.error}`);
        }
    } catch (error) {
        console.error('Erro ao atualizar EasyList:', error);
        alert('❌ Erro ao comunicar com background script');
    } finally {
        button.textContent = originalText;
        button.disabled = false;
    }
}

// Alternar exibição dos detalhes das listas
function toggleListDetails() {
    const details = document.getElementById('listDetails');
    const button = document.getElementById('viewListStats');
    
    if (details.style.display === 'none') {
        details.style.display = 'block';
        button.textContent = '📊 Ocultar Detalhes';
        loadTrackerListStats(); // Recarregar dados
    } else {
        details.style.display = 'none';
        button.textContent = '📊 Ver Detalhes';
    }
}

// Inicializar quando a página carregar
updateAllData();

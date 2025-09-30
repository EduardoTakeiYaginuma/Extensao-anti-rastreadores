# Anti-Rastreadores - Extensão de Segurança Cibernética

## **Visão Geral**

A **Anti-Rastreadores** é uma extensão avançada para Firefox que oferece proteção contra rastreamento online, fingerprinting de navegador, hijacking de objetos JavaScript e violações de privacidade. A aplicação combina técnicas de bloqueio e listas de domínios conhecidos para fornecer uma camada de segurança digital.

##  **Arquitetura da Aplicação**

### **Componentes Principais:**

```
📁 extensao-cyber/
├── 📄 manifest.json        # Configuração da extensão
├── 📄 background.js        # Motor principal (509 linhas)
├── 📄 content.js          # Monitor de páginas (266 linhas)  
├── 📄 detector.js         # Detector em tempo real (176 linhas)
├── 📄 popup.html          # Interface do usuário (490 linhas)
├── 📄 popup.js            # Lógica da interface (470 linhas)
├── 📄 test.html           # Página de teste básica
├── 📄 test-completo.html  # Página de teste avançada
└── 📁 icons/
    └── 📄 icon.svg            # Ícone da extensão
```

##  **Análise Detalhada dos Componentes**

### **1. manifest.json - Configuração da Extensão**

```json
{
  "manifest_version": 2,
  "name": "Anti-Rastreadores - Cyber Security Extension",
  "version": "2.0",
  "permissions": [
    "webRequest", "webRequestBlocking", "cookies", 
    "storage", "tabs", "notifications", "<all_urls>"
  ]
}
```

**Funcionalidades:**
- **Manifest V2** para compatibilidade com Firefox
- **Permissões amplas** para interceptação e análise
- **Background script persistente** para monitoramento contínuo
- **Content scripts** injetados em todas as URLs
- **Web accessible resources** para detector.js

### **2. background.js - Arquivo Principal **

**Responsabilidades:**
- **Download e processamento da EasyList** - Lista de domínios
- **Interceptação e bloqueio** de requisições HTTP
- **Sistema de pontuação** de privacidade (0-100)
- **Monitoramento de cookies** e sincronização
- **Estatísticas em tempo real** por categoria
- **Sistema de notificações** para ameaças críticas

**Principais Funções:**

```javascript
// Download automático da EasyList
async function downloadEasyList() { ... }

// Processamento de formato EasyList
function parseEasyList(content) { ... }

// Interceptação de requisições HTTP
browser.webRequest.onBeforeRequest.addListener( ... )

// Cálculo do score de privacidade
function calcularScorePrivacidade() { ... }
```

**Base de Dados:**
- **EasyList Oficial:** +60.000 domínios baixados automaticamente
- **Parser Melhorado:** Captura mais padrões da EasyList
- **Whitelist Expandida:** CDNs, APIs e serviços essenciais protegidos
- **Categorias:** Analytics, Publicidade, Social, Fingerprinting, Maliciosos
- **Proteção Visual Total:** Imagens, CSS, fontes, mídia NUNCA bloqueados
- **Bloqueio Agressivo:** Scripts, XHR, beacons de tracking eliminados
- **Atualização:** Automática a cada 24 horas
- **Verificação Inteligente:** Match flexível para trackers, proteção total para recursos visuais
- **Backup:** Lista manual mínima se EasyList falhar
- Obs: Máximo bloqueio de trackers + Zero impacto visual

### **3. content.js - Monitor de Páginas**

**Responsabilidades:**
- **Injeção do detector.js** em contexto de página
- **Análise de armazenamento local** (localStorage/sessionStorage)
- **Detecção de bancos de dados** locais (IndexedDB)
- **Análise de recursos externos** (scripts, CSS, imagens)
- **Comunicação** com background script

**Principais Funções:**

```javascript
// Injeção do detector
function injectDetector() { ... }

// Análise de armazenamento
function analisarArmazenamento() { ... }

// Detecção de bancos locais
function detectarBancosLocais() { ... }

// Análise de recursos externos
function analisarRecursosExternos() { ... }
```

**Detecção de Padrões Suspeitos:**
- **Palavras-chave:** fingerprint, tracking, analytics, beacon
- **Análise de tamanho** de dados armazenados
- **Detecção de dados codificados** (base64, URL encoding)

### **4. detector.js - Detector em Tempo Real **

**Responsabilidades:**
- **Detecção de Canvas Fingerprinting** em tempo real
- **Detecção de Browser Hijacking** de objetos críticos
- **Monitoramento de tentativas** de redirecionamento
- **Logging detalhado** de ameaças detectadas

**APIs Interceptadas:**

```javascript
// Canvas Fingerprinting
CanvasRenderingContext2D.prototype.getImageData
HTMLCanvasElement.prototype.toDataURL

// Browser Hijacking  
window.XMLHttpRequest
window.fetch
window.localStorage
window.location.replace
```

**Sistema de Detecção:**
- **Interceptação em tempo real** de APIs críticas
- **Verificação periódica** (2 segundos) de modificações
- **Comunicação via postMessage** com content script
- **Contadores** de tentativas por tipo

### **5. popup.html + popup.js - Interface do Usuário**

**Interface com 5 Abas:**

```
 Geral         Rastreadores     Cookies    
 Segurança     Configurações
```

**Funcionalidades por Aba:**

#### **Aba Geral:**
- **Score de privacidade** score (0-100)
- **Estatísticas da sessão** (bloqueios, requisições)
- **Análise de cookies** (primeira/terceira parte)
- **Status de armazenamento** local

### **Aba Rastreadores:**
- **Estatísticas por categoria** (Analytics, Ads, Social, etc.)
- **Lista dos últimos bloqueados**
- **Contadores em tempo real**

### **Aba Cookies:**
- **Detalhes de cookies** (sessão vs persistentes)
- **Super cookies** detectados
- **Armazenamento suspeito** encontrado

### **Aba Segurança:**
- **Canvas fingerprinting** detectado
- **Tentativas de hijacking**
- **Scripts externos** carregados
- **Alertas de ameaças**

### **Aba Configurações:**
- **Gerenciamento da EasyList** (60k+ domínios)
- **Atualização manual** de listas
- **Adicionar domínios** personalizados  
- **Exportar/Importar** configurações
- **Limpar estatísticas**

## **6. Arquivos de Teste**

### **test.html - Teste Básico:**
- **Canvas fingerprinting** simulado
- **Uso de localStorage** suspeito
- **Tentativa de hijacking** de fetch()
- **Execução temporizada** para testes

### **test-completo.html - Teste Avançado:**
- **Bateria completa** de testes
- **Múltiplas técnicas** de rastreamento
- **Interface visual** para resultados
-**Instruções detalhadas** de uso

## **Como Rodar a Aplicação**

## ** Pré-requisitos:**
- **Firefox** (versão 48.0 ou superior)
- **Sistema operacional:** Windows, macOS, ou Linux
- **Conexão à internet** (para download da EasyList)

### **🔧 Instalação Passo a Passo:**

#### **1. Clonar o Repositório:**
- https://github.com/EduardoTakeiYaginuma/Extensao-anti-rastreadores.git

#### **2. Preparação dos Arquivos:**
```bash
# Navegar para o diretório da extensão
cd /caminho_para_o_arquivo/Extensao-anti-rastreadores

# Verificar se todos os arquivos estão presentes
ls -la
# Deve mostrar: manifest.json, background.js, content.js, 
# detector.js, popup.html, popup.js, icons/, test.html
```

#### **3. Carregar no Firefox:**

1. Abrir o **Firefox**
2. Digitar na barra de endereços: `about:debugging`
3. Clicar em **"Este Firefox"**
4. Clicar em **"Carregar extensão temporária..."**
5. Navegar e selecionar o arquivo **`manifest.json`**
6. A extensão será carregada temporariamente


#### **4. Verificação da Instalação:**

1. **Verificar o ícone** da extensão na barra de ferramentas
2. **Clicar no ícone** para abrir o popup
3. **Confirmar** que a interface aparece corretamente
4. **Aguardar** o download automático da EasyList

### **Teste da Funcionalidade:**

#### **1. Teste Básico:**
```bash
# No Firefox, navegar para:
file:///Users/eduardoyaginuma/Documents/extensao-cyber/test.html
```

**Resultado esperado:**
- 🎨 **Canvas fingerprinting** detectado (2-3 tentativas)
- 💾 **Armazenamento suspeito** identificado
- 🚨 **Hijacking** de fetch() detectado
- 📊 **Score de privacidade** reduzido

#### **2. Teste Avançado:**
```bash
# Navegar para:
file:///Users/eduardoyaginuma/Documents/extensao-cyber/test-completo.html
```

**Resultado esperado:**
- 🧪 **Múltiplas ameaças** detectadas
- 📊 **Estatísticas detalhadas** por categoria
- 🔔 **Notificações** de segurança
- 🎯 **Score baixo** devido aos testes

#### **3. Teste em Sites Reais:**
```bash
# Sites recomendados para teste:
- https://cnn.com (muitos rastreadores)
- https://buzzfeed.com (fingerprinting)
- https://theguardian.com (analytics)
```

## **Funcionamento Interno**

### ** Fluxo de Dados:**

```
1. Usuário navega para um site
   ↓
2. content.js é injetado na página
   ↓
3. detector.js é injetado no contexto da página
   ↓
4. background.js intercepta todas as requisições HTTP
   ↓
5. Verificação contra base de 60k+ domínios
   ↓
6. Bloqueio de rastreadores identificados
   ↓
7. detector.js monitora APIs em tempo real
   ↓
8. Detecção de canvas fingerprinting/hijacking
   ↓
9. Análise de cookies e armazenamento local
   ↓
10. Cálculo do score de privacidade (0-100)
    ↓
11. Atualização da interface em tempo real
    ↓
12. Notificações para ameaças críticas
```

### **📊 Sistema de Pontuação de Privacidade:**

O **Score de Privacidade** é uma nota de **0 a 100** que indica o quão segura/privada é sua navegação em tempo real. Funciona como um "termômetro" da sua privacidade.

#### **🔢 Fórmula de Cálculo:**

```javascript
Score inicial: 100 pontos (nota máxima)

// Penalidades por Rastreadores Bloqueados:
- Analytics: -1 ponto por domínio (máx -15)
- Publicidade: -1.5 pontos por domínio (máx -20)  
- Fingerprinting: -5 pontos por tentativa (máx -25)
- Maliciosos: -10 pontos por domínio (máx -40)

// Penalidades por Cookies:
- Cookies 3ª parte: -0.2 pontos cada (máx -10)
- Super cookies: -1 ponto cada (máx -8)
- Sincronização detectada: -3 pontos por evento (máx -10)

// Penalidades por Armazenamento:
- localStorage: -0.1 pontos por item (máx -5)
- sessionStorage: -0.1 pontos por item (máx -3)

// Penalidades por Ameaças:
- Canvas fingerprinting: -4 pontos por tentativa (máx -15)
- Hijacking de APIs: -8 pontos por tentativa (máx -25)

Classificação Final:
- 90-100: Excelente 🟢 (site respeitoso)
- 75-89:  Bom 🟡 (rastreamento básico)
- 60-74:  Regular 🟠 (rastreamento moderado)
- 40-59:  Ruim 🔴 (muito rastreamento)
- 0-39:   Crítico ⚫ (invasivo demais)
```

#### **📈 Exemplos Práticos:**

**Wikipedia (Score ~95):**
- 2 analytics → -2 pontos
- 3 cookies 3ª parte → -0.6 pontos  
- Score final: 97 → "Excelente" 🟢

**CNN (Score ~60):**
- 15 analytics → -15 pontos
- 20 publicidade → -20 pontos
- 50 cookies 3ª parte → -10 pontos
- Score final: 55 → "Ruim" 🔴

**Site Invasivo (Score ~20):**
- Máximo em todas as categorias
- Score final: 20 → "Crítico" ⚫

#### **🔄 Atualização em Tempo Real:**
O score é recalculado automaticamente quando você navega, novos rastreadores são detectados, ou ameaças são identificadas.

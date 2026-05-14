const allServices = [
  { id: 'home', label: 'QR', href: '/' },
  { id: 'global', label: 'Global', href: '/global' },
  { id: 'export', label: 'Export', href: '/export' },
  { id: 'invoice', label: 'Invoice', href: '/invoice' },
  { id: 'bills', label: 'Bills', href: '/bills' },
  { id: 'topup', label: 'Top Up', href: '/topup' },
]

export function servicePills(currentId: string): string {
  return allServices.filter(s => s.id !== currentId).map(s =>
    `<a href="${s.href}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium chrome-border hover:border-gray-400 transition-all no-underline active:scale-95" style="color:var(--text-secondary);background:var(--surface)">${s.label}</a>`
  ).join('')
}

export function logoHtml(size = 14): string {
  const px = size * 4
  return `<img src="https://i.ibb.co/Kc8wyHfZ/xetapay-logo.png" alt="XetaPay" width="${px}" height="${px}" class="mx-auto mb-2 object-contain" style="width:${px}px;height:${px}px;max-width:50vw" loading="lazy" />`
}

const chatWidget = `
<div id="chatContainer" class="fixed" style="bottom:80px;right:16px;z-index:999;display:none;width:360px;max-width:calc(100vw - 32px);height:520px;max-height:calc(100vh - 140px);background:#ffffff;border-radius:20px;border:1px solid #e0d5c8;box-shadow:0 8px 40px rgba(200,169,126,0.2);overflow:hidden;flex-direction:column">
  <div class="flex items-center justify-between px-4 py-3" style="border-bottom:1px solid #e8ddd0;background:linear-gradient(135deg,#fefcf8,#fdf4e8)">
    <div class="flex items-center gap-2">
      <div style="width:28px;height:28px;background:linear-gradient(135deg,#e8dcc8,#f5ede0);border-radius:50%;display:flex;align-items:center;justify-content:center;border:1px solid #e0d5c8;font-size:13px">✦</div>
      <span class="text-sm font-semibold" style="color:#1a1a1a">Xeta Assist</span>
    </div>
    <button onclick="toggleChat()" class="text-sm cursor-pointer" style="color:#c0b0a0;background:none;border:none;min-height:auto;padding:4px 8px">✕</button>
  </div>
  <div id="chatMessages" class="flex-1 overflow-y-auto p-4" style="scroll-behavior:smooth;background:#fefcf8">
    <div class="text-center py-8 px-4">
      <div style="font-size:24px;margin-bottom:8px;opacity:0.3">✦</div>
      <p class="text-sm" style="color:#c0b0a0">AI assistant for PromptPay,<br/>exports, invoices & more</p>
    </div>
  </div>
  <form id="chatForm" class="flex gap-2 p-3" style="border-top:1px solid #e8ddd0;background:#fefcf8">
    <input id="chatInput" type="text" placeholder="Ask anything..." autocomplete="off"
      class="flex-1 px-3 py-2 text-sm rounded-xl chrome-border" style="background:#ffffff;min-height:40px;outline:none;font-size:15px" />
    <button type="submit" id="chatSendBtn"
      class="px-3 rounded-xl chrome-gradient font-bold text-sm cursor-pointer active:scale-95 transition-all" style="border:none;min-height:40px">→</button>
  </form>
</div>
<button id="chatToggle" onclick="toggleChat()"
  class="fixed z-50 cursor-pointer active:scale-90 transition-all duration-300"
  style="bottom:16px;right:16px;width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#e8dcc8,#f5ede0);border:1px solid #e0d5c8;box-shadow:0 4px 16px rgba(200,169,126,0.15);display:flex;align-items:center;justify-content:center;font-size:22px;min-height:auto;padding:0">
  <span id="chatIcon">✦</span>
</button>
<script>
var chatOpen = false
function toggleChat() {
  chatOpen = !chatOpen
  document.getElementById('chatContainer').style.display = chatOpen ? 'flex' : 'none'
  document.getElementById('chatToggle').style.transform = chatOpen ? 'scale(0.8)' : 'scale(1)'
  if (chatOpen) document.getElementById('chatInput').focus()
}
document.getElementById('chatForm').addEventListener('submit', async function(e) {
  e.preventDefault()
  var input = document.getElementById('chatInput')
  var msg = input.value.trim()
  if (!msg) return
  input.value = ''
  var msgs = document.getElementById('chatMessages')
  var userDiv = document.createElement('div')
  userDiv.className = 'flex justify-end mb-2'
  userDiv.innerHTML = '<div class="max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed" style="background:linear-gradient(135deg,#e8dcc8,#f5ede0);color:#1a1a1a;border:1px solid #e0d5c8">' + escapeHtml(msg) + '</div>'
  msgs.appendChild(userDiv)
  // remove empty state
  var empty = msgs.querySelector('.text-center.py-8')
  if (empty) empty.remove()
  // loading
  var loadDiv = document.createElement('div')
  loadDiv.className = 'flex justify-start mb-2'
  loadDiv.innerHTML = '<div class="rounded-2xl px-3 py-2 text-sm leading-relaxed chrome-border" style="background:#ffffff;color:#8a7a6a">...</div>'
  msgs.appendChild(loadDiv)
  msgs.scrollTop = msgs.scrollHeight
  try {
    var res = await fetch('/api/chat', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({message:msg}) })
    var data = await res.json()
    loadDiv.innerHTML = '<div class="rounded-2xl px-3 py-2 text-sm leading-relaxed chrome-border" style="background:#ffffff;color:#1a1a1a">' + escapeHtml(data.reply || data.message || 'OK') + '</div>'
  } catch(e) {
    loadDiv.innerHTML = '<div class="rounded-2xl px-3 py-2 text-sm leading-relaxed" style="background:#fef2f2;color:#dc2626;border:1px solid #fecaca">Connection error</div>'
  }
  msgs.scrollTop = msgs.scrollHeight
})
function escapeHtml(t) { return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') }
</script>`

export function layout(title: string, content: string, activeNav: string, scripts: string): string {
  const navItems = [
    { id: 'qr', label: 'QR', href: '/', icon: '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"/></svg>' },
    { id: 'global', label: 'Global', href: '/global', icon: '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>' },
    { id: 'export', label: 'Export', href: '/export', icon: '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>' },
    { id: 'bills', label: 'Bills', href: '/bills', icon: '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>' },
    { id: 'topup', label: 'Top Up', href: '/topup', icon: '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>' },
  ]

  const navHtml = navItems.map(n =>
    `<a href="${n.href}" class="${activeNav === n.id ? 'active' : ''}">${n.icon}<span>${n.label}</span></a>`
  ).join('')

  return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
<title>${title}</title>
<link rel="icon" type="image/png" sizes="32x32" href="https://gemini-multi-tenant.xetapay.pages.dev/favicon-32x32.png" />
<link rel="apple-touch-icon" href="https://gemini-multi-tenant.xetapay.pages.dev/apple-touch-icon.png" />
<script src="https://cdn.tailwindcss.com"></script>
<script src="/qrcode.min.js"></script>
<script src="/jsqr.min.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
<style>
*, *::before, *::after { box-sizing: border-box; }
:root { --text: #1a1a1a; --text-secondary: #8a7a6a; --surface: #ffffff; --accent: #fdf4e8; --line: #e8ddd0; }
html { -webkit-text-size-adjust: 100%; }
body { font-family: 'Inter', sans-serif; background: #fefcf8; color: #1a1a1a; margin: 0; overscroll-behavior: none; -webkit-font-smoothing: antialiased; }
::selection { background: #e8dcc8; color: #1a1a1a; }
input, select, textarea { font-family: 'Inter', sans-serif; background: #ffffff !important; border-color: #e0d5c8 !important; color: #1a1a1a !important; font-size: 16px !important; border-radius: 12px; transition: border-color 0.2s, box-shadow 0.2s; }
input:focus, select:focus, textarea:focus { border-color: #c8a97e !important; box-shadow: 0 0 0 3px rgba(200,169,126,0.15) !important; outline: none; }
input::placeholder, select::placeholder, textarea::placeholder { color: #c0b0a0 !important; }
option { background: #ffffff; color: #1a1a1a; }
.chrome-border { border: 1px solid #e0d5c8; border-radius: 12px; }
.chrome-gradient { background: linear-gradient(135deg, #e8e4e0 0%, #d4c8b8 25%, #c0b0a0 50%, #d4c8b8 75%, #e8e4e0 100%); color: #1a1a1a; }
.chrome-gradient-2 { background: linear-gradient(135deg, #e8dcc8, #f5ede0, #c8b898, #e0d4c0, #e8dcc8); background-size: 200% 200%; animation: chromeShimmer 4s ease-in-out infinite; color: #1a1a1a; }
@keyframes chromeShimmer { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
.glass-panel { background: #ffffff; border: 1px solid #e8ddd0; border-radius: 16px; box-shadow: 0 2px 12px rgba(200,169,126,0.08); }
.soft-card { background: #ffffff; border: 1px solid #e8ddd0; border-radius: 16px; box-shadow: 0 2px 12px rgba(200,169,126,0.06); }
.friendly-btn { background: linear-gradient(135deg, #e8dcc8, #f5ede0); color: #1a1a1a; border: 1px solid #e0d5c8; border-radius: 12px; font-weight: 600; cursor: pointer; transition: all 0.15s; -webkit-user-select: none; user-select: none; }
.friendly-btn:hover { background: linear-gradient(135deg, #f5ede0, #e8dcc8); }
.friendly-btn:active { transform: scale(0.97); }
.bg-oriental { background: linear-gradient(180deg, #fefcf8 0%, #fdf4e8 50%, #fefcf8 100%); }

/* Animations */
@keyframes fadeIn { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
@keyframes slideUp { from { opacity: 0; transform: translateY(25px); } to { opacity: 1; transform: translateY(0); } }
.anim-fade { animation: fadeIn 0.5s ease-out both; }
.anim-slide { animation: slideUp 0.5s ease-out 0.15s both; }

/* Bottom Nav */
.bottom-nav { display: none; position: fixed; bottom: 0; left: 0; right: 0; background: rgba(255,255,255,0.95); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1px solid #e0d5c8; z-index: 40; padding: 4px 0; padding-bottom: max(4px, env(safe-area-inset-bottom, 4px)); }
.bottom-nav a { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 6px 2px; font-size: 10px; color: #c0b0a0; text-decoration: none; transition: all 0.2s; min-height: 48px; position: relative; }
.bottom-nav a svg { width: 22px; height: 22px; transition: all 0.2s; }
.bottom-nav a span { font-size: 9px; line-height: 1; }
.bottom-nav a.active { color: #e85d3a; }
.bottom-nav a.active::before { content: ''; position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 20px; height: 3px; background: #e85d3a; border-radius: 0 0 3px 3px; }
.bottom-nav a.active svg { filter: drop-shadow(0 0 6px rgba(232,93,58,0.25)); }
.bottom-nav a:active svg { transform: scale(0.85); }

/* Scrollbar */
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #e0d5c8; border-radius: 2px; }

@media (max-width: 640px) { .bottom-nav { display: flex !important; } }
@media (hover: none) and (pointer: coarse) { input, button, select, a { min-height: 44px; } }
@media print { .no-print { display: none !important; } }
@media (max-width: 480px) {
  .responsive-pad { padding-left: 12px; padding-right: 12px; }
  input, button, select { font-size: 15px; }
}
</style>
<script>
tailwind.config = { theme: { extend: { colors: { chrome: { DEFAULT:'#c0c0c0', light:'#e8e8e8', dark:'#8a8a8a' } } } } }
</script>
</head>
<body>
<button id="langToggle" onclick="toggleLang()" class="fixed top-3 right-3 z-50 chrome-gradient px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-sm cursor-pointer select-none active:scale-95 transition-all">TH</button>
${content}
${chatWidget}
<div class="mt-4 text-center no-print" style="padding-bottom:calc(80px + env(safe-area-inset-bottom,0px))">
  <p class="text-[10px]" style="color:#c0c0c0">SILVER EDGE CLOUD</p>
</div>
<nav class="bottom-nav">${navHtml}</nav>
<script>
const lang={current:localStorage.getItem('lang')||'th'}
function t(then,en){return lang.current==='th'?then:en}
function applyLang(){
  document.querySelectorAll('[data-th]').forEach(function(el){
    var txt=el.getAttribute('data-'+lang.current)
    if(txt) el.textContent=txt
  })
  document.getElementById('langToggle').textContent=lang.current==='th'?'EN':'TH'
  document.documentElement.lang=lang.current
  localStorage.setItem('lang',lang.current)
}
function toggleLang(){lang.current=lang.current==='th'?'en':'th';applyLang()}
applyLang()
</script>
${scripts}
</body>
</html>`
}

import { layout, servicePills, logoHtml } from './layout'

export function homePage(): string {
  const content = `
<div class="bg-oriental min-h-screen py-6 sm:py-10 px-4 responsive-pad">
  <div class="max-w-2xl mx-auto">
    <div class="text-center mb-8 anim-fade">
      <div class="relative inline-block">
        ${logoHtml(7)}
      </div>
      <div class="flex items-center justify-center gap-2 flex-wrap mt-3">${servicePills('home')}</div>
    </div>

    <div class="glass-panel p-4 sm:p-6 anim-slide">
      <form id="form" class="grid gap-4">
        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text-secondary)" data-th="เลขที่ PromptPay" data-en="PromptPay ID">PromptPay ID</label>
            <input type="tel" id="ppId" required placeholder="08XXXXXXXX or 13/15 digit ID"
              class="w-full border px-4 py-3" style="border-color:#e0d5c8;border-radius:12px;font-size:16px" />
            <p class="text-xs mt-1" style="color:#c0b0a0" data-th="มือถือ (10) · บัตรประชาชน (13) · เลขภาษี (15)" data-en="Mobile (10d) · National ID (13d) · Tax ID (15d)">Mobile (10d) · National ID (13d) · Tax ID (15d)</p>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text-secondary)" data-th="จำนวนเงิน (THB)" data-en="Amount (THB)">Amount (THB)</label>
            <div class="relative">
              <span class="absolute left-4 top-1/2 -translate-y-1/2" style="color:#c0b0a0;font-weight:500">฿</span>
              <input type="number" id="amount" required min="0.01" step="0.01" placeholder="0.00"
                class="w-full border pl-8 pr-4 py-3" style="border-color:#e0d5c8;border-radius:12px;font-size:16px" />
            </div>
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text-secondary)" data-th="อ้างอิง (ไม่บังคับ)" data-en="Reference (optional)">Reference (optional)</label>
            <input type="text" id="reference" maxlength="25" placeholder="INV-2024-001"
              class="w-full border px-4 py-3" style="border-color:#e0d5c8;border-radius:12px;font-size:16px" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text-secondary)" data-th="ชื่อร้าน (ไม่บังคับ)" data-en="Merchant Name (optional)">Merchant Name (optional)</label>
            <input type="text" id="merchant" maxlength="25" placeholder="Your Business"
              class="w-full border px-4 py-3" style="border-color:#e0d5c8;border-radius:12px;font-size:16px" />
          </div>
        </div>

        <button type="submit" id="generateBtn"
          class="w-full chrome-gradient-2 py-3.5 rounded-xl font-bold shadow-lg active:scale-[0.98] transition-all duration-300"
          style="letter-spacing:0.5px"
          data-th="สร้าง QR CODE" data-en="GENERATE QR CODE">
          GENERATE QR CODE
        </button>
      </form>

      <div id="error" class="mt-4 p-3 rounded-xl text-sm hidden" style="background:#fef2f2;border:1px solid #fecaca;color:#dc2626"></div>

      <div id="result" class="mt-6 hidden">
        <div style="border-top:1px solid var(--line);padding-top:24px">
          <div class="grid sm:grid-cols-2 gap-6">
            <div class="flex flex-col items-center">
              <h2 class="text-sm font-semibold mb-3" style="color:var(--text-secondary)" data-th="สแกนเพื่อชำระ" data-en="Scan to Pay">Scan to Pay</h2>
              <div id="qrcode" class="qr-container p-4 rounded-2xl chrome-border shadow-sm" style="background:#faf8f5"></div>
              <div class="mt-4 flex gap-2 w-full no-print">
                <button id="dlPng" class="flex-1 chrome-gradient py-2.5 rounded-xl text-sm font-bold transition active:scale-[0.98]">Download PNG</button>
                <button id="dlPdf" class="flex-1 chrome-gradient py-2.5 rounded-xl text-sm font-bold transition active:scale-[0.98]">Download PDF</button>
              </div>
            </div>

            <div>
              <h2 class="text-sm font-semibold mb-3" style="color:var(--text-secondary)" data-th="รายละเอียดการชำระ" data-en="Payment Details">Payment Details</h2>
              <div class="rounded-xl p-4 chrome-border" style="background:#faf8f5">
                <div class="flex justify-between text-sm py-1.5"><span style="color:var(--text-secondary)" data-th="เลขที่ PromptPay" data-en="PromptPay ID">PromptPay ID</span><span id="dId" class="font-mono font-medium" style="color:var(--text)"></span></div>
                <div class="flex justify-between text-sm py-1.5"><span style="color:var(--text-secondary)" data-th="จำนวนเงิน" data-en="Amount">Amount</span><span id="dAmount" class="font-bold text-lg" style="color:var(--text)"></span></div>
                <div class="flex justify-between text-sm py-1.5"><span style="color:var(--text-secondary)" data-th="อ้างอิง" data-en="Reference">Reference</span><span id="dRef" style="color:var(--text)"></span></div>
                <div class="flex justify-between text-sm py-1.5"><span style="color:var(--text-secondary)" data-th="ร้านค้า" data-en="Merchant">Merchant</span><span id="dMerchant" style="color:var(--text)"></span></div>
                <div class="flex justify-between text-sm py-1.5"><span style="color:var(--text-secondary)" data-th="สกุลเงิน" data-en="Currency">Currency</span><span style="color:var(--text)">THB</span></div>
              </div>
              <div id="verifyBadge" class="mt-3"></div>
              <details class="mt-4">
                <summary class="cursor-pointer text-xs transition" style="color:#c0b0a0" data-th="ดูข้อมูล EMVCo ดิบ" data-en="View raw EMVCo payload">View raw EMVCo payload</summary>
                <pre id="dPayload" class="text-[10px] p-3 rounded-xl mt-2 overflow-x-auto leading-relaxed font-mono chrome-border" style="background:#faf8f5;color:#c0b0a0"></pre>
              </details>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="glass-panel p-4 sm:p-6 mt-6 anim-slide" style="animation-delay:0.3s">
      <h3 class="text-base font-semibold mb-1" style="color:var(--text)" data-th="ตรวจสอบสลิปที่มีอยู่" data-en="Verify Existing Slip">Verify Existing Slip</h3>
      <p class="text-sm mb-4" style="color:var(--text-secondary)" data-th="อัปโหลดรูปภาพสลิป PromptPay (PNG/JPG) เพื่อถอดรหัสและตรวจสอบ" data-en="Upload a PromptPay QR slip image (PNG/JPG) to decode and verify">Upload a PromptPay QR slip image (PNG/JPG) to decode and verify</p>
      <div class="flex gap-2">
        <input type="file" id="uploadSlip" accept="image/png,image/jpeg,image/jpg"
          class="flex-1 px-4 py-2.5 text-sm chrome-border" style="background:#faf8f5;font-size:15px" />
        <button id="verifyUploadBtn"
          class="chrome-gradient px-5 py-2.5 rounded-xl text-sm font-bold transition shrink-0 active:scale-[0.98]"
          style="letter-spacing:0.5px">Verify</button>
      </div>
      <div id="uploadPreview" class="mt-4"></div>
      <div id="uploadResult" class="mt-3 text-sm hidden"></div>
    </div>

  </div>
</div>

<style>
.qr-container canvas { width: 256px !important; height: 256px !important; }
@media (max-width: 640px) {
  .qr-container canvas { width: 200px !important; height: 200px !important; }
}
</style>`

  const scripts = `<script>
const $ = id => document.getElementById(id)
const form = $('form'), err = $('error'), resultDiv = $('result')
const qrContainer = $('qrcode'), dId = $('dId'), dAmount = $('dAmount')
const dRef = $('dRef'), dMerchant = $('dMerchant'), dPayload = $('dPayload')
const badge = $('verifyBadge'), genBtn = $('generateBtn')

function validatePP(id) {
  const n = id.replace(/\\D/g, '')
  if (!n) return false
  if (n.length === 10 && /^[0689]/.test(n)) return true
  if (n.length === 13) return true
  if (n.length === 15) return true
  return false
}

form.addEventListener('submit', async e => {
  e.preventDefault()
  err.classList.add('hidden')
  const rawId = $('ppId').value.trim()
  const amount = parseFloat($('amount').value)
  const ref = $('reference').value.trim()
  const merchant = $('merchant').value.trim()

  if (!validatePP(rawId)) {
    err.textContent = 'Invalid PromptPay ID — must be 10-digit mobile, 13-digit national ID, or 15-digit tax ID'
    err.classList.remove('hidden'); return
  }
  if (isNaN(amount) || amount <= 0) {
    err.textContent = 'Amount must be greater than 0'
    err.classList.remove('hidden'); return
  }
  if (amount > 500000) {
    err.textContent = 'Maximum amount is 500,000 THB'
    err.classList.remove('hidden'); return
  }

  genBtn.disabled = true
  genBtn.textContent = 'GENERATING...'

  try {
    const payload = generateEMVCo(rawId.replace(/\\D/g, ''), amount, ref, merchant)
    qrContainer.innerHTML = ''
    new QRCode(qrContainer, { text: payload, width: 256, height: 256, correctLevel: QRCode.CorrectLevel.M })
    dId.textContent = rawId
    dAmount.textContent = '\u0e3f' + amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })
    dRef.textContent = ref || '\u2014'
    dMerchant.textContent = merchant || '\u2014'
    dPayload.textContent = payload
    resultDiv.classList.remove('hidden')

    badge.innerHTML = '<span class="text-amber-400/70 text-xs">Verifying...</span>'
    try {
      const r = await fetch('/api/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload }), signal: AbortSignal.timeout(5000)
      })
      const j = await r.json()
      badge.innerHTML = j.crcValid
        ? '<span class="inline-flex items-center gap-1 text-emerald-400 text-xs"><svg class="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>EMVCo compliant</span>'
        : '<span class="text-amber-400/70 text-xs">Non-standard payload</span>'
    } catch { badge.innerHTML = '<span class="text-gray-600 text-xs">Verification offline</span>' }
  } catch(e) {
    err.textContent = 'Error: ' + e.message
    err.classList.remove('hidden')
  }
  genBtn.disabled = false
  genBtn.textContent = 'GENERATE QR CODE'
  history.replaceState(null, '', '#generateqr?ppid=' + encodeURIComponent(rawId) + '&amount=' + amount + (ref ? '&ref=' + encodeURIComponent(ref) : '') + (merchant ? '&merchant=' + encodeURIComponent(merchant) : ''))
})

function handleHash() {
  const h = location.hash.slice(1)
  if (!h.startsWith('generateqr')) return
  const p = new URLSearchParams(h.includes('?') ? h.slice(h.indexOf('?')) : '')
  const ppid = p.get('ppid') || ''
  const amount = p.get('amount') || ''
  const ref = p.get('ref') || ''
  const merchant = p.get('merchant') || ''
  if (ppid) {
    $('ppId').value = ppid
    if (amount) $('amount').value = amount
    if (ref) $('reference').value = ref
    if (merchant) $('merchant').value = merchant
    form.requestSubmit()
  }
}

addEventListener('hashchange', handleHash)

function f(id, v) { return id + ('00' + v.length).slice(-2) + v }

function formatTarget(id) {
  const n = id.replace(/[^0-9]/g, '')
  if (n.length >= 13) return n
  return ('0000000000000' + n.replace(/^0/, '66')).slice(-13)
}

function generateEMVCo(id, amount, ref, merchant) {
  const raw = id.replace(/[^0-9]/g, '')
  const targetType = raw.length >= 15 ? '03' : raw.length >= 13 ? '02' : '01'
  const target = formatTarget(id)
  const data = [
    f('00', '01'),
    f('01', amount ? '12' : '11'),
    f('29', f('00', 'A000000677010111') + f(targetType, target)),
    f('58', 'TH'),
    f('53', '764'),
    amount && f('54', amount.toFixed(2)),
  ]
  const dataToCrc = data.filter(Boolean).join('') + '6304'
  const crc = crc16(dataToCrc)
  return dataToCrc + ('0000' + crc.toString(16).toUpperCase()).slice(-4)
}

function crc16(data) {
  let c = 0xFFFF
  for (let i = 0; i < data.length; i++) {
    c ^= data.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF
  }
  return c.toString(16).toUpperCase().padStart(4, '0')
}

$('dlPng').addEventListener('click', () => {
  const c = document.querySelector('#qrcode canvas')
  if (!c) return
  const a = document.createElement('a')
  a.href = c.toDataURL('image/png')
  a.download = 'promptpay_qr.png'
  a.click()
})

$('dlPdf').addEventListener('click', () => {
  const c = document.querySelector('#qrcode canvas')
  if (!c) return
  const { jsPDF } = window.jspdf
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  doc.setFontSize(20).setFont('helvetica', 'bold').setTextColor(45, 106, 79).text('PromptPay Payment Slip', 40, 50)
  doc.setFontSize(9).setTextColor(100).text('Generated: ' + new Date().toLocaleString('th-TH'), 40, 75)
  doc.setFontSize(11).setTextColor(0)
  doc.text('PromptPay ID: ' + $('ppId').value.trim(), 40, 110)
  doc.text('Amount: \u0e3f' + parseFloat($('amount').value).toFixed(2), 40, 135)
  const r = $('reference').value.trim()
  if (r) doc.text('Reference: ' + r, 40, 160)
  doc.addImage(c.toDataURL('image/png'), 'PNG', 40, 190, 200, 200)
  doc.setFontSize(9).setTextColor(150).text('Scan with any Thai banking app', 40, 410)
  doc.save('promptpay_slip.pdf')
})

$('verifyUploadBtn').addEventListener('click', async () => {
  const file = $('uploadSlip').files[0]
  const resultDiv = $('uploadResult')
  const preview = $('uploadPreview')
  const btn = $('verifyUploadBtn')
  if (!file) { resultDiv.textContent = 'Select an image first'; resultDiv.className = 'mt-3 text-sm text-red-400'; resultDiv.classList.remove('hidden'); return }
  btn.disabled = true; btn.textContent = 'VERIFYING...'
  resultDiv.classList.add('hidden')
  try {
    const img = await loadImage(file)
    const canvas = document.createElement('canvas')
    canvas.width = img.width; canvas.height = img.height
    canvas.getContext('2d').drawImage(img, 0, 0)
    preview.innerHTML = '<img src="' + URL.createObjectURL(file) + '" class="max-w-xs rounded-xl chrome-border mt-2" />'
    const imageData = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
    const code = jsQR(imageData.data, canvas.width, canvas.height)
    if (!code) { resultDiv.innerHTML = 'No QR code detected. Try a clearer/brighter image with the QR fully visible.'; resultDiv.className = 'mt-3 text-sm text-red-400'; resultDiv.classList.remove('hidden'); return }
    const payload = code.data
    resultDiv.innerHTML = 'QR decoded (' + payload.length + ' chars)<br><code class="text-[10px] break-all">' + payload.slice(0, 50) + '...</code>'
    resultDiv.className = 'mt-3 text-sm text-emerald-400'
    resultDiv.classList.remove('hidden')
    try {
      const r = await fetch('/api/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload }), signal: AbortSignal.timeout(5000)
      })
      const j = await r.json()
      const isEMVCo = payload.startsWith('000201')
      resultDiv.innerHTML += '<br>' + (isEMVCo && j.crcValid
        ? '<span class="text-emerald-400 font-medium">EMVCo PromptPay compliant' + (j.amount ? ' \u00b7 \u0e3f' + j.amount.toLocaleString('th-TH') : '') + '</span>'
        : isEMVCo
          ? '<span class="text-amber-400/70 font-medium">EMVCo format but CRC mismatch</span>'
          : '<span class="text-gray-500 font-medium">Not a PromptPay QR</span>')
    } catch { resultDiv.innerHTML += '<br><span class="text-gray-600">Verification offline</span>' }
  } catch(e) { resultDiv.textContent = 'Error: ' + e.message; resultDiv.className = 'mt-3 text-sm text-red-400'; resultDiv.classList.remove('hidden') }
  btn.disabled = false; btn.textContent = 'Verify'
})

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}

addEventListener('DOMContentLoaded', handleHash)
if (document.readyState !== 'loading') handleHash()
</script>`

  return layout('PromptPay QR Gateway — Sorayama Chrome', content, 'qr', scripts)
}

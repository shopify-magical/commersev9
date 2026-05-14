import { layout, servicePills, logoHtml } from './layout'

export function billsPage(): string {
  const content = `
<div class="bg-oriental min-h-screen">
  <div class="py-6 sm:py-10 px-4 responsive-pad">
    <div class="max-w-2xl mx-auto">
      <div class="text-center mb-8 anim-fade">
        ${logoHtml(6)}
        <h1 class="text-3xl sm:text-4xl font-black tracking-tight" style="color:var(--text)">Bill Payment</h1>
        <p class="mt-2 text-sm" style="color:var(--text-secondary)">Pay bills via PromptPay</p>
        <div class="flex items-center justify-center gap-2 flex-wrap mt-4">${servicePills('bills')}</div>
      </div>

      <div class="soft-card p-4 sm:p-6 anim-slide">
        <div class="grid gap-4">
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Bill Type</label>
            <select id="billType" class="w-full border px-4 py-3">
              <option value="electricity">Electricity (PEA/MEA)</option>
              <option value="water">Water Supply</option>
              <option value="phone">Landline (TOT)</option>
              <option value="insurance">Insurance</option>
              <option value="credit">Credit Card</option>
              <option value="internet">Internet</option>
              <option value="installment">Installment</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Account / Reference No.</label>
            <input type="text" id="billRef" placeholder="xxx-xxx-xxxxx"
              class="w-full border px-4 py-3" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Amount</label>
            <div class="relative">
              <span class="absolute left-4 top-1/2 -translate-y-1/2" style="color:var(--text-secondary)">฿</span>
              <input type="number" id="billAmount" placeholder="1250.75"
                class="w-full border pl-8 pr-4 py-3" />
            </div>
          </div>
          <button onclick="doBill()" id="billBtn"
            class="w-full chrome-gradient-2 py-3.5 rounded-xl font-bold shadow-lg active:scale-[0.98] transition-all duration-300"
            style="letter-spacing:0.5px">
            GENERATE BILL QR
          </button>
          <div id="billResult" class="hidden"></div>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 anim-slide" style="animation-delay:0.3s">
        <div class="soft-card rounded-2xl p-4 text-center">
          <div class="text-lg font-bold" style="color:var(--text)">Electricity</div>
          <div class="text-xs" style="color:var(--text-secondary)">PEA / MEA</div>
        </div>
        <div class="soft-card rounded-2xl p-4 text-center">
          <div class="text-lg font-bold" style="color:var(--text)">Water</div>
          <div class="text-xs" style="color:var(--text-secondary)">Provincial Water</div>
        </div>
        <div class="soft-card rounded-2xl p-4 text-center">
          <div class="text-lg font-bold" style="color:var(--text)">Insurance</div>
          <div class="text-xs" style="color:var(--text-secondary)">Renew policy</div>
        </div>
      </div>
    </div>
  </div>
</div>`

  const scripts = `<script>
const BILLER_NAMES = { electricity: 'Electricity', water: 'Water Supply', phone: 'TOT', insurance: 'Insurance', credit: 'Credit Card', internet: 'Internet', installment: 'Installment' }

window.doBill = async function() {
  const type = document.getElementById('billType').value
  const ref = document.getElementById('billRef').value.trim()
  const amount = parseFloat(document.getElementById('billAmount').value)
  if (!ref) { alert('Enter reference number'); return }
  if (!amount || amount <= 0) { alert('Enter amount'); return }
  const el = document.getElementById('billResult')
  const btn = document.getElementById('billBtn')
  btn.disabled = true; btn.textContent = 'Generating...'
  el.innerHTML = '<div class="text-sm mt-2" style="color:var(--text-secondary)">Generating...</div>'
  el.classList.remove('hidden')
  try {
    const ppid = '0899999999'
    const payload = generateEMVCo(ppid, amount, ref, BILLER_NAMES[type] || 'Bill')
    el.innerHTML = '<div class="rounded-2xl p-4 mt-2 text-center" style="background:var(--accent);border:1px solid var(--line)">'
      + '<div class="font-medium mb-1" style="color:var(--text)">' + BILLER_NAMES[type] + '</div>'
      + '<div class="text-xs mb-3" style="color:var(--text-secondary)">Ref: ' + ref + '</div>'
      + '<div class="flex justify-center mb-3"><div id="billQr"></div></div>'
      + '<div class="text-2xl font-bold" style="color:var(--text)">฿' + amount.toLocaleString('th-TH', {minimumFractionDigits:2}) + '</div>'
      + '<div class="mt-2 text-[10px]" style="color:var(--text-secondary)">Scan via PromptPay to pay</div>'
      + '</div>'
    setTimeout(() => {
      const c = document.getElementById('billQr')
      if (c) new QRCode(c, { text: payload, width: 180, height: 180, correctLevel: QRCode.CorrectLevel.M })
    }, 100)
  } catch(e) {
    el.innerHTML = '<div class="text-sm mt-2" style="color:#b91c1c">' + e.message + '</div>'
  }
  btn.disabled = false; btn.textContent = 'GENERATE BILL QR'
}

function generateEMVCo(id, amount, ref, merchant) {
  const raw = id.replace(/[^0-9]/g, '')
  const targetType = raw.length >= 15 ? '03' : raw.length >= 13 ? '02' : '01'
  const target = (raw.length >= 13) ? raw : ('0000000000000' + raw.replace(/^0/, '66')).slice(-13)
  const parts = ['000201', amount ? '010212' : '010211']
  const guid = 'A000000677010111'
  const merId = '29' + ('00' + guid.length.toString().padStart(2,'0') + guid + targetType + target.length.toString().padStart(2,'0') + target).length.toString().padStart(2,'0') + '00' + guid.length.toString().padStart(2,'0') + guid + targetType + target.length.toString().padStart(2,'0') + target
  parts.push(merId, '5802TH', '5303764')
  if (amount) parts.push('54' + amount.toFixed(2).length.toString().padStart(2,'0') + amount.toFixed(2))
  const body = parts.join('')
  const dataToCrc = body + '6304'
  let c = 0xFFFF
  for (let i = 0; i < dataToCrc.length; i++) {
    c ^= dataToCrc.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF
  }
  return dataToCrc + c.toString(16).toUpperCase().padStart(4, '0')
}
</script>`

  return layout('Bill Payment — Pay via PromptPay', content, 'bills', scripts)
}

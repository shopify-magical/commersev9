import { layout, servicePills, logoHtml } from './layout'

export function topupPage(): string {
  const content = `
<div class="bg-oriental min-h-screen">
  <div class="py-6 sm:py-10 px-4 responsive-pad">
    <div class="max-w-2xl mx-auto">
      <div class="text-center mb-8 anim-fade">
        ${logoHtml(6)}
        <h1 class="text-3xl sm:text-4xl font-black tracking-tight" style="color:var(--text)">Top Up</h1>
        <p class="mt-2 text-sm" style="color:var(--text-secondary)">Mobile recharge via PromptPay</p>
        <div class="flex items-center justify-center gap-2 flex-wrap mt-4">${servicePills('topup')}</div>
      </div>

      <div class="soft-card p-4 sm:p-6 anim-slide">
        <div class="grid gap-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Country</label>
              <select id="topCountry" class="w-full border px-4 py-3">
                <option value="TH">Thailand</option>
                <option value="MM">Myanmar</option>
                <option value="KH">Cambodia</option>
                <option value="LA">Laos</option>
                <option value="VN">Vietnam</option>
                <option value="CN">China</option>
                <option value="JP">Japan</option>
                <option value="KR">South Korea</option>
                <option value="US">United States</option>
                <option value="UK">United Kingdom</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Operator</label>
              <select id="topOperator" class="w-full border px-4 py-3">
                <option value="ais">AIS</option>
                <option value="true">TrueMove</option>
                <option value="dtac">DTAC</option>
                <option value="nt">NT (CAT)</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Phone Number</label>
            <input type="tel" id="topPhone" placeholder="08x-xxx-xxxx"
              class="w-full border px-4 py-3" />
          </div>
          <div class="grid grid-cols-4 gap-2">
            <div class="rounded-2xl p-3 text-center cursor-pointer" style="background:var(--accent);border:1px solid var(--line)" onclick="setTopup(20)"><div class="font-bold" style="color:var(--text)">฿20</div><div class="text-[10px]" style="color:var(--text-secondary)">top up</div></div>
            <div class="rounded-2xl p-3 text-center cursor-pointer" style="background:var(--accent);border:1px solid var(--line)" onclick="setTopup(50)"><div class="font-bold" style="color:var(--text)">฿50</div><div class="text-[10px]" style="color:var(--text-secondary)">top up</div></div>
            <div class="rounded-2xl p-3 text-center cursor-pointer" style="background:var(--accent);border:1px solid var(--line)" onclick="setTopup(100)"><div class="font-bold" style="color:var(--text)">฿100</div><div class="text-[10px]" style="color:var(--text-secondary)">top up</div></div>
            <div class="rounded-2xl p-3 text-center cursor-pointer" style="background:var(--accent);border:1px solid var(--line)" onclick="setTopup(300)"><div class="font-bold" style="color:var(--text)">฿300</div><div class="text-[10px]" style="color:var(--text-secondary)">top up</div></div>
          </div>
          <button onclick="doTopup()" id="topBtn"
            class="w-full chrome-gradient-2 py-3.5 rounded-xl font-bold shadow-lg active:scale-[0.98] transition-all duration-300"
            style="letter-spacing:0.5px">
            GENERATE TOP UP QR
          </button>
          <div id="topResult" class="hidden"></div>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-3 mt-6 anim-slide" style="animation-delay:0.3s">
        <div class="soft-card rounded-2xl p-3 text-center">
          <div class="text-sm font-bold" style="color:var(--text)">AIS</div>
          <div class="text-[10px]" style="color:var(--text-secondary)">One-2-Call</div>
        </div>
        <div class="soft-card rounded-2xl p-3 text-center">
          <div class="text-sm font-bold" style="color:var(--text)">TrueMove</div>
          <div class="text-[10px]" style="color:var(--text-secondary)">H / ทรูมูฟ</div>
        </div>
        <div class="soft-card rounded-2xl p-3 text-center">
          <div class="text-sm font-bold" style="color:var(--text)">DTAC</div>
          <div class="text-[10px]" style="color:var(--text-secondary)">ดีแทค</div>
        </div>
      </div>
    </div>
  </div>
</div>`

  const scripts = `<script>
function setTopup(amount) {
  const existing = document.getElementById('topAmount')
  if (existing) existing.value = amount
  else {
    const inp = document.createElement('input')
    inp.type = 'hidden'
    inp.id = 'topAmount'
    inp.value = amount
    document.body.appendChild(inp)
  }
  const btns = document.querySelectorAll('.grid-cols-4 > div')
  btns.forEach(b => { b.style.background = 'var(--accent)'; b.style.borderColor = 'var(--line)' })
  event.currentTarget.style.background = 'var(--seafoam)'
  event.currentTarget.style.borderColor = 'var(--seafoam)'
}

window.doTopup = async function() {
  const phone = document.getElementById('topPhone').value.trim()
  const country = document.getElementById('topCountry').value
  const operator = document.getElementById('topOperator')
  const operatorText = operator.options[operator.selectedIndex].text
  const amountEl = document.getElementById('topAmount')
  const amount = amountEl ? parseFloat(amountEl.value) : NaN
  if (!phone) { alert('Enter phone number'); return }
  if (!amount || amount <= 0) { alert('Select or enter amount'); return }
  if (phone.replace(/\\D/g,'').length < 9) { alert('Invalid phone number'); return }
  const el = document.getElementById('topResult')
  const btn = document.getElementById('topBtn')
  btn.disabled = true; btn.textContent = 'Generating...'
  el.innerHTML = '<div class="text-sm mt-2" style="color:var(--text-secondary)">Generating...</div>'
  el.classList.remove('hidden')
  try {
    const clean = phone.replace(/\\D/g,'')
    const ppid = clean.startsWith('0') ? '66' + clean.slice(1) : clean
    const payload = generateEMVCo(ppid, amount, 'TOPUP ' + operatorText, 'Top Up Service')
    el.innerHTML = '<div class="rounded-2xl p-4 mt-2 text-center" style="background:var(--accent);border:1px solid var(--line)">'
      + '<div class="font-medium mb-1" style="color:var(--text)">Top Up ' + operatorText + '</div>'
      + '<div class="text-xs mb-3" style="color:var(--text-secondary)">' + clean + '</div>'
      + '<div class="flex justify-center mb-3"><div id="topQr"></div></div>'
      + '<div class="text-2xl font-bold" style="color:var(--text)">฿' + amount.toLocaleString('th-TH') + '</div>'
      + '<div class="mt-2 text-[10px]" style="color:var(--text-secondary)">Recipient: ' + operatorText + ' (' + country + ')</div>'
      + '<div class="text-[10px]" style="color:var(--text-secondary)">Scan via PromptPay</div>'
      + '</div>'
    setTimeout(() => {
      const c = document.getElementById('topQr')
      if (c) new QRCode(c, { text: payload, width: 180, height: 180, correctLevel: QRCode.CorrectLevel.M })
    }, 100)
  } catch(e) {
    el.innerHTML = '<div class="text-sm mt-2" style="color:#b91c1c">' + e.message + '</div>'
  }
  btn.disabled = false; btn.textContent = 'GENERATE TOP UP QR'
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

  return layout('Top Up — Mobile Recharge via PromptPay', content, 'topup', scripts)
}

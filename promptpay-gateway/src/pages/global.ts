import { layout, servicePills, logoHtml } from './layout'

export function globalPage(): string {
  const content = `
<div class="bg-oriental min-h-screen">
  <div class="py-6 sm:py-10 px-4 responsive-pad">
    <div class="max-w-2xl mx-auto">
      <div class="text-center mb-8 anim-fade">
        ${logoHtml(6)}
        <h1 class="text-3xl sm:text-4xl font-black tracking-tight" style="color:var(--text)">PromptPay Global</h1>
        <p class="mt-2 text-sm" style="color:var(--text-secondary)">Send THB — receiver gets local currency</p>
        <div class="flex items-center justify-center gap-2 flex-wrap mt-4">${servicePills('global')}</div>
      </div>

      <div class="soft-card p-4 sm:p-6 anim-slide">
        <div class="grid gap-4">
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Amount (THB)</label>
            <div class="relative">
              <span class="absolute left-4 top-1/2 -translate-y-1/2" style="color:var(--text-secondary)">฿</span>
              <input type="number" id="globalAmount" required min="1" placeholder="1500"
                class="w-full border pl-8 pr-4 py-3 text-lg" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Target Currency</label>
            <select id="globalCountry" class="w-full border px-4 py-3">
              <option value="USD">United States (USD)</option>
              <option value="JPY">Japan (JPY)</option>
              <option value="EUR">Europe (EUR)</option>
              <option value="GBP">United Kingdom (GBP)</option>
              <option value="CNY">China (CNY)</option>
              <option value="KRW">South Korea (KRW)</option>
              <option value="SGD">Singapore (SGD)</option>
              <option value="MYR">Malaysia (MYR)</option>
              <option value="IDR">Indonesia (IDR)</option>
              <option value="VND">Vietnam (VND)</option>
              <option value="PHP">Philippines (PHP)</option>
              <option value="AUD">Australia (AUD)</option>
              <option value="CHF">Switzerland (CHF)</option>
              <option value="HKD">Hong Kong (HKD)</option>
              <option value="TWD">Taiwan (TWD)</option>
              <option value="INR">India (INR)</option>
              <option value="SAR">Saudi Arabia (SAR)</option>
              <option value="AED">UAE (AED)</option>
            </select>
          </div>
          <button onclick="doPayGlobal()" id="globalBtn"
            class="w-full chrome-gradient-2 py-3.5 rounded-xl font-bold shadow-lg active:scale-[0.98] transition-all duration-300"
            style="letter-spacing:0.5px">
            CALCULATE RATE
          </button>
          <div id="globalResult" class="hidden"></div>
          <div class="grid grid-cols-2 gap-2 text-xs" style="color:var(--text-secondary)">
            <div class="rounded-2xl p-3 text-center" style="background:var(--accent)">
              <div class="font-medium">Rate</div>
              <div id="rateDisplay">—</div>
            </div>
            <div class="rounded-2xl p-3 text-center" style="background:var(--accent)">
              <div class="font-medium">Fee</div>
              <div>1.4%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`

  const scripts = `<script>
const RATES = { USD: 0.028, JPY: 4.21, EUR: 0.026, GBP: 0.022, CNY: 0.20, KRW: 38.2, SGD: 0.037, MYR: 0.12, IDR: 435, VND: 715, PHP: 1.56, AUD: 0.043, CHF: 0.025, HKD: 0.22, TWD: 0.90, INR: 2.33, SAR: 0.105, AED: 0.103 }

document.getElementById('globalCountry').addEventListener('change', function() {
  const rate = RATES[this.value]
  document.getElementById('rateDisplay').textContent = rate ? '1 THB = ' + rate + ' ' + this.value : '—'
})
document.getElementById('globalCountry').dispatchEvent(new Event('change'))

window.doPayGlobal = async function() {
  const amount = parseFloat(document.getElementById('globalAmount').value)
  const target = document.getElementById('globalCountry').value
  if (!amount || amount <= 0) { alert('Enter amount'); return }
  const el = document.getElementById('globalResult')
  const btn = document.getElementById('globalBtn')
  btn.disabled = true; btn.textContent = 'Calculating...'
  el.innerHTML = '<div class="text-sm mt-2" style="color:var(--text-secondary)">Calculating...</div>'
  el.classList.remove('hidden')
  try {
    const res = await fetch('/api/pay-global/convert', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, target })
    })
    const j = await res.json()
    if (!j.success) { el.innerHTML = '<div class="text-sm mt-2" style="color:#b91c1c">' + j.error + '</div>'; btn.disabled = false; btn.textContent = 'CALCULATE RATE'; return }
    const rate = RATES[target]
    const received = (amount * rate).toLocaleString('th-TH', {minimumFractionDigits:2})
    el.innerHTML = '<div class="rounded-2xl p-4 text-sm mt-2" style="background:var(--accent);border:1px solid var(--line)">'
      + '<div class="text-center mb-3"><span class="text-2xl font-bold" style="color:var(--text)">฿' + amount.toLocaleString('th-TH') + '</span><span style="color:var(--text-secondary)" class="mx-2">→</span><span class="text-2xl font-bold" style="color:var(--text)">' + received + ' ' + target + '</span></div>'
      + '<div class="space-y-1.5 text-xs" style="color:var(--text-secondary)">'
      + '<div class="flex justify-between"><span>Rate</span><span class="font-medium" style="color:var(--text)">1 THB = ' + rate + ' ' + target + '</span></div>'
      + '<div class="flex justify-between"><span>Fee</span><span class="font-medium" style="color:var(--text)">' + j.fee + ' THB</span></div>'
      + '<div class="flex justify-between"><span>Delivery</span><span class="font-medium" style="color:var(--text)">' + (j.estimatedDelivery || '1-2 business days') + '</span></div>'
      + '</div>'
      + '<div class="mt-3 text-center text-[10px]" style="color:var(--text-secondary);border-top:1px solid var(--line);padding-top:8px">Ref: ' + j.ref + '</div>'
      + '</div>'
  } catch(e) {
    el.innerHTML = '<div class="text-sm mt-2" style="color:#b91c1c">' + e.message + '</div>'
  }
  btn.disabled = false; btn.textContent = 'CALCULATE RATE'
}
</script>`

  return layout('PromptPay Global — Send Money Abroad', content, 'global', scripts)
}

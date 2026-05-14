import { layout, servicePills, logoHtml } from './layout'

export function invoicePage(): string {
  const content = `
<div class="bg-oriental min-h-screen">
  <div class="py-6 sm:py-10 px-4 responsive-pad">
    <div class="max-w-2xl mx-auto">
      <div class="text-center mb-8 anim-fade">
        ${logoHtml(6)}
        <h1 class="text-3xl sm:text-4xl font-black tracking-tight" style="color:var(--text)">Global Invoice</h1>
        <p class="mt-2 text-sm" style="color:var(--text-secondary)">Bilingual invoice with PromptPay QR</p>
        <div class="flex items-center justify-center gap-2 flex-wrap mt-4">${servicePills('invoice')}</div>
      </div>

      <div class="soft-card p-4 sm:p-6 anim-slide">
        <div class="grid gap-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Buyer Name</label>
              <input type="text" id="invBuyer" placeholder="John from USA"
                class="w-full border px-4 py-3" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Email</label>
              <input type="email" id="invEmail" placeholder="john@example.com"
                class="w-full border px-4 py-3" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Product / Service</label>
            <input type="text" id="invProduct" placeholder="Thai Silk Scarf x 2"
              class="w-full border px-4 py-3" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Amount (THB)</label>
              <div class="relative">
                <span class="absolute left-4 top-1/2 -translate-y-1/2" style="color:var(--text-secondary)">฿</span>
                <input type="number" id="invAmount" placeholder="2500"
                  class="w-full border pl-8 pr-4 py-3" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">VAT (%)</label>
              <input type="number" id="invTax" placeholder="7" value="7"
                class="w-full border px-4 py-3" />
            </div>
          </div>
          <button onclick="doInvoice()" id="invoiceBtn"
            class="w-full chrome-gradient-2 py-3.5 rounded-xl font-bold shadow-lg active:scale-[0.98] transition-all duration-300"
            style="letter-spacing:0.5px">
            GENERATE INVOICE
          </button>
          <div id="invoiceResult" class="hidden"></div>
        </div>
      </div>
    </div>
  </div>
</div>`

  const scripts = `<script>
window.doInvoice = async function() {
  const buyer = document.getElementById('invBuyer').value.trim()
  const email = document.getElementById('invEmail').value.trim()
  const product = document.getElementById('invProduct').value.trim()
  const amount = parseFloat(document.getElementById('invAmount').value)
  const tax = parseFloat(document.getElementById('invTax').value) || 0
  if (!buyer) { alert('Enter buyer name'); return }
  if (!product) { alert('Enter product'); return }
  if (!amount || amount <= 0) { alert('Enter amount'); return }
  const el = document.getElementById('invoiceResult')
  const btn = document.getElementById('invoiceBtn')
  btn.disabled = true; btn.textContent = 'Generating...'
  el.innerHTML = '<div class="text-sm mt-2" style="color:var(--text-secondary)">Generating...</div>'
  el.classList.remove('hidden')
  try {
    const res = await fetch('/api/invoice/generate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ buyer, product, amount, tax })
    })
    const j = await res.json()
    if (!j.success) { el.innerHTML = '<div class="text-sm mt-2" style="color:#b91c1c">' + j.error + '</div>'; btn.disabled = false; btn.textContent = 'GENERATE INVOICE'; return }
    const taxAmt = amount * (tax / 100)
    const total = amount + taxAmt
    el.innerHTML = '<div class="rounded-2xl p-4 mt-2" style="background:var(--accent);border:1px solid var(--line)">'
      + '<div class="flex justify-between items-start mb-3">'
      + '<div><div class="font-bold" style="color:var(--text);font-size:1.125rem">INVOICE</div><div class="text-xs" style="color:var(--text-secondary)">' + j.invoiceNumber + '</div></div>'
      + '<div class="text-right"><div class="text-xs" style="color:var(--text-secondary)">Date</div><div class="text-sm font-medium" style="color:var(--text)">' + j.date + '</div></div>'
      + '</div>'
      + '<div style="border-top:1px solid var(--line);padding-top:12px" class="space-y-2 text-sm">'
      + '<div class="flex justify-between"><span style="color:var(--text-secondary)">Buyer</span><span class="font-medium" style="color:var(--text)">' + buyer + '</span></div>'
      + (email ? '<div class="flex justify-between"><span style="color:var(--text-secondary)">Email</span><span class="font-medium" style="color:var(--text)">' + email + '</span></div>' : '')
      + '<div class="flex justify-between"><span style="color:var(--text-secondary)">Seller</span><span class="font-medium" style="color:var(--text)">' + j.seller + '</span></div>'
      + '<div class="flex justify-between"><span style="color:var(--text-secondary)">Product</span><span class="font-medium" style="color:var(--text)">' + product + '</span></div>'
      + '<div style="border-top:1px solid var(--line);margin:8px 0"></div>'
      + '<div class="flex justify-between"><span style="color:var(--text-secondary)">Subtotal</span><span style="color:var(--text)">฿' + amount.toLocaleString('th-TH', {minimumFractionDigits:2}) + '</span></div>'
      + (tax > 0 ? '<div class="flex justify-between"><span style="color:var(--text-secondary)">VAT ' + tax + '%</span><span style="color:var(--text)">฿' + taxAmt.toLocaleString('th-TH', {minimumFractionDigits:2}) + '</span></div>' : '')
      + '<div class="flex justify-between font-bold text-lg" style="color:var(--text);border-top:1px solid var(--line);padding-top:8px;margin-top:8px"><span>Total</span><span>฿' + total.toLocaleString('th-TH', {minimumFractionDigits:2}) + '</span></div>'
      + '</div>'
      + (j.qrPayload ? '<div class="mt-3 pt-3 text-center" style="border-top:1px solid var(--line)"><div class="text-xs mb-2" style="color:var(--text-secondary)">Scan to pay via PromptPay</div><div id="invoiceQr" class="flex justify-center"></div></div>' : '')
      + '<div class="mt-3 text-[10px] text-center" style="color:var(--text-secondary);border-top:1px solid var(--line);padding-top:8px">Thank you for your business</div>'
      + '</div>'
    if (j.qrPayload) {
      setTimeout(() => {
        const c = document.getElementById('invoiceQr')
        if (c) new QRCode(c, { text: j.qrPayload, width: 120, height: 120, correctLevel: QRCode.CorrectLevel.M })
      }, 100)
    }
  } catch(e) {
    el.innerHTML = '<div class="text-sm mt-2" style="color:#b91c1c">' + e.message + '</div>'
  }
  btn.disabled = false; btn.textContent = 'GENERATE INVOICE'
}
</script>`

  return layout('Global Invoice — Billing for International Clients', content, 'invoice', scripts)
}

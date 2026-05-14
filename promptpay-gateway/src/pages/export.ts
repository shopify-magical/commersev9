import { layout, servicePills, logoHtml } from './layout'

export function exportPage(): string {
  const content = `
<div class="bg-oriental min-h-screen">
  <div class="py-6 sm:py-10 px-4 responsive-pad">
    <div class="max-w-2xl mx-auto">
      <div class="text-center mb-8 anim-fade">
        ${logoHtml(6)}
        <h1 class="text-3xl sm:text-4xl font-black tracking-tight" style="color:var(--text)">Thai Export</h1>
        <p class="mt-2 text-sm" style="color:var(--text-secondary)">Generate export-ready product listings</p>
        <div class="flex items-center justify-center gap-2 flex-wrap mt-4">${servicePills('export')}</div>
      </div>

      <div class="soft-card p-4 sm:p-6 anim-slide">
        <div class="grid gap-4">
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Product Name</label>
            <input type="text" id="exportName" placeholder="Thai Jasmine Rice"
              class="w-full border px-4 py-3" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Price (THB)</label>
              <div class="relative">
                <span class="absolute left-4 top-1/2 -translate-y-1/2" style="color:var(--text-secondary)">฿</span>
                <input type="number" id="exportPrice" placeholder="1500"
                  class="w-full border pl-8 pr-4 py-3" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Weight (kg)</label>
              <input type="number" id="exportWeight" placeholder="1" value="1"
                class="w-full border px-4 py-3" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1.5" style="color:var(--text)">Category</label>
            <select id="exportCategory" class="w-full border px-4 py-3">
              <option value="">Select category</option>
              <option value="food">Food & Snacks</option>
              <option value="rice">Rice & Grains</option>
              <option value="silk">Textiles & Silk</option>
              <option value="herbal">Herbal & Wellness</option>
              <option value="jewelry">Jewelry</option>
              <option value="electronics">Electronics</option>
              <option value="clothing">Fashion</option>
              <option value="other">Other</option>
            </select>
          </div>
          <button onclick="doExport()" id="exportBtn"
            class="w-full chrome-gradient-2 py-3.5 rounded-xl font-bold shadow-lg active:scale-[0.98] transition-all duration-300"
            style="letter-spacing:0.5px">
            GENERATE LISTING
          </button>
          <div id="exportResult" class="hidden"></div>
        </div>
      </div>

      <div class="soft-card p-4 sm:p-6 mt-6 anim-slide" style="animation-delay:0.3s">
        <h3 class="text-sm font-semibold mb-3" style="color:var(--text-secondary)">Quick Fill</h3>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div class="rounded-2xl p-3 text-center cursor-pointer" style="background:var(--accent);border:1px solid var(--line)" onclick="fillExport('Thai Jasmine Rice',2500,5,'rice')">
            <div class="text-xs font-medium" style="color:var(--text)">Jasmine Rice</div>
            <div class="text-[10px]" style="color:var(--text-secondary)">5 kg ฿2,500</div>
          </div>
          <div class="rounded-2xl p-3 text-center cursor-pointer" style="background:var(--accent);border:1px solid var(--line)" onclick="fillExport('Thai Silk Scarf',1800,0.3,'silk')">
            <div class="text-xs font-medium" style="color:var(--text)">Silk Scarf</div>
            <div class="text-[10px]" style="color:var(--text-secondary)">0.3 kg ฿1,800</div>
          </div>
          <div class="rounded-2xl p-3 text-center cursor-pointer" style="background:var(--accent);border:1px solid var(--line)" onclick="fillExport('Green Curry Paste',350,0.5,'food')">
            <div class="text-xs font-medium" style="color:var(--text)">Curry Paste</div>
            <div class="text-[10px]" style="color:var(--text-secondary)">0.5 kg ฿350</div>
          </div>
          <div class="rounded-2xl p-3 text-center cursor-pointer" style="background:var(--accent);border:1px solid var(--line)" onclick="fillExport('Thai Balm',120,0.05,'herbal')">
            <div class="text-xs font-medium" style="color:var(--text)">Thai Balm</div>
            <div class="text-[10px]" style="color:var(--text-secondary)">0.05 kg ฿120</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`

  const scripts = `<script>
function fillExport(name, price, weight, cat) {
  document.getElementById('exportName').value = name
  document.getElementById('exportPrice').value = price
  document.getElementById('exportWeight').value = weight
  document.getElementById('exportCategory').value = cat
}

window.doExport = async function() {
  const name = document.getElementById('exportName').value.trim()
  const price = parseFloat(document.getElementById('exportPrice').value)
  const weight = parseFloat(document.getElementById('exportWeight').value) || 1
  if (!name) { alert('Enter product name'); return }
  if (!price || price <= 0) { alert('Enter price'); return }
  const el = document.getElementById('exportResult')
  const btn = document.getElementById('exportBtn')
  btn.disabled = true; btn.textContent = 'Generating...'
  el.innerHTML = '<div class="text-sm mt-2" style="color:var(--text-secondary)">Generating...</div>'
  el.classList.remove('hidden')
  try {
    const catMap = { rice: 'Rice & Grains', food: 'Food & Snacks', silk: 'Textiles & Silk', herbal: 'Herbal & Wellness', jewelry: 'Jewelry', electronics: 'Electronics', clothing: 'Fashion', other: 'General' }
    const cat = document.getElementById('exportCategory').value || ''
    const res = await fetch('/api/export/generate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, price, weight, category: cat })
    })
    const j = await res.json()
    if (!j.success) { el.innerHTML = '<div class="text-sm mt-2" style="color:#b91c1c">' + j.error + '</div>'; btn.disabled = false; btn.textContent = 'GENERATE LISTING'; return }
    const usdPrice = (price * 0.028).toFixed(2)
    el.innerHTML = '<div class="rounded-2xl p-4 mt-2" style="background:var(--accent);border:1px solid var(--line)">'
      + '<div class="mb-3"><span class="font-bold" style="color:var(--text);font-size:1rem">' + name + '</span></div>'
      + '<div class="text-xs mb-3" style="color:var(--text-secondary)">' + (j.description || catMap[cat] || 'Thai product') + '</div>'
      + '<div class="grid grid-cols-2 gap-2 text-xs">'
      + '<div class="rounded-xl p-2.5" style="background:var(--surface);border:1px solid var(--line)"><span style="color:var(--text-secondary)">Export Price</span><div class="font-semibold" style="color:var(--text)">฿' + price.toLocaleString('th-TH') + ' ($' + usdPrice + ')</div></div>'
      + '<div class="rounded-xl p-2.5" style="background:var(--surface);border:1px solid var(--line)"><span style="color:var(--text-secondary)">HS Code</span><div class="font-semibold" style="color:var(--text)">' + j.hsCode + '</div></div>'
      + '<div class="rounded-xl p-2.5" style="background:var(--surface);border:1px solid var(--line)"><span style="color:var(--text-secondary)">Shipping</span><div class="font-semibold" style="color:var(--text)">' + j.shipping + '</div></div>'
      + '<div class="rounded-xl p-2.5" style="background:var(--surface);border:1px solid var(--line)"><span style="color:var(--text-secondary)">Origin</span><div class="font-semibold" style="color:var(--text)">Thailand</div></div>'
      + '</div>'
      + '<div class="mt-3 pt-2 flex justify-between text-[10px]" style="color:var(--text-secondary);border-top:1px solid var(--line)"><span>' + (catMap[cat] || '') + '</span><span>Ref: ' + j.ref + '</span></div>'
      + '</div>'
  } catch(e) {
    el.innerHTML = '<div class="text-sm mt-2" style="color:#b91c1c">' + e.message + '</div>'
  }
  btn.disabled = false; btn.textContent = 'GENERATE LISTING'
}
</script>`

  return layout('Thai Export — Sell to the World', content, 'export', scripts)
}

export const htmlTemplate = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=yes" />
  <title>PromptPay Gateway — QR Generator & Scanner</title>
  
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <script src="/qrcode.min.js"></script>
  <script src="/jsqr.min.js"></script>
  
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Inter', sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; }
    .glass-card { background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(10px); border: 1px solid rgba(255, 255, 255, 0.2); }
    .btn-primary { background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); transition: all 0.3s ease; }
    .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 10px 25px -5px rgba(99, 102, 241, 0.4); }
    .spinner { border: 3px solid rgba(255,255,255,0.3); border-radius: 50%; border-top: 3px solid white; width: 24px; height: 24px; animation: spin 0.6s linear infinite; display: inline-block; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .toast { position: fixed; bottom: 20px; right: 20px; background: #10b981; color: white; padding: 12px 20px; border-radius: 12px; z-index: 1000; animation: slideIn 0.3s ease; }
    @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    input:focus { outline: none; border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    .qr-wrapper { background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); padding: 20px; border-radius: 20px; }
    @media (max-width: 640px) { .qr-wrapper canvas { width: 200px !important; height: 200px !important; } }
  </style>
</head>
<body>
  <nav class="bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-50">
    <div class="max-w-6xl mx-auto px-4 py-4">
      <div class="flex justify-between items-center">
        <div class="flex items-center space-x-3">
          <div class="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
            <i class="fas fa-qrcode text-white text-sm"></i>
          </div>
          <span class="font-bold text-xl">PromptPay<span class="text-indigo-600">Gateway</span></span>
        </div>
        <div class="flex items-center space-x-4">
          <a href="/" class="text-gray-700 hover:text-indigo-600">Home</a>
          <a href="/global" class="text-gray-700 hover:text-indigo-600">Global</a>
          <button id="langToggle" class="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-medium">ไทย</button>
        </div>
      </div>
    </div>
  </nav>

  <div class="max-w-6xl mx-auto px-4 py-12">
    <div class="text-center mb-10">
      <div class="inline-block mb-4 px-4 py-1 bg-white/20 backdrop-blur rounded-full text-white text-sm">🇹🇭 Thailand National Payment System</div>
      <h1 class="text-5xl font-bold text-white mb-4">PromptPay QR Gateway</h1>
      <p class="text-white/80 text-lg">Generate and verify PromptPay QR codes instantly</p>
    </div>

    <!-- Main Card - QR Generator -->
    <div class="glass-card shadow-2xl overflow-hidden mb-8">
      <div class="grid lg:grid-cols-2 gap-8 p-8">
        <div>
          <h2 class="text-2xl font-bold mb-6"><i class="fas fa-credit-card text-indigo-600 mr-2"></i>Generate QR Code</h2>
          <form id="form" class="space-y-5">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">PromptPay ID *</label>
              <input type="tel" id="ppId" required placeholder="0812345678" class="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 transition">
              <p class="text-xs text-gray-500 mt-1">Mobile (10 digits) · National ID (13) · Tax ID (15)</p>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Amount (THB) *</label>
              <div class="relative">
                <span class="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">฿</span>
                <input type="number" id="amount" required min="0.01" step="0.01" placeholder="0.00" class="w-full pl-8 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 transition">
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div><label class="block text-sm font-medium text-gray-700 mb-2">Reference</label><input type="text" id="reference" placeholder="INV-001" class="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 transition"></div>
              <div><label class="block text-sm font-medium text-gray-700 mb-2">Merchant</label><input type="text" id="merchant" placeholder="Your Store" class="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 transition"></div>
            </div>
            <button type="submit" id="generateBtn" class="btn-primary w-full text-white font-semibold py-3.5 rounded-xl flex items-center justify-center space-x-2"><i class="fas fa-qrcode"></i><span>Generate QR Code</span></button>
          </form>
          <div id="error" class="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm hidden"></div>
        </div>

        <div id="result" class="hidden">
          <div class="bg-gray-50 rounded-2xl p-6">
            <h3 class="text-xl font-bold mb-4"><i class="fas fa-check-circle text-green-500 mr-2"></i>Payment Details</h3>
            <div class="qr-wrapper flex justify-center mb-6"><div id="qrcode" class="bg-white p-4 rounded-xl shadow-lg"></div></div>
            <div class="space-y-3">
              <div class="flex justify-between py-2 border-b"><span class="text-gray-600">PromptPay ID</span><span id="dId" class="font-mono font-medium"></span></div>
              <div class="flex justify-between py-2 border-b"><span class="text-gray-600">Amount</span><span id="dAmount" class="font-bold text-2xl text-indigo-600"></span></div>
              <div class="flex justify-between py-2 border-b"><span class="text-gray-600">Reference</span><span id="dRef"></span></div>
              <div class="flex justify-between py-2"><span class="text-gray-600">Currency</span><span>Thai Baht (THB)</span></div>
            </div>
            <div class="mt-6 flex gap-3">
              <button id="dlPng" class="flex-1 bg-gray-200 hover:bg-gray-300 py-2 rounded-xl transition"><i class="fas fa-image mr-1"></i>PNG</button>
              <button id="dlPdf" class="flex-1 bg-gray-200 hover:bg-gray-300 py-2 rounded-xl transition"><i class="fas fa-file-pdf mr-1"></i>PDF</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Verify Section with QR Scanner -->
    <div class="glass-card p-8">
      <h2 class="text-2xl font-bold mb-4"><i class="fas fa-camera text-indigo-600 mr-2"></i>Scan & Verify Payment Slip</h2>
      <p class="text-gray-600 mb-4">Upload a PromptPay QR slip image (PNG/JPG) to decode and verify the payment</p>
      
      <div class="flex flex-col sm:flex-row gap-4">
        <input type="file" id="uploadSlip" accept="image/png,image/jpeg,image/jpg" class="flex-1 px-4 py-2.5 rounded-xl border-2 border-gray-200">
        <button id="verifyUploadBtn" class="btn-primary px-6 py-2.5 rounded-xl text-white font-medium"><i class="fas fa-search mr-1"></i>Verify Slip</button>
      </div>
      
      <div id="uploadPreview" class="mt-4"></div>
      <div id="uploadResult" class="mt-3 text-sm hidden"></div>
      
      <!-- Camera scanner option -->
      <div class="mt-6 pt-6 border-t border-gray-200">
        <p class="text-sm text-gray-600 mb-3"><i class="fas fa-video mr-1"></i> Or scan directly with camera:</p>
        <button id="startCameraBtn" class="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-xl transition"><i class="fas fa-camera mr-1"></i>Open Camera Scanner</button>
        <div id="cameraPreview" class="mt-4 hidden">
          <video id="video" class="rounded-xl shadow-lg w-full max-w-md" autoplay playsinline></video>
          <canvas id="canvas" class="hidden"></canvas>
          <button id="stopCameraBtn" class="mt-2 text-red-600 text-sm">Stop Camera</button>
        </div>
      </div>
    </div>
  </div>

  <script>
    let currentLang = 'en';
    let cameraActive = false;
    let videoStream = null;
    
    // Language toggle
    document.getElementById('langToggle').onclick = () => {
      currentLang = currentLang === 'en' ? 'th' : 'en';
      document.getElementById('langToggle').textContent = currentLang === 'en' ? 'ไทย' : 'EN';
    };
    
    // QR Code Generation
    document.getElementById('form').onsubmit = async (e) => {
      e.preventDefault();
      const ppid = document.getElementById('ppId').value.trim();
      const amount = parseFloat(document.getElementById('amount').value);
      if (!ppid || !amount) { showToast('Please fill required fields', 'error'); return; }
      
      const btn = document.getElementById('generateBtn');
      btn.disabled = true;
      btn.innerHTML = '<div class="spinner"></div><span> Generating...</span>';
      
      try {
        const res = await fetch('/api/generate?ppid=' + encodeURIComponent(ppid) + '&amount=' + amount);
        const data = await res.json();
        if (data.success) {
          document.getElementById('qrcode').innerHTML = '';
          new QRCode(document.getElementById('qrcode'), { text: data.payload, width: 256, height: 256 });
          document.getElementById('dId').innerText = data.ppid;
          document.getElementById('dAmount').innerText = '฿' + amount.toFixed(2);
          document.getElementById('dRef').innerText = document.getElementById('reference').value || '—';
          document.getElementById('result').classList.remove('hidden');
          showToast('QR Code generated successfully!', 'success');
        }
      } catch(err) { showToast('Error: ' + err.message, 'error'); }
      finally { btn.disabled = false; btn.innerHTML = '<i class=\"fas fa-qrcode\"></i><span> Generate QR Code</span>'; }
    };
    
    // Download PNG
    document.getElementById('dlPng')?.addEventListener('click', () => {
      const canvas = document.querySelector('#qrcode canvas');
      if (canvas) { const link = document.createElement('a'); link.download = 'promptpay_qr.png'; link.href = canvas.toDataURL(); link.click(); showToast('PNG downloaded!', 'success'); }
    });
    
    // QR Code Scanner from uploaded image
    document.getElementById('verifyUploadBtn').addEventListener('click', async () => {
      const file = document.getElementById('uploadSlip').files[0];
      const resultDiv = document.getElementById('uploadResult');
      const preview = document.getElementById('uploadPreview');
      
      if (!file) { showToast('Select an image first', 'error'); return; }
      
      const btn = document.getElementById('verifyUploadBtn');
      btn.disabled = true;
      btn.innerHTML = '<div class="spinner"></div><span> Scanning...</span>';
      resultDiv.classList.add('hidden');
      
      try {
        const img = await loadImage(file);
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        
        preview.innerHTML = '<img src="' + URL.createObjectURL(file) + '" class="max-w-xs rounded-xl border mt-2" />';
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, canvas.width, canvas.height);
        
        if (!code) {
          resultDiv.innerHTML = '<div class="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600">❌ No QR code detected. Try a clearer image with the QR fully visible.</div>';
          resultDiv.classList.remove('hidden');
          showToast('No QR code detected', 'error');
          return;
        }
        
        resultDiv.innerHTML = '<div class="p-3 bg-green-50 border border-green-200 rounded-xl text-green-600">✅ QR Decoded!<br><code class="text-xs break-all mt-2 block">' + code.data + '</code></div>';
        resultDiv.classList.remove('hidden');
        
        // Verify with API
        try {
          const verifyRes = await fetch('/api/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ payload: code.data })
          });
          const verifyData = await verifyRes.json();
          if (verifyData.valid) {
            resultDiv.innerHTML += '<div class="mt-2 p-2 bg-emerald-100 rounded-lg text-emerald-700">✓ Valid PromptPay QR! Amount: ฿' + (verifyData.amount || '?') + '</div>';
            showToast('Valid PromptPay QR Code!', 'success');
          } else {
            resultDiv.innerHTML += '<div class="mt-2 p-2 bg-yellow-100 rounded-lg text-yellow-700">⚠ QR code found but not a valid PromptPay format</div>';
          }
        } catch(e) {
          resultDiv.innerHTML += '<div class="mt-2 p-2 bg-gray-100 rounded-lg text-gray-600">ℹ Local verification only</div>';
        }
      } catch(e) {
        resultDiv.innerHTML = '<div class="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600">Error: ' + e.message + '</div>';
        resultDiv.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-search mr-1"></i>Verify Slip';
      }
    });
    
    // Camera scanner
    document.getElementById('startCameraBtn').onclick = async () => {
      const cameraDiv = document.getElementById('cameraPreview');
      const video = document.getElementById('video');
      
      try {
        videoStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.srcObject = videoStream;
        cameraDiv.classList.remove('hidden');
        cameraActive = true;
        startScanning();
      } catch(err) {
        showToast('Camera access denied or not available', 'error');
      }
    };
    
    document.getElementById('stopCameraBtn').onclick = () => {
      if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
        videoStream = null;
      }
      document.getElementById('cameraPreview').classList.add('hidden');
      cameraActive = false;
    };
    
    function startScanning() {
      const video = document.getElementById('video');
      const canvas = document.getElementById('canvas');
      const ctx = canvas.getContext('2d');
      
      function scanFrame() {
        if (!cameraActive) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, canvas.width, canvas.height);
          
          if (code) {
            document.getElementById('uploadResult').innerHTML = '<div class="p-3 bg-green-50 border border-green-200 rounded-xl text-green-600">📱 QR Detected!<br><code class="text-xs break-all mt-2 block">' + code.data.substring(0, 100) + '...</code></div>';
            document.getElementById('uploadResult').classList.remove('hidden');
            showToast('QR Code detected!', 'success');
            // Stop scanning after detection
            if (videoStream) {
              videoStream.getTracks().forEach(track => track.stop());
              videoStream = null;
            }
            cameraActive = false;
            document.getElementById('cameraPreview').classList.add('hidden');
            return;
          }
        }
        requestAnimationFrame(scanFrame);
      }
      scanFrame();
    }
    
    function loadImage(file) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = URL.createObjectURL(file);
      });
    }
    
    function showToast(msg, type = 'success') {
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.style.background = type === 'error' ? '#ef4444' : '#10b981';
      toast.innerText = msg;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 3000);
    }
  </script>
</body>
</html>
`;

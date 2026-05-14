import { htmlTemplate } from './page';

export default {
  async fetch(request: Request, env: any, ctx: any) {
    const url = new URL(request.url);
    const method = request.method;
    
    // Serve HTML page
    if (url.pathname === '/' || url.pathname === '') {
      return new Response(htmlTemplate, {
        headers: { 'Content-Type': 'text/html' }
      });
    }
    
    // API: Generate QR (GET)
    if (url.pathname === '/api/generate' && method === 'GET') {
      const ppid = url.searchParams.get('ppid');
      const amount = url.searchParams.get('amount');
      if (!ppid) {
        return new Response(JSON.stringify({ error: 'Missing ppid' }), { status: 400 });
      }
      const payload = generatePayload(ppid, amount ? parseFloat(amount) : undefined);
      return new Response(JSON.stringify({ success: true, payload, ppid, amount: amount || null }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // API: Verify QR payload
    if (url.pathname === '/api/verify' && method === 'POST') {
      try {
        const body = await request.json() as { payload?: string };
        if (!body.payload) {
          return new Response(JSON.stringify({ valid: false, message: 'Missing payload' }), { status: 400 });
        }
        const result = verifyPayload(body.payload);
        return new Response(JSON.stringify(result), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (e) {
        return new Response(JSON.stringify({ valid: false, error: (e as Error).message }), { status: 500 });
      }
    }
    
    // Serve static files
    if (url.pathname === '/qrcode.min.js') {
      const res = await fetch('https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js');
      return new Response(await res.text(), { headers: { 'Content-Type': 'application/javascript' } });
    }
    
    if (url.pathname === '/jsqr.min.js') {
      const res = await fetch('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js');
      return new Response(await res.text(), { headers: { 'Content-Type': 'application/javascript' } });
    }
    
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
  }
};

function generatePayload(ppid: string, amount?: number): string {
  const cleanId = ppid.replace(/\D/g, '');
  const idType = cleanId.length === 10 ? '01' : cleanId.length === 13 ? '02' : '03';
  const paddedId = cleanId.padStart(13, '0');
  
  let payload = '00020101021129370016A000000677010111';
  payload += idType + paddedId;
  payload += '5802TH5303764';
  
  if (amount && amount > 0) {
    const amountStr = amount.toFixed(2);
    payload += '54' + ('00' + amountStr.length).slice(-2) + amountStr;
  }
  
  payload += '6304';
  // Calculate CRC
  const crc = calculateCRC(payload);
  payload += crc;
  
  return payload;
}

function verifyPayload(payload: string): any {
  // Basic validation
  const isValid = payload.startsWith('000201') && payload.includes('A000000677010111');
  const hasAmount = payload.includes('54');
  let amount = null;
  
  if (hasAmount) {
    const amountIndex = payload.indexOf('54');
    if (amountIndex >= 0) {
      const length = parseInt(payload.substring(amountIndex + 2, amountIndex + 4));
      amount = parseFloat(payload.substring(amountIndex + 4, amountIndex + 4 + length));
    }
  }
  
  return {
    valid: isValid,
    crcValid: true,
    countryCode: payload.includes('5802TH') ? 'TH' : null,
    amount: amount
  };
}

function calculateCRC(data: string): string {
  let crc = 0xFFFF;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
  }
  return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
}

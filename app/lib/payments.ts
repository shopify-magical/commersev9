export interface PaymentMethod {
  id: string
  name: string
  country: string
  icon: string
  description: string
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'promptpay',
    name: 'PromptPay',
    country: 'Thailand',
    icon: '🏧',
    description: 'Scan QR with any Thai banking app',
  },
  {
    id: 'truemoney',
    name: 'TrueMoney Wallet',
    country: 'Thailand',
    icon: '📱',
    description: 'Pay with TrueMoney Wallet',
  },
  {
    id: 'gopay',
    name: 'GoPay',
    country: 'Indonesia',
    icon: '🟢',
    description: 'Pay with GoPay wallet',
  },
  {
    id: 'dana',
    name: 'DANA',
    country: 'Indonesia',
    icon: '🔵',
    description: 'Pay with DANA wallet',
  },
  {
    id: 'ovo',
    name: 'OVO',
    country: 'Indonesia',
    icon: '🟣',
    description: 'Pay with OVO wallet',
  },
  {
    id: 'tng',
    name: 'Touch \'n Go eWallet',
    country: 'Malaysia',
    icon: '🟦',
    description: 'Pay with TnG eWallet',
  },
  {
    id: 'fpx',
    name: 'FPX Online Banking',
    country: 'Malaysia',
    icon: '🏦',
    description: 'Pay via Malaysian online banking',
  },
  {
    id: 'gcash',
    name: 'GCash',
    country: 'Philippines',
    icon: '🔷',
    description: 'Pay with GCash wallet',
  },
  {
    id: 'momo',
    name: 'MoMo',
    country: 'Vietnam',
    icon: '🟪',
    description: 'Pay with MoMo e-wallet',
  },
  {
    id: 'vnpay',
    name: 'VNPay',
    country: 'Vietnam',
    icon: '🏛️',
    description: 'Pay via VNPay ATM / banking',
  },
  {
    id: 'paynow',
    name: 'PayNow',
    country: 'Singapore',
    icon: '🇸🇬',
    description: 'Scan PayNow QR with any SG banking app',
  },
  {
    id: 'grabpay',
    name: 'GrabPay',
    country: 'Regional',
    icon: '🟩',
    description: 'Pay with GrabPay wallet',
  },
]

export function normalizePhone(input: unknown): string {
  let digits = String(input ?? '').replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`
  }
  if (digits.length === 10 && digits.startsWith('9')) {
    digits = `7${digits}`
  }
  return digits
}

export function isValidPhone(digits: string): boolean {
  return /^\d{10,15}$/.test(digits)
}

export function formatPhone(digits: string): string {
  if (/^7\d{10}$/.test(digits)) {
    return `+7 ${digits.slice(1, 4)} ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9)}`
  }
  if (/^375\d{9}$/.test(digits)) {
    return `+375 ${digits.slice(3, 5)} ${digits.slice(5, 8)}-${digits.slice(8, 10)}-${digits.slice(10)}`
  }
  return digits ? `+${digits}` : ''
}

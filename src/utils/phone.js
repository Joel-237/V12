function normalizePhone(phone) {
  if (!phone) return '';
  let cleaned = phone.replace(/[^0-9]/g, '');
  // Supprime le préfixe @s.whatsapp.net si présent
  cleaned = cleaned.replace(/@s\.whatsapp\.net$/, '');
  return cleaned;
}

function isValidPhone(phone) {
  const normalized = normalizePhone(phone);
  return normalized.length >= 8 && normalized.length <= 15;
}

module.exports = { normalizePhone, isValidPhone };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim());
}

function isNotFutureDate(value) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  return date.getTime() <= todayEnd.getTime();
}

function getRequestBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return null;
  }
  return body;
}

module.exports = {
  EMAIL_REGEX,
  isValidEmail,
  isNotFutureDate,
  getRequestBody,
};

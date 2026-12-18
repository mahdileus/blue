const validateEmail = (email) => {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email);
};

const validatePhone = (phone) => {
  const pattern = /^(?:\+98|0)?9\d{9}$/;
  return pattern.test(phone);
};

const validatePassword = (password) => {
  return typeof password === "string" && password.length >= 8;
};


export { validateEmail, validatePhone, validatePassword };

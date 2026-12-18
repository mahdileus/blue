export const setField = (field, value) => ({
  type: "SET_FIELD",
  field,
  value,
});


export const showPassword = () => {
  return {
    type: "SHOW_PASSWORD",
  };
};

export const showOtp = () => {
  return {
    type: "SHOW_OTP",
  };
};

export const hideOtp = () => {
  return {
    type: "HIDE_OTP",
  };
};

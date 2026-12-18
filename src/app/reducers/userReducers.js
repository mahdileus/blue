import { useReducer } from "react";

const userReducer =( state, action) => {
  switch (action.type) {
    // تغییر مقدار فیلدهای ورودی
    case "SET_FIELD":
      return { ...state, [action.field]: action.value };

    // فعال‌سازی ثبت‌نام با رمز
    case "SHOW_PASSWORD":
      return { ...state, isRegisterWithPass: true };

    // فعال‌سازی ثبت‌نام با OTP
    case "SHOW_OTP":
      return { ...state, isRegisterWithOtp: true };

    // پنهان کردن فرم OTP
    case "HIDE_OTP":
      return { ...state, isRegisterWithOtp: false };

    default:
      return state;
  }
}
export default userReducer ;
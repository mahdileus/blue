const swal = require("sweetalert");

const showSwal = (title, icon, buttonText, callback) => {
  swal({
    title: title,
    icon: icon,
    buttons: {
      cancel: "انصراف",
      confirm: {
        text: buttonText,
        value: true, // این باعث می‌شود نتیجه promise برابر true باشد
      },
    },
  }).then((value) => {
    // اگر کاربر روی دکمه تایید (که مقدارش true است) کلیک کرد
    if (value === true && typeof callback === "function") {
      callback();
    }
  });
};

export { showSwal };

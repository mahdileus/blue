// services/sms.service.js
export async function sendSMS(phone, message) {
  try {
    // اینجا از API فراز اس ام اس استفاده کن
    // معمولا یک fetch ساده به endpoint فراز اس ام اس است
    console.log(`Sending SMS to ${phone}: ${message}`);
    
    // مثال (باید طبق مستندات فراز اس ام اس جایگذاری کنی):
    /*
    await fetch('https://ippanel.com/services.jspd', {
      method: 'POST',
      body: JSON.stringify({ ... })
    });
    */
    return true;
  } catch (error) {
    console.error('SMS Service Error:', error);
    return false;
  }
}

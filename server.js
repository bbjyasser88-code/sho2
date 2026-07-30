// خادم وسيط بسيط (Node.js + Express)
// المهمة: استقبال بيانات نموذج التواصل (اسم، بريد، رسالة) وإرسالها عبر Resend API
// بدون كشف مفتاح Resend API للمتصفح.

const express = require("express");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors()); // يمكنك تقييده لاحقًا لدومين موقعك فقط بدل السماح للجميع

// اقرأ القيم الحساسة من متغيرات البيئة (Environment Variables) في إعدادات Render
// لا تكتب المفتاح مباشرة في الكود أبدًا
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const TO_EMAIL = process.env.TO_EMAIL;       // بريدك الذي تريد استقبال الرسائل عليه
const FROM_EMAIL = process.env.FROM_EMAIL;   // بريد مُتحقق منه في Resend (مثال: onboarding@yourdomain.com)

app.post("/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body;

    // تحقق أساسي من المدخلات
    if (!name || !email || !message) {
      return res.status(400).json({ error: "جميع الحقول مطلوبة" });
    }
    if (message.length > 10) {
      return res.status(400).json({ error: "الرسالة يجب ألا تتجاوز 10 أحرف" });
    }

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: TO_EMAIL,
        subject: "رسالة جديدة من نموذج التواصل",
        html: `
          <p><strong>الاسم:</strong> ${escapeHtml(name)}</p>
          <p><strong>البريد:</strong> ${escapeHtml(email)}</p>
          <p><strong>الرسالة:</strong> ${escapeHtml(message)}</p>
        `
      })
    });

    if (!resendResponse.ok) {
      const errData = await resendResponse.text();
      console.error("Resend error:", errData);
      return res.status(502).json({ error: "فشل إرسال البريد" });
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "حدث خطأ في الخادم" });
  }
});

// حماية بسيطة من هجمات XSS عبر تنظيف المدخلات قبل وضعها في HTML
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

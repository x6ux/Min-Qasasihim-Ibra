# نشر من قصصهم عبرة على الإنترنت (GitHub + Render + MongoDB Atlas)

الفكرة: GitHub يخزّن الكود، وRender يشغّل الخادم (ويقدّم الموقع نفسه من `backend/web`)، وMongoDB Atlas هي قاعدة البيانات.
النتيجة: رابط واحد يفتح الموقع كامل.

## 1) قاعدة البيانات (MongoDB Atlas، مجانية)
1. سجّل في https://www.mongodb.com/cloud/atlas وأنشئ Cluster مجاني (M0).
2. من **Database Access** أنشئ مستخدم (اسم + كلمة سر) واحفظهم.
3. من **Network Access** اختر **Add IP Address** ثم **Allow access from anywhere** (`0.0.0.0/0`)، لأن Render ما له IP ثابت في الباقة المجانية.
4. من **Connect → Drivers** انسخ رابط الاتصال، شكله:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/`
   وبدّل `USER` و`PASSWORD` بالقيم الحقيقية (لو في كلمة السر رموز خاصة مثل `@` أو `#` رمّزها).

## 2) رفع الكود على GitHub
قبل الرفع تأكد أن `.env` ما يُرفع (أضفته في `.gitignore`):
```powershell
cd "C:\Users\alsha\OneDrive\Desktop\New folder\isl"
git init
git add .
git status
```
في نتيجة `git status` ما لازم يظهر أي ملف اسمه `.env`. بعدها:
```powershell
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO.git
git push -u origin main
```
(أنشئ المستودع فاضي على github.com أول، وبدّل `USERNAME/REPO`.)

مهم: لا تحذف مجلد `backend/web`، فهو الموقع الجاهز اللي يقدّمه الخادم.

## 3) الاستضافة على Render
1. سجّل في https://render.com واربطه بحساب GitHub.
2. **New → Blueprint** واختر المستودع. Render يقرأ ملف `render.yaml` ويجهّز الخدمة.
3. يطلب منك قيمة `MONGO_URL`: الصق رابط Atlas من الخطوة 1.
4. `OPENAI_API_KEY` اختياري (لقراءة القصص بصوت). اتركه فاضي لو ما تبيه.
5. اضغط **Apply** وانتظر البناء. بعدها تفتح الرابط (شكله `https://min-qasasihim-ibrah.onrender.com`).

ملاحظة عن الباقة المجانية: الخدمة تنام بعد فترة بدون استخدام، فأول فتح بعدها يتأخر قرابة دقيقة.

## 4) تأكد أنه شغّال
- افتح `الرابط/api/prophets` وتشوف قائمة الأنبياء.
- افتح `الرابط` وتصفّح الصفحات: الأنبياء، المصحف، الأذكار، الأطفال.
- جرّب تقييم أو مرحلة أطفال، وارجع بعد تحديث الصفحة لتتأكد أن الحفظ يشتغل (يعني أنه واصل لقاعدة Atlas).

## تحديث الموقع بعدين
لو غيّرت شي في الواجهة (`frontend`) لازم تعيد بناء نسخة الويب داخل `backend/web` قبل الرفع. من مجلد `frontend`:
```powershell
Remove-Item -Recurse -Force ..\backend\web
$orig = Get-Content .env -Raw
Set-Content .env "EXPO_PUBLIC_BACKEND_URL=" -NoNewline
npx expo export --platform web --clear --output-dir ..\backend\web
Set-Content .env $orig -NoNewline
```
(القيمة الفاضية تخلي الموقع يكلّم نفس العنوان اللي فتحته منه.)

مهم بعد كل بناء: غيّر اسم المجلد `backend\web\assets\node_modules` إلى `vendor`، وبدّل النص `assets/node_modules` بـ`assets/vendor` داخل ملف `backend\web\_expo\static\js\web\entry-*.js`. السبب: أي مجلد اسمه `node_modules` يُستبعد عند الرفع، فتختفي الخطوط والأيقونات (تظهر مربعات). ثم `git add . && git commit && git push` وRender ينشر تلقائياً.

## ملاحظات
- التقييمات وتقدّم الأطفال تُحفظ في Atlas، فتبقى بعد إعادة تشغيل الخادم.
- ما جرّبت النشر فعلياً ولا الخادم مع MongoDB حقيقي (اختباراتي كانت على قاعدة وهمية بالذاكرة)، فلو ظهر خطأ في أول تشغيل شوف **Logs** في Render وأرسله لي.
- الأذكار والأطفال والمصحف ما تحتاج مفاتيح. فقط قراءة القصص بالصوت تحتاج `OPENAI_API_KEY`.

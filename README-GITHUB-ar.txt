قِس وصمّم v4.53-0400 | التجربة على الكمبيوتر والرفع إلى GitHub Pages

١. فك الضغط عن الحزمة كاملة. للتجربة قبل النشر افتح room-plan.html في Chrome. اختبر بلان غرفة بـ٥ حيطات وصدّر DXF، أو اختار مستطيل وجرب توزيع الأثاث وحفظ JSON. داخل النظام الرئيسي نفس المزايا موجودة في «قِس وصمّم».
٢. في المستودع https://github.com/ahmedkopho-bit/room-3d شوف مصدر النشر الحالي من Settings > Pages. لا تغيّر الفرع أو المجلد لمجرد التحديث. اعمل نسخة احتياطية أو فرعًا قبل التعديل.
٣. ارفع الست ملفات التالية فقط إلى المجلد المنشور الذي يحتوي index.html الحالي: index.html، ar-measure.html، room-plan.html، room-plan.js، kitchen-plan.js (خمسة ملفات في نفس المكان)، وtpl/index.html (استبدل index.html داخل مجلد tpl فقط). لا ترفع ZIP نفسه، ولا تحذف ملفات أو مجلدات المشاريع المنشورة. لا ترفع توكنات أو ملفات عملاء. هذه الخطوات تفترض النسخة المنشورة v4.50-0100 أو أحدث من نفس الحزمة؛ لو تغيّر الموقع من وقتها راجع الفرق قبل استبدال الملفات.
٤. بعد Commit ونجاح نشر Pages، افتح https://ahmedkopho-bit.github.io/room-3d/ وتأكد أن الفوتر v4.53-0400. افتح «قِس وصمّم» أو اضغط أيقونة «رفع مقاسات» لفتح البلان منفصلًا. اختبر DXF وSTEP وتسجيل عنصر من الموقع. لو جربت الكاميرا، افتح https://ahmedkopho-bit.github.io/room-3d/ar-measure.html في Chrome على أندرويد مباشرة، مش من عارض واتساب. لو AR مافتحش استخدم الإدخال اليدوي.
٥. لو ظهر خلل، ارجع عن Commit التحديث وأعد التحقق من رقم النسخة. لا تحذف مجلدات العملاء.

دليل GitHub للرفع:
https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
دليل مصدر GitHub Pages:
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

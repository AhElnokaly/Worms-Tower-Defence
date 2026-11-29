# خريطة التطبيق (APP_MAP.md)

## الشاشات والمسارات
- `/` — التطبيق الكامل بنمط Game Shell:
  - `data-state="title"` (`TitleScreen.tsx`):
    - اختيار الساحة/الكاميرا (`Sunken Terraces [2.5D ISO]` أو `Canyon Cross-Section [SIDE VIEW]`).
    - اختيار نمط اللعب (`Wave Defense`, `Turn Tactical`, `Co-op Hybrid` مع `Team Turn` أو `Individual Turns`).
    - زر `Start Battle` (`data-start="true"`) وزر `Resume Saved` عند وجود حفظ سابق.
  - `data-state="playing"` (`BattleScene.ts` + `GameHud.tsx`):
    - شريط علوي مدمج: نقاط القلعة (`Citadel`)، الخردة (`Scrap`)، الموجة (`Wave`)، الحفر (`Craters`)، الرياح (`Wind` في المنظور الجانبي)، ودور التعاون (`P1/P2 AP`).
    - أزرار تحكم سريعة أعلى اليمين: تبديل الكاميرا، سرعة `1x/2x`، الحفظ، كتم الصوت `[M]`، إعادة البدء `[R]`، الإيقاف `[P]`.
    - شريط أوامر سفلي موحد للموبايل: الأبراج `[1-3]`، الأسلحة التكتيكية `[4-6]`، وزر بدء الموجة / تنفيذ الدور `[Space]`.
    - نافذة معاينة البرج عند الضغط على برج قائم (الأولوية، مساري التطوير، البيع).
  - `data-state="paused"` (`GameModals.tsx`): استئناف، حفظ، إعادة، القائمة الرئيسية.
  - `data-state="gameover"` (`GameModals.tsx`): ملخص النتيجة والأمواج والحفر مع أزرار اللعب مجدداً أو تجربة المنظور الآخر.
- `/?autostart=1` — تخطي شاشة البداية مباشرة إلى المعركة (للاختبار والتجربة السريعة).

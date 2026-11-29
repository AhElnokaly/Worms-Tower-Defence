# المعمارية البرمجية (GAME_ARCHITECTURE.md)

## المبدأ الأساسي: فصل المنطق عن العرض (Pure Rules vs. Renderer)
تم تصميم المشروع بحيث يمكن تشغيل منطق اللعبة بالكامل داخل Node.js بدون متصفح، مما يضمن سهولة الاختبار وإمكانية مشاركة نفس القواعد مستقبلاً مع خادم اللعب الجماعي:

```text
src/
├── game/
│   ├── types.ts                  # العقود والأنواع المشتركة
│   ├── data/                     # بيانات قابلة للتوسيع (Towers, Enemies, Weapons, Levels)
│   ├── terrain/
│   │   ├── IsometricTerrain.ts   # تضاريس أيزومترية + خوارزمية A* + تسلسل JSON
│   │   └── SideTerrain.ts        # تضاريس جانبية مقسمة إلى Chunks + ضغط RLE
│   ├── rules/
│   │   ├── simulation.ts         # المحرك الحتمي الرئيسي (GameSimulation)
│   │   ├── levelValidator.ts     # فحص قابلية الحل واقتصاد الموجات
│   │   ├── saveSystem.ts         # الحفظ الذري المتدرج بالإصدارات
│   │   └── simulation.test.ts    # اختبارات الوحدة الحتمية
│   ├── audio/
│   │   └── soundEngine.ts        # مولد مؤثرات Web Audio API
│   └── phaser/
│       ├── BattleScene.ts        # مشهد Phaser 4 (رسم 2.5D + جسيمات Pooled + اهتزاز)
│       └── createPhaserGame.ts   # تهيئة Phaser 4 مع Canvas/WebGL
├── components/
│   ├── TitleScreen.tsx           # شاشة البداية الفنية
│   ├── GameHud.tsx               # واجهة اللعب المتكيفة مع الموبايل
│   └── GameModals.tsx            # نوافذ الإيقاف والفوز والهزيمة
└── App.tsx                       # غلاف اللعبة وربط الإدخال بالحالة
```

## تدفق البيانات (Data Flow)
1. مدخلات اللاعب (لمس/فأرة/لوحة مفاتيح) تُمرر إلى `GameSimulation`.
2. `BattleScene.update()` تقيّد `dt <= 0.05s`، وتستدعي `sim.step(dt)`، وتستهلك `sim.consumeEvents()` لتشغيل الصوت والجسيمات واهتزاز الكاميرا.
3. تحديثات الواجهة (`HudSnapshot`) تُرسل إلى React فقط عند تغير القيم المتقطعة (`lastSyncedSignature`) لتجنب إعادة تصيير React بمعدل 60Hz.

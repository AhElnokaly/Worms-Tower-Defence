# Burrow Bastion: Worms Tower Defense

مشروع لعبة متصفح أصيلة تجمع بين **الدفاع بالأبراج (Tower Defense)** و**المدفعية التكتيكية (Tactical Artillery)** و**التضاريس القابلة للتدمير الحقيقي (Destructible Terrain)**، مصممة أولاً للهواتف المحمولة ومتوافقة مع سطح المكتب.

## الهوية والأصالة
- **الاسم المقترح:** Burrow Bastion: Worms Tower Defense
- **المحتوى الأصلي:** شخصيات أصلية (فرقة الديدان المدرّعة بقيادة القائد Bristle والمهندس Pip) تدافع عن قلعة الجذور (Root-Core Citadel) ضد خنافس Skitter Mite، واليرقات المدرّعة Ironback Grub، والدبابير الطائرة Buzzer Wasp — بدون نسخ أي شخصيات أو خرائط أو أصوات محمية من أي لعبة تجارية.

## التقنيات المختارة (Verified)
- **المحرك الرسومي:** Phaser 4 (`4.2.1`, MIT License)
- **الواجهة:** React 19 + Tailwind CSS v4 + TypeScript
- **أداة البناء:** Vite 8
- **الاختبارات:** Node Test Runner (`node:test` عبر `tsx`) + Playwright CLI (`playwright-cli`)

## أوضاع اللعب المتاحة في النسخة الأولية (Vertical Slice)
1. **وضع الكاميرا المزدوج (Hybrid Camera):**
   - **Sunken Terraces (منظور أيزومتري 2.5D):** بناء الأبراج، تفجير الحواجز الصخرية، وإعادة حساب مسار A* ديناميكياً.
   - **Canyon Cross-Section (منظور جانبي للمدفعية):** تصويب مقوس مع تأثير الرياح والجاذبية وحفر تضاريس حقيقية تغير حركة الأعداء وسقوطهم.
2. **أنماط اللعب:**
   - `Wave Defense`: موجات متصاعدة مع دفاع تلقائي ومدفعية بوقت تبريد.
   - `Turn Tactical`: تخطيط متوقف زمنياً ثم تنفيذ قتالي.
   - `Co-op Hybrid`: لعب تعاوني على نفس الجهاز بنظام **دور الفريق المشترك (Team Turn)** أو **الأدوار الفردية المتناوبة (Individual Turns: P1 & P2)**.

## التشغيل المحلي (Local Run)
```bash
npm install
npm run dev
```
ثم افتح المتصفح على `http://localhost:3000`.

## التحقق والاختبارات
```bash
npx --yes tsx --test src/game/rules/simulation.test.ts
npm run lint
npm run build
```

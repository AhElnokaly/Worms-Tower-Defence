# AGENTS.md — قواعد الوكلاء والمساهمة

## المجلدات المعتمدة للمهارات
- `.agents/skills/external/` — مهارات خارجية مفحوصة ومعتمدة من `awesome-gamedev-agent-skills` (Apache-2.0).
- `.agents/skills/project/` — 21 مهارة مخصصة لمشروع Burrow Bastion.

## قواعد التنفيذ
1. يعمل وكيل واحد كمنفذ رئيسي (`Primary Executor`) على كل ملف في الوقت الواحد لتجنب التعارضات.
2. لا يتم استيراد Phaser أو DOM داخل `src/game/rules/` أو `src/game/terrain/`.
3. كل تعديل برمجي يمر عبر: اختبارات الوحدة (`npx --yes tsx --test src/game/rules/simulation.test.ts`) -> `tsc --noEmit` -> `vite build` -> فحص المتصفح.
4. يمنع تفعيل أي خدمة مدفوعة أو نسخ أي أصول محمية تجارياً بدون موافقة صريحة من المالك.

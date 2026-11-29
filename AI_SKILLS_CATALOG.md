# فهرس مهارات الذكاء الاصطناعي المكتشفة (AI_SKILLS_CATALOG.md)

تم مسح المصادر المطلوبة وفحص ملفات `SKILL.md` والـ `LICENSE` مباشرة قبل التثبيت:
1. `github.com/gamedev-skills/awesome-gamedev-agent-skills` (80 مهارة — ترخيص Apache-2.0 — VERIFIED).
2. مهارات النظام المحلية (`/skills/system_skills/` — VERIFIED).
3. أنظمة المهارات المتوافقة: `skills.sh`, `topics/agent-skills`, `ziva-sh/godot-skills`, `pbzona/godot-skills`, Qwen Code (`.qwen/skills/`), Antigravity / Codex (`.agents/skills/`), Claude Code (`.claude/skills/`).

## التصنيف الأمني والتقني

### 1. Essential — معتمدة ومثبتة الآن (VERIFIED)
| اسم المهارة | المصدر والمسار الدقيق | الغرض | المحرك/الوكيل | الترخيص | الحالة |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `phaser-core` | `gamedev-skills/awesome-gamedev-agent-skills` -> `skills/web-engines/phaser-core/SKILL.md` | إعداد Phaser 4.2 وإدارة المشاهد وفصل القواعد | Phaser 4.2 / Universal `SKILL.md` | Apache-2.0 | مثبتة في `.agents/skills/external/phaser-core` |
| `phaser-arcade-physics` | `gamedev-skills/awesome-gamedev-agent-skills` -> `skills/web-engines/phaser-arcade-physics/SKILL.md` | فيزياء الأجسام والتصادم في Phaser 4 | Phaser 4.2 / Universal `SKILL.md` | Apache-2.0 | مثبتة في `.agents/skills/external/phaser-arcade-physics` |
| `tower-defense` | `gamedev-skills/awesome-gamedev-agent-skills` -> `skills/genres/tower-defense/SKILL.md` | توازن الموجات واقتصاد الذهب والأبراج | Engine-neutral / Universal `SKILL.md` | Apache-2.0 | مثبتة في `.agents/skills/external/tower-defense` |
| `game-ui-ux` | `gamedev-skills/awesome-gamedev-agent-skills` -> `skills/disciplines/game-ui-ux/SKILL.md` | هيكلة واجهات اللعب والمناطق الآمنة للموبايل | Engine-neutral / Universal `SKILL.md` | Apache-2.0 | مثبتة في `.agents/skills/external/game-ui-ux` |
| `game-feel` | `gamedev-skills/awesome-gamedev-agent-skills` -> `skills/disciplines/game-feel/SKILL.md` | اهتزاز الكاميرا وHitstop والجسيمات | Engine-neutral / Universal `SKILL.md` | Apache-2.0 | مثبتة في `.agents/skills/external/game-feel` |
| `camera-systems` | `gamedev-skills/awesome-gamedev-agent-skills` -> `skills/disciplines/camera-systems/SKILL.md` | تتبع الكاميرا والتنعيم والحدود | Engine-neutral / Universal `SKILL.md` | Apache-2.0 | مثبتة في `.agents/skills/external/camera-systems` |

### 2. Useful — متاحة للتثبيت عند الحاجة
- `game-ai` (`skills/disciplines/game-ai/SKILL.md`): تخطيط السلوك والبحث عن المسار المتقدم.
- `audio-design` (`skills/disciplines/audio-design/SKILL.md`): تقسيم قنوات الصوت والديناميكية.
- `save-systems` (`skills/disciplines/save-systems/SKILL.md`): ترحيل إصدارات الحفظ المتقدمة.
- `performance-optimization` (`skills/disciplines/performance-optimization/SKILL.md`): قياس اختناقات الأداء.
- `create-game-assets` (`skills/disciplines/create-game-assets/SKILL.md`): خطوط إنتاج الأصول المتوسعة.

### 3. Future — مفهرسة للمراحل المستقبلية
- `pixijs-rendering`, `threejs-scene-setup`, `shader-programming`, `procedural-gen`, `itch-publish`.

### 4. Rejected — مرفوضة أو غير متوافقة
| المهارة / المستودع | سبب الرفض |
| :--- | :--- |
| `godot-*` (`ziva-sh/godot-skills`, `pbzona/godot-skills`, `skills/godot/*`) | غير متوافقة مع المكدس المختار (Phaser 4 + TypeScript) وحاوية التشغيل لا تحوي محرر Godot. |
| `unity-*`, `unreal-*`, `roblox-*`, `bevy-ecs`, `pygame-core`, `love2d-core` | محركات أخرى خارج نطاق لعبة المتصفح المختارة. |
| أي سكربت تثبيت تلقائي غير مفحوص عبر الإنترنت (`curl ... \| sh`) | مرفوض أمنياً؛ تم نسخ ملفات `.md` النصية النظيفة فقط بعد فحص محتواها وترخيصها. |

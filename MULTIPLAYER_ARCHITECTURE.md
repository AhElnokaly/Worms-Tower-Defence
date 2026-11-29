# معمارية اللعب الجماعي (MULTIPLAYER_ARCHITECTURE.md)

## المبدأ التصميمي: فصل المحاكاة عن مزوّد الشبكة
محرك `GameSimulation` يستقبل أوامر حتمية (`buildTower`, `upgradeTower`, `sellTower`, `fireWeaponAtPoint`, `endPlanningTurn`, `startNextWave`) ولا يرتبط مباشرة بأي خدمة شبكة.

## المراحل الأربع

### المرحلة 1: اللعب التعاوني المحلي على نفس الجهاز (VERIFIED في النسخة الأولية)
- نمط `coop_hybrid`:
  - `team_turn`: ميزانية مشتركة و`4 AP` لكل جولة.
  - `individual_turns`: تناوب القائد 1 (`Commander Bristle`) والمهندس 2 (`Sapper Pip`) بميزانيات `Scrap` و`AP` مستقلة، يليها طور تنفيذ مشترك.

### المرحلة 2: اللعب على شبكة Wi-Fi المحلية (WebRTC DataChannels — مخطط)
- **النقل:** `RTCDataChannel` غير موثوق/موثوق للأوامر الحتمية الصغيرة (`JSON` أو ثنائي مضغوط).
- **الإشارة (Signaling):**
  - تبادل SDP عبر رمز QR محلي أو خادم WebSocket خفيف على الشبكة المحلية (بدون خدمة سحابية مدفوعة).
- **ملاحظة Web Bluetooth:** يظل خياراً تجريبياً غير إلزامي لأن متصفحات iOS/بعض متصفحات Android لا تدعمه بشكل موثوق.

### المرحلة 3: اللعب عبر الإنترنت (Online Room Authority — مخطط)
- **سلطة الخادم (Server Authority):** تشغيل نفس وحدة `GameSimulation` داخل Node.js على الخادم للتحقق من الموارد ومنع الغش.
- **مزامنة التضاريس المشوهة:** إرسال أوامر الحفر (`{x, y, radius, power}`) أثناء اللعب، وإرسال حزمة `SaveSnapshot` (مع RLE للتضاريس) عند إعادة الاتصال (`reconnection`).

### بروتوكول الأوامر الموحد (Transport-Agnostic Interface)
```ts
export type NetCommand =
  | { type: 'BUILD_TOWER'; player: 1 | 2; towerId: TowerId; gx: number; gy: number; worldX?: number }
  | { type: 'UPGRADE_TOWER'; player: 1 | 2; uid: string; branch: UpgradeBranchId }
  | { type: 'FIRE_WEAPON'; player: 1 | 2; weaponId: WeaponId; x: number; y: number }
  | { type: 'END_TURN'; player: 1 | 2 };
```

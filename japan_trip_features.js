(() => {
  "use strict";

  const STORAGE_KEYS = [
    "japan-language-v2",
    "japan-view-v2",
    "japan-day-v2",
    "japan-budget-cuts-v2",
    "japan-bookings-v2",
    "japan-scenarios-v1",
    "japan-scenario-keeps-v1",
    "japan-progress-v1",
    "japan-checklist-v1",
    "japan-custom-checklist-v1",
    "japan-expenses-v1",
    "japan-map-preferences-v1",
    "japan-usj-times-v1",
    "japan-memory-meta-v1",
  ];

  let nativeSyncTimer = 0;
  const bridge = {
    hydrateNativeStorage() {
      const snapshot = window.__NATIVE_TRIP_STATE__;
      if (!snapshot || snapshot.version !== 1 || !snapshot.storage) return false;
      try {
        const localKeys = STORAGE_KEYS.filter((key) => key !== "japan-memory-meta-v1");
        const hasLocalMemory = localKeys.some((key) => localStorage.getItem(key) !== null);
        const localMeta = JSON.parse(localStorage.getItem("japan-memory-meta-v1") || "null");
        const localUpdated = Number(localMeta?.updatedAtMs) || 0;
        const nativeUpdated = Date.parse(snapshot.updatedAt || "") || 0;
        if (hasLocalMemory && (!localUpdated || localUpdated > nativeUpdated)) return false;
        localKeys.forEach((key) => {
          const value = snapshot.storage[key];
          if (typeof value === "string" && value.length <= 750000) localStorage.setItem(key, value);
          else localStorage.removeItem(key);
        });
        localStorage.setItem("japan-memory-meta-v1", JSON.stringify({ updatedAtMs: nativeUpdated || Date.now() }));
        return true;
      } catch {
        return false;
      }
    },
    snapshot() {
      const storage = {};
      STORAGE_KEYS.forEach((key) => {
        try {
          const value = localStorage.getItem(key);
          if (value !== null) storage[key] = value;
        } catch {}
      });
      let updatedAtMs = Date.now();
      try {
        const meta = JSON.parse(localStorage.getItem("japan-memory-meta-v1") || "null");
        if (Number(meta?.updatedAtMs) > 0) updatedAtMs = Number(meta.updatedAtMs);
      } catch {}
      return {
        version: 1,
        product: "Japan Trip 2026",
        updatedAt: new Date(updatedAtMs).toISOString(),
        storage,
      };
    },
    syncNative() {
      clearTimeout(nativeSyncTimer);
      try {
        localStorage.setItem("japan-memory-meta-v1", JSON.stringify({ updatedAtMs: Date.now() }));
      } catch {}
      nativeSyncTimer = window.setTimeout(() => {
        try {
          window.__saveTripStateToNative?.(bridge.snapshot());
        } catch {}
      }, 30);
    },
  };
  window.JapanTripFeatureBridge = bridge;

  const SCHEDULE = {
    "08": {
      risk: 2,
      starts: ["14:15", "16:05", "17:30", "18:45", "20:00"],
      durations: [100, 85, 45, 70, 60],
      anchor: ["Arrival 14:15", "Hotel check-in", "Maid café only if at hotel by 18:30"],
      anchorZh: ["14:15 抵达", "酒店入住", "仅在 18:30 前抵达酒店时保留女仆咖啡厅"],
      issue: "Immigration and luggage can move the whole evening; protect the hotel check-in.",
      issueZh: "入境和取行李可能推迟整个晚上；优先保证酒店入住。",
      modes: {
        rain: { cut: [], advice: "Shorten Akihabara and stay close to rail exits." },
        heat: { cut: ["08-4"], advice: "Keep the first evening short and hydrate after check-in." },
        lowEnergy: { cut: ["08-3", "08-4"], advice: "Check in, eat nearby and sleep." },
      },
      delays: { 30: [], 60: ["08-4"], 90: ["08-3", "08-4"] },
    },
    "09": {
      risk: 1,
      starts: ["08:00", "10:30", "12:30", "18:30"],
      durations: [120, 70, 260, 110],
      anchor: ["Early Sensō-ji", "60–90 minute seated Ueno break", "Zōjō-ji is exterior-only at 18:30"],
      anchorZh: ["清晨浅草寺", "上野安排 60–90 分钟坐下休息", "18:30 的增上寺仅看外观"],
      issue: "The day is sound if Sumida stays optional and Ueno includes real recovery time.",
      issueZh: "只要隅田公园保持可选，并在上野真正休息，这一天可行。",
      modes: {
        rain: { cut: ["09-1"], advice: "Use Ueno’s indoor museums or cafés for recovery." },
        heat: { cut: ["09-1"], advice: "Protect the long seated break before Tokyo Tower." },
        lowEnergy: { cut: ["09-1"], advice: "Skip Sumida and treat the Tokyo Tower deck as optional." },
      },
      delays: { 30: [], 60: ["09-1"], 90: ["09-1"] },
    },
    "10": {
      risk: 3,
      starts: ["08:00", "10:00", "12:30", "16:40", "19:00"],
      durations: [100, 110, 200, 100, 105],
      anchor: ["Shibuya Sky 16:40", "Arrive by 16:25", "Use JR instead of Cat Street when late"],
      anchorZh: ["SHIBUYA SKY 16:40", "16:25 前抵达", "落后时用 JR 代替 Cat Street 步行"],
      issue: "Shibuya Sky is the fixed anchor; Shinjuku is the first complete stop to remove.",
      issueZh: "SHIBUYA SKY 是固定锚点；新宿是第一个整段删除项。",
      modes: {
        rain: { cut: ["10-4"], advice: "Use rail between Harajuku and Shibuya; verify rooftop operation." },
        heat: { cut: ["10-4"], advice: "Shorten Meiji and Harajuku; move recovery indoors." },
        lowEnergy: { cut: ["10-4"], advice: "Keep the sunset booking and end after Shibuya." },
      },
      delays: { 30: [], 60: ["10-4"], 90: ["10-1", "10-4"] },
    },
    "11": {
      risk: 2,
      starts: ["08:00", "10:30", "12:15", "14:15", "16:30"],
      durations: [110, 80, 80, 80, 150],
      anchor: ["Choose one lunch", "Protect 60–90 minutes seated rest", "Ikebukuro is the day’s late anchor"],
      anchorZh: ["午餐只选一家", "保留 60–90 分钟坐下休息", "池袋是当天晚间锚点"],
      issue: "Lunch duplication and extra Marunouchi walking are the main sources of drift.",
      issueZh: "重复午餐和丸之内额外步行是主要延误来源。",
      modes: {
        rain: { cut: ["11-1"], advice: "Move the garden time into Ginza or Tokyo Station interiors." },
        heat: { cut: ["11-1"], advice: "Prioritize air-conditioned shopping and the recovery break." },
        lowEnergy: { cut: ["11-1"], advice: "Skip Hamarikyu and shorten Tokyo Station walking." },
      },
      delays: { 30: [], 60: [], 90: ["11-1"] },
    },
    "12": {
      risk: 3,
      starts: ["08:15", "09:30", "12:15", "13:15", "14:30", "17:00", "19:15"],
      durations: [65, 150, 45, 65, 105, 105, 80],
      anchor: ["Leave 08:15", "Nozomi 09:30–10:00", "45–60 minute station buffer", "Real hotel break"],
      anchorZh: ["08:15 出发", "Nozomi 09:30–10:00", "车站预留 45–60 分钟", "真正回酒店休息"],
      issue: "Osaka Castle is deliberately optional; never spend the Shinkansen buffer on it.",
      issueZh: "大阪城明确是可选项；绝不能牺牲新干线缓冲时间。",
      modes: {
        rain: { cut: ["12-4"], advice: "Keep the transfer and hotel recovery, then use covered shopping streets." },
        heat: { cut: ["12-4"], advice: "Skip the exposed castle park and start the evening later." },
        lowEnergy: { cut: ["12-4", "12-5"], advice: "Transfer, rest, then go directly to Dotonbori if desired." },
      },
      delays: { 30: ["12-4"], 60: ["12-4"], 90: ["12-4", "12-5"] },
    },
    "13": {
      risk: 4,
      starts: ["06:35", "08:15", "10:00", "11:30", "12:50", "14:45", "16:20", "18:15"],
      durations: [100, 85, 90, 45, 100, 70, 95, 100],
      anchor: ["Rilakkuma decision 10:45", "Leave by 11:30", "Reach Kiyomizu by 17:00"],
      anchorZh: ["10:45 轻松熊决策点", "11:30 前离开", "17:00 前抵达清水寺"],
      issue: "This is the tightest walking day. Kōdai-ji and Kennin-ji are sacrifices, not anchors.",
      issueZh: "这是步行最紧张的一天。高台寺与建仁寺是可牺牲项，而不是锚点。",
      modes: {
        rain: { cut: ["13-5", "13-6"], advice: "Heavy-rain plan: prioritize sheltered markets, cafés and Gion; verify warnings." },
        heat: { cut: ["13-5", "13-6"], advice: "Extreme-heat plan: replace the exposed climb with indoor recovery." },
        lowEnergy: { cut: ["13-5", "13-6"], advice: "End temple walking after Nishiki and use a calm Gion evening." },
      },
      delays: { 30: [], 60: ["13-5"], 90: ["13-5"] },
    },
    "14": {
      risk: 3,
      starts: ["06:00", "07:00", "09:20", "10:40", "12:45", "15:20", "17:00"],
      durations: [60, 75, 75, 95, 130, 50, 120],
      anchor: ["Turn around at Fushimi by 08:15", "Tōdai-ji before Kasuga", "Return train 15:20"],
      anchorZh: ["08:15 前从伏见稻荷折返", "东大寺优先于春日大社", "15:20 返程列车"],
      issue: "The full Fushimi summit is incompatible; Kasuga is only a partial fallback cut.",
      issueZh: "完整登顶不可行；春日大社只是组合卡中的部分备用删减项。",
      modes: {
        rain: { cut: [], advice: "Shorten Fushimi and use the city bus in Nara; drop Kasuga first." },
        heat: { cut: [], advice: "Shorten Fushimi to 45 minutes and use the bus across Nara." },
        lowEnergy: { cut: [], advice: "Keep Tōdai-ji, skip Kasuga and protect the recovery evening." },
      },
      delays: { 30: [], 60: [], 90: ["14-1"] },
    },
    "15": {
      risk: 3,
      starts: ["06:15", "07:10", "08:30", "13:00"],
      durations: [50, 10, 250, 330],
      estimatedTimes: true,
      requiresUserTimes: true,
      anchor: ["Purchased pass slots are authoritative", "Enter Nintendo time manually", "Protect a 14:00 seated break"],
      anchorZh: ["已购买通票时段为准", "需手动填写任天堂时段", "保留 14:00 坐下休息"],
      issue: "A trustworthy feasibility score is impossible until the purchased ride times are entered.",
      issueZh: "在填写已购买项目的准确时段之前，无法给出可信的可行性评分。",
      modes: {
        rain: { cut: [], advice: "Preserve every paid slot and move filler rides indoors." },
        heat: { cut: [], advice: "Remove outdoor filler rides and protect the 14:00 break." },
        lowEnergy: { cut: [], advice: "Use only paid/headline slots and leave Street Zombies optional." },
      },
      delays: { 30: [], 60: [], 90: [] },
    },
    "16": {
      risk: 4,
      starts: ["06:15", "09:10", "11:05", "13:00", "19:15", "20:20"],
      durations: [145, 55, 115, 315, 65, 150],
      anchor: ["Taxi both ways or skip Shirahige", "Verify rural rail the night before", "Hō Park by 19:15"],
      anchorZh: ["往返出租车都确认，否则跳过白鬚神社", "前一晚核对乡村铁路", "19:15 前到丰公园"],
      issue: "Sparse rail and the shrine taxi make this the most operationally fragile day.",
      issueZh: "班次稀少的铁路和神社出租车让这一天在执行上最脆弱。",
      modes: {
        rain: { cut: ["16-1"], advice: "Skip Shirahige; verify the official fireworks status rather than assuming cancellation." },
        heat: { cut: ["16-1"], advice: "Use Nagahama interiors for recovery and minimize the old-town walk." },
        lowEnergy: { cut: ["16-1"], advice: "Go directly to Nagahama and preserve an indoor afternoon rest." },
      },
      delays: { 30: ["16-1"], 60: ["16-1"], 90: ["16-1"] },
    },
    "17": {
      risk: 2,
      starts: ["09:15", "09:50", "10:55", "11:20"],
      durations: [20, 55, 40, 15],
      anchor: ["Checkout before 10:00", "Flight 15:00", "T1 → T2 transfer"],
      anchorZh: ["10:00 前退房", "15:00 航班", "T1 → T2 转换"],
      issue: "Board the airport Port Liner and preserve the terminal-transfer buffer.",
      issueZh: "乘坐机场方向 Port Liner，并保留航站楼转换缓冲。",
      modes: {
        rain: { cut: [], advice: "Use the free T1–T2 shuttle if the outdoor walk is unpleasant." },
        heat: { cut: [], advice: "Use the free terminal shuttle and go directly to T2." },
        lowEnergy: { cut: [], advice: "Go directly to T2; treat any Terminal 1 meal as optional." },
      },
      delays: { 30: [], 60: [], 90: [] },
    },
  };

  const EVENT_PLACES = {
    "08-0": ["narita-t1"], "08-1": ["nippori", "akihabara-station"], "08-2": ["tokyo-hotel"], "08-3": ["kanda-myojin", "akihabara-electric-town"], "08-4": ["maidreamin-head-store"],
    "09-0": ["nakamise", "sensoji"], "09-1": ["sumida-park"], "09-2": ["ueno-station", "ameyoko"], "09-3": ["zojoji", "tokyo-tower"],
    "10-0": ["meiji-jingu"], "10-1": ["harajuku-station", "takeshita-street", "omotesando"], "10-2": ["shibuya-crossing"], "10-3": ["shibuya-sky"], "10-4": ["shinjuku-station", "omoide-yokocho"],
    "11-0": ["tsukiji-market"], "11-1": ["hamarikyu-otemon", "hamarikyu"], "11-2": ["ginza-4chome"], "11-3": ["tokyo-station"], "11-4": ["ikebukuro-station", "sunshine-city", "otome-road"],
    "12-0": ["tokyo-hotel", "tokyo-station"], "12-1": ["shin-osaka"], "12-2": ["namba-metro", "nippombashi"], "12-3": ["osaka-hotel"], "12-4": ["osaka-castle-otemon", "osaka-castle"], "12-5": ["shinsaibashi-suji", "amerikamura"], "12-6": ["hozenji", "dotonbori"],
    "13-0": ["hankyu-osaka-umeda", "katsura", "arashiyama-hankyu"], "13-1": ["togetsukyo", "arashiyama-bamboo"], "13-2": ["rilakkuma-sabo"], "13-3": ["kyoto-kawaramachi"], "13-4": ["nishiki-market", "kenninji"], "13-5": ["yasaka-shrine", "kodai-ji"], "13-6": ["ninenzaka", "sannenzaka", "kiyomizu-dera"], "13-7": ["gion", "pontocho"],
    "14-0": ["kitahama", "fushimi-inari-keihan"], "14-1": ["fushimi-inari"], "14-2": ["jr-inari", "rokujizo", "jr-nara"], "14-3": ["nara-park"], "14-4": ["todaiji", "kasuga-taisha"], "14-5": ["kintetsu-nara", "osaka-namba"], "14-6": ["osaka-hotel"],
    "15-0": ["osaka-namba", "nishikujo", "universal-city"], "15-1": ["usj"], "15-2": ["super-nintendo-world"], "15-3": ["wizarding-world"],
    "16-0": ["osaka-station", "omi-takashima"], "16-1": ["shirahige-shrine", "shirahige-viewing"], "16-2": ["omi-imazu", "omi-shiotsu", "nagahama-station"], "16-3": ["kurokabe"], "16-4": ["ho-park"], "16-5": ["nagahama-station", "osaka-station"],
    "17-0": ["osaka-hotel", "osaka-namba"], "17-1": ["kobe-sannomiya", "sannomiya-portliner"], "17-2": ["kobe-airport-station"], "17-3": ["kobe-airport-t1", "kobe-airport-t2"],
  };

  const CHECKLIST = [
    { id: "book-fireworks", group: "bookings", due: "2026-08-25", booking: "fireworks", en: "Book Lake Biwa fireworks seats", zh: "预订琵琶湖烟花座位", detail: "Save the confirmation and seat map offline.", detailZh: "离线保存确认信息和座位图。" },
    { id: "book-sky", group: "bookings", due: "2026-08-27", booking: "sky", en: "Book Shibuya Sky · Sep 10, 16:40", zh: "预订 SHIBUYA SKY · 9 月 10 日 16:40", detail: "Alarm: Aug 27, 00:00 JST / Aug 26, 17:00 Rome.", detailZh: "提醒：日本 8 月 27 日 00:00／罗马 8 月 26 日 17:00。" },
    { id: "book-train", group: "bookings", due: "2026-08-28", booking: "train", en: "Reserve Tokyo → Shin-Osaka Nozomi", zh: "预订东京 → 新大阪 Nozomi", detail: "Choose adjacent seats and oversized-baggage space if needed.", detailZh: "选择相邻座位；如有需要预约特大行李空间。" },
    { id: "book-taxi", group: "bookings", due: "2026-09-01", booking: "taxi", en: "Confirm Shirahige taxi both ways", zh: "确认白鬚神社往返出租车", detail: "Reconfirm both pickup times on Sep 15.", detailZh: "9 月 15 日再次确认两次接客时间。" },
    { id: "save-usj", group: "offline", due: "2026-09-05", booking: "usj", en: "Save USJ admission QR offline", zh: "离线保存 USJ 入园二维码", detail: "Include every traveller’s ticket.", detailZh: "保存每位旅客的门票。" },
    { id: "save-express", group: "offline", due: "2026-09-05", booking: "express", en: "Save Express + timed-entry QRs", zh: "离线保存快速通关与定时入场二维码", detail: "Record the actual ride times for the schedule check.", detailZh: "把准确项目时段记录到日程检查中。" },
    { id: "passport", group: "documents", due: "2026-08-31", en: "Passport + digital copy", zh: "护照与电子副本", detail: "Store an encrypted copy separately from the original.", detailZh: "加密副本与原件分开保存。" },
    { id: "insurance", group: "documents", due: "2026-08-31", en: "Travel insurance + emergency contacts", zh: "旅行保险与紧急联系人", detail: "Make the policy number available offline.", detailZh: "离线保存保单号码。" },
    { id: "esim", group: "phone", due: "2026-09-04", en: "Install and test eSIM", zh: "安装并测试 eSIM", detail: "Keep the activation QR outside the phone too.", detailZh: "激活二维码也要保存在手机以外。" },
    { id: "suica", group: "phone", due: "2026-09-04", en: "Add Suica and test top-up", zh: "添加 Suica 并测试充值", detail: "Keep one physical payment fallback.", detailZh: "保留一种实体支付备用方案。" },
    { id: "offline-maps", group: "offline", due: "2026-09-05", en: "Download Tokyo, Kyoto, Nara and Osaka maps", zh: "下载东京、京都、奈良与大阪地图", detail: "Also screenshot both hotel addresses in Japanese.", detailZh: "同时截图保存两家酒店的日文地址。" },
    { id: "install-app", group: "offline", due: "2026-09-05", en: "Install this trip app and test offline", zh: "安装本旅行应用并测试离线", detail: "Open every core screen once before airplane mode.", detailZh: "开启飞行模式前先打开每个主要页面一次。" },
    { id: "meds", group: "packing", due: "2026-09-06", en: "Medicines + prescriptions", zh: "药品与处方", detail: "Check Japan import restrictions for controlled medication.", detailZh: "如有管制药品，请核对日本入境限制。" },
    { id: "shoes", group: "packing", due: "2026-09-06", en: "Broken-in walking shoes + blister kit", zh: "已磨合步行鞋与防磨脚用品", detail: "Kyoto and Nara are high-walking days.", detailZh: "京都与奈良是高步行量日。" },
    { id: "weather-kit", group: "packing", due: "2026-09-06", en: "Compact umbrella, sun cover and refillable bottle", zh: "折叠伞、防晒与可重复水瓶", detail: "September can be hot, wet and humid.", detailZh: "九月可能炎热、多雨且潮湿。" },
    { id: "backup", group: "offline", due: "2026-09-07", en: "Export a final trip-memory backup", zh: "导出最终旅行数据备份", detail: "Keep the JSON in Files or cloud storage.", detailZh: "把 JSON 文件保存在“文件”或云盘中。" },
  ];

  const GROUP_LABELS = {
    bookings: ["Bookings", "预订"],
    documents: ["Documents", "证件"],
    phone: ["Phone & payments", "手机与支付"],
    offline: ["Offline access", "离线访问"],
    packing: ["Packing", "打包"],
    custom: ["My tasks", "我的任务"],
  };

  const MODE_ADVICE_ZH = {
    "08": { rain: "缩短秋叶原停留，并尽量靠近车站出口。", heat: "缩短抵达当晚安排，入住后补水休息。", lowEnergy: "入住、就近吃饭，然后睡觉。" },
    "09": { rain: "在上野选择室内博物馆或咖啡厅恢复体力。", heat: "前往东京塔前保留完整的坐下休息时间。", lowEnergy: "跳过隅田公园，并把东京塔观景台也视为可选。" },
    "10": { rain: "原宿到涩谷改乘铁路，并先确认屋顶是否开放。", heat: "缩短明治神宫和原宿，把休息移到室内。", lowEnergy: "保留日落预订，涩谷结束后直接返回。" },
    "11": { rain: "把庭园时间改为银座或东京站的室内活动。", heat: "优先空调商场，并保留恢复休息。", lowEnergy: "跳过滨离宫，减少东京站周边步行。" },
    "12": { rain: "优先换乘与酒店休息，之后走有遮棚的商店街。", heat: "跳过暴晒的大阪城公园，晚些再出门。", lowEnergy: "完成换乘并休息；有精力时再直接去道顿堀。" },
    "13": { rain: "大雨时优先市场、咖啡厅和祇园，并核对官方警报。", heat: "酷热时取消暴露的爬坡路段，改为室内恢复。", lowEnergy: "锦市场后结束寺社步行，安排轻松的祇园夜晚。" },
    "14": { rain: "缩短伏见稻荷，在奈良乘巴士；优先舍弃春日大社。", heat: "伏见稻荷控制在 45 分钟，并在奈良跨区乘巴士。", lowEnergy: "保留东大寺、跳过春日大社，保护晚间休息。" },
    "15": { rain: "保留所有已付费时段，把填充项目换到室内。", heat: "删除室外填充项目，并保留 14:00 坐下休息。", lowEnergy: "只保留付费／重点时段，把 Street Zombies 作为可选。" },
    "16": { rain: "跳过白鬚神社，并查看官方烟花状态，不自行假定取消。", heat: "在长滨安排室内恢复，并缩短旧城区步行。", lowEnergy: "直接前往长滨，保留一段室内午后休息。" },
    "17": { rain: "户外步行不便时，乘坐免费的 T1–T2 接驳车。", heat: "乘免费航站楼接驳车，并直接前往 T2。", lowEnergy: "直接前往 T2，把 T1 用餐视为可选。" },
  };

  window.createJapanTripFeatures = (core) => {
    const { D, C, state, esc, money, read, save, saveRaw, option, exactMap, announce, navigate, render } = core;
    const mapData = window.JapanTripMapData || { places: {}, routes: {}, foodByDay: {} };
    const dayIds = new Set(D.days.map((day) => day.id));
    const eventSlug = (value) => String(value || "event").normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "").slice(0, 52) || "event";
    const legacyToStable = new Map();
    const eventIdsByDay = new Map();
    D.days.forEach((day) => {
      const occurrences = new Map();
      const ids = new Set();
      day.events.forEach((event, index) => {
        const base = eventSlug(event.title?.en);
        const count = (occurrences.get(base) || 0) + 1;
        occurrences.set(base, count);
        const id = `${day.id}-${base}${count > 1 ? `-${count}` : ""}`;
        event.featureId = id;
        ids.add(id);
        legacyToStable.set(`${day.id}-${index}`, id);
      });
      eventIdsByDay.set(day.id, ids);
    });
    const eventIds = new Set([...eventIdsByDay.values()].flatMap((ids) => [...ids]));
    const eventIdFor = (day, index) => legacyToStable.get(`${day}-${index}`) || `${day}-event-${index}`;
    const checklistIds = new Set(CHECKLIST.map((item) => item.id));
    const modeIds = new Set(["normal", "rain", "heat", "lowEnergy"]);
    const delayIds = new Set([0, 30, 60, 90]);
    const l = (en, zh) => (state.lang === "zh" ? zh : en);
    const clean = (value, max = 120) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
    const record = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const boolRecord = (value, allowed) => Object.fromEntries(
      Object.entries(record(value)).filter(([key, item]) => allowed.has(key) && typeof item === "boolean"),
    );
    const stableBoolRecord = (value, allowed = eventIds) => Object.fromEntries(
      Object.entries(record(value)).flatMap(([rawKey, item]) => {
        const key = legacyToStable.get(rawKey) || rawKey;
        return allowed.has(key) && typeof item === "boolean" ? [[key, item]] : [];
      }),
    );
    const validDate = (value) => {
      if (!/^2026-\d{2}-\d{2}$/.test(value || "")) return false;
      const date = new Date(`${value}T00:00:00Z`);
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
    };
    const validTime = (value) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value || "");
    const uuid = () => globalThis.crypto?.randomUUID?.() || `trip-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const persist = (key, value) => {
      const okay = save(key, value);
      bridge.syncNative();
      return okay;
    };

    const sanitizeScenarios = (value) => Object.fromEntries(
      Object.entries(record(value)).flatMap(([day, item]) => {
        if (!dayIds.has(day) || !item || typeof item !== "object") return [];
        const mode = modeIds.has(item.mode) ? item.mode : "normal";
        const delay = delayIds.has(Number(item.delay)) ? Number(item.delay) : 0;
        return [[day, { mode, delay }]];
      }),
    );
    const rawScenarios = read("japan-scenarios-v1", {});
    let scenarios = sanitizeScenarios(rawScenarios);
    const rawKeeps = read("japan-scenario-keeps-v1", {});
    let keeps = Object.fromEntries(
      Object.entries(record(rawKeeps)).flatMap(([day, value]) =>
        dayIds.has(day) ? [[day, stableBoolRecord(value, eventIdsByDay.get(day))]] : [],
      ),
    );
    const rawProgress = read("japan-progress-v1", {});
    let progress = stableBoolRecord(rawProgress);
    const rawChecklistState = read("japan-checklist-v1", {});
    let checklistState = boolRecord(rawChecklistState, checklistIds);
    const rawMapPreferences = read("japan-map-preferences-v1", {});
    let mapPreferences = { showFood: rawMapPreferences.showFood !== false };

    const sanitizeCustomTasks = (value) => Array.isArray(value)
      ? value.slice(0, 50).flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const id = clean(item.id, 80), title = clean(item.title, 120);
          if (!id || !title) return [];
          const createdAt = clean(item.createdAt, 40);
          return [{
            id,
            title,
            due: validDate(item.due) ? item.due : "",
            group: Object.hasOwn(GROUP_LABELS, item.group) ? item.group : "custom",
            done: Boolean(item.done),
            createdAt: Number.isFinite(Date.parse(createdAt)) ? createdAt : new Date().toISOString(),
          }];
        })
      : [];
    const rawCustomTasks = read("japan-custom-checklist-v1", []);
    let customTasks = sanitizeCustomTasks(rawCustomTasks);

    const categoryIds = new Set(C.categories.map((item) => item[0]));
    const currencies = new Set(["JPY", "EUR", "CNY"]);
    const payers = new Set(["me", "partner", "shared"]);
    const normalizeJPY = (amount, currency) => currency === "JPY" ? amount : currency === "EUR" ? amount * C.eurRate : (amount / C.cnyPerEur) * C.eurRate;
    const sanitizeExpenses = (value) => Array.isArray(value)
      ? value.slice(-300).flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const amount = Number(item.amountEntered), currency = currencies.has(item.currency) ? item.currency : "JPY", createdAt = clean(item.createdAt, 40);
          const normalized = normalizeJPY(amount, currency);
          if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000 || !Number.isFinite(normalized) || normalized <= 0) return [];
          return [{
            id: clean(item.id, 80) || uuid(),
            dayId: dayIds.has(item.dayId) ? item.dayId : "08",
            categoryId: categoryIds.has(item.categoryId) ? item.categoryId : "food",
            amountEntered: Math.round(amount * 100) / 100,
            currency,
            normalizedJPY: Math.round(normalized),
            payer: payers.has(item.payer) ? item.payer : "shared",
            note: clean(item.note, 160),
            createdAt: Number.isFinite(Date.parse(createdAt)) ? createdAt : new Date().toISOString(),
          }];
        })
      : [];
    const rawExpenses = read("japan-expenses-v1", []);
    let expenses = sanitizeExpenses(rawExpenses);
    const sanitizeUsjTimes = (value) => {
      const source = record(value);
      return Object.fromEntries(["nintendo", "headline", "harry"].map((key) => [key, validTime(source[key]) ? source[key] : ""]));
    };
    const rawUsjTimes = read("japan-usj-times-v1", {});
    let usjTimes = sanitizeUsjTimes(rawUsjTimes);
    [
      ["japan-scenarios-v1", rawScenarios, scenarios],
      ["japan-scenario-keeps-v1", rawKeeps, keeps],
      ["japan-progress-v1", rawProgress, progress],
      ["japan-checklist-v1", rawChecklistState, checklistState],
      ["japan-custom-checklist-v1", rawCustomTasks, customTasks],
      ["japan-expenses-v1", rawExpenses, expenses],
      ["japan-map-preferences-v1", rawMapPreferences, mapPreferences],
      ["japan-usj-times-v1", rawUsjTimes, usjTimes],
    ].forEach(([key, before, after]) => {
      if (JSON.stringify(before) !== JSON.stringify(after)) persist(key, after);
    });

    let mapInstance = null;
    let mapMarkers = new Map();
    let todayTimer = 0;

    const scenarioFor = (day) => scenarios[day] || { mode: "normal", delay: 0 };
    const minutes = (value) => {
      const [hour, minute] = value.split(":").map(Number);
      return hour * 60 + minute;
    };
    const tokyoClock = () => {
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit",
          hour: "2-digit", minute: "2-digit", hourCycle: "h23",
        }).formatToParts(new Date()).map((part) => [part.type, part.value]),
      );
      return {
        date: `${parts.year}-${parts.month}-${parts.day}`,
        day: parts.month === "09" ? parts.day : "",
        minute: Number(parts.hour) * 60 + Number(parts.minute),
        time: `${parts.hour}:${parts.minute}`,
      };
    };
    const tripPhase = () => {
      const now = tokyoClock();
      if (now.date < "2026-09-08") return { kind: "before", ...now };
      if (now.date > "2026-09-17") return { kind: "after", ...now };
      return { kind: "during", ...now };
    };
    const routeLink = (event) => {
      const link = (event.routes || []).flatMap((route) => route.links || []).find((item) => item.href.includes("google.com/maps/dir"));
      return link ? exactMap(link.href) : "";
    };
    const rawScenarioCuts = (day) => {
      const rule = SCHEDULE[day], scenario = scenarioFor(day);
      if (!rule) return [];
      const modeCuts = scenario.mode === "normal" ? [] : rule.modes[scenario.mode]?.cut || [];
      const delayCuts = rule.delays[scenario.delay] || [];
      return [...new Set([...modeCuts, ...delayCuts])].filter((id) => !id.includes(":"));
    };
    const stableScenarioCuts = (day) => rawScenarioCuts(day).flatMap((legacyId) => {
      const id = legacyToStable.get(legacyId);
      return id ? [id] : [];
    });
    const exclusion = (day, index) => {
      const legacyId = `${day}-${index}`;
      const id = eventIdFor(day, index);
      if (!rawScenarioCuts(day).includes(legacyId) || keeps[day]?.[id]) return null;
      const phase = tripPhase(), rule = SCHEDULE[day], start = rule?.starts[index];
      if (phase.kind === "during" && phase.day === day && start && minutes(start) < phase.minute) return null;
      if (phase.kind === "after" || (phase.kind === "during" && phase.day > day)) return null;
      const scenario = scenarioFor(day);
      return {
        id,
        mode: scenario.mode,
        delay: scenario.delay,
        label: scenario.mode !== "normal"
          ? l({ rain: "Rain plan", heat: "Heat plan", lowEnergy: "Low-energy plan" }[scenario.mode], { rain: "雨天方案", heat: "高温方案", lowEnergy: "低精力方案" }[scenario.mode])
          : l(`${scenario.delay}-minute delay`, `延误 ${scenario.delay} 分钟`),
      };
    };
    const isExcluded = (day, index) => Boolean(exclusion(day, index));
    const isManualCut = (day, index) => {
      const event = D.days.find((item) => item.id === day)?.events[index];
      if (!event || event.kind !== "activity") return false;
      const candidate = option(day, index);
      return !candidate.locked && Boolean(state.cuts[candidate.key]);
    };
    const effectiveEvents = (day) => {
      const value = D.days.find((item) => item.id === day);
      return value ? value.events.map((event, index) => ({ event, index, id: eventIdFor(day, index) }))
        .filter((item) => !isManualCut(day, item.index) && !isExcluded(day, item.index)) : [];
    };

    const scenarioControlsHtml = (day) => {
      const scenario = scenarioFor(day), count = stableScenarioCuts(day).filter((id) => !keeps[day]?.[id]).length;
      const modes = [
        ["normal", "☀︎", "Normal", "正常"],
        ["rain", "☂", "Rain", "雨天"],
        ["heat", "☼", "Heat", "高温"],
        ["lowEnergy", "◒", "Low energy", "低精力"],
      ];
      return `<section class="scenario-bar" aria-label="${l("Fallback mode", "备用模式")}">
        <div class="scenario-heading"><div><span class="eyebrow">${l("LIVE PLAN", "实时计划")}</span><h2>${l("Adapt without losing the original", "调整计划，不破坏原版")}</h2></div><span class="feature-chip">${count ? l(`${count} smart skip${count === 1 ? "" : "s"}`, `${count} 项智能跳过`) : l("Original route", "原始路线")}</span></div>
        <div class="scenario-controls">
          <div class="scenario-modes">${modes.map((item) => `<button class="scenario-mode ${scenario.mode === item[0] ? "active" : ""}" data-scenario-mode="${item[0]}" data-scenario-day="${day}" aria-pressed="${scenario.mode === item[0]}"><span aria-hidden="true">${item[1]}</span>${l(item[2], item[3])}</button>`).join("")}</div>
          <label class="scenario-delay"><span>${l("Running late", "当前延误")}</span><select data-scenario-delay="${day}">${[0, 30, 60, 90].map((value) => `<option value="${value}" ${scenario.delay === value ? "selected" : ""}>${value ? l(`+${value} min`, `+${value} 分钟`) : l("On time", "准时")}</option>`).join("")}</select></label>
        </div>
        <p class="scenario-note">${l("Manual weather/energy choice. Smart skips are reversible and never alter the budget or your own removals.", "天气／精力由你手动选择。智能跳过可随时恢复，不会改变预算或你手动删除的项目。")}</p>
      </section>`;
    };

    const scheduleAssessment = (day) => {
      const rule = SCHEDULE[day], scenario = scenarioFor(day);
      if (!rule) return { score: null, risk: 2, issues: [] };
      const dayData = D.days.find((item) => item.id === day);
      const smartCuts = stableScenarioCuts(day).filter((id) => !keeps[day]?.[id]).length;
      const manualCuts = dayData.events.filter((_, index) => isManualCut(day, index)).length;
      const visible = effectiveEvents(day).filter((item) => validTime(rule.starts[item.index])).map((item) => ({
        ...item,
        start: minutes(rule.starts[item.index]),
        duration: Math.max(0, Number(rule.durations[item.index]) || 0),
      }));
      const buffers = visible.slice(0, -1).map((item, position) => {
        const next = visible[position + 1];
        return {
          from: state.lang === "zh" ? item.event.title.zh : item.event.title.en,
          to: state.lang === "zh" ? next.event.title.zh : next.event.title.en,
          gap: next.start - (item.start + item.duration),
        };
      });
      const overlaps = buffers.filter((item) => item.gap < 0);
      const tight = buffers.filter((item) => item.gap >= 0 && item.gap < 15);
      const usjComplete = !rule.requiresUserTimes || ["nintendo", "headline", "harry"].every((key) => validTime(usjTimes[key]));
      const orderedUsj = usjComplete && rule.requiresUserTimes
        ? Object.entries(usjTimes).map(([key, value]) => ({ key, value, minute: minutes(value) })).sort((a, b) => a.minute - b.minute)
        : [];
      const usjSpacing = orderedUsj.slice(0, -1).map((item, index) => ({
        from: item, to: orderedUsj[index + 1], gap: orderedUsj[index + 1].minute - item.minute,
      }));
      const closeUsjSlots = usjSpacing.filter((item) => item.gap < 45);
      const rawScore = 101 - rule.risk * 9 - scenario.delay * 0.12 - (scenario.mode === "normal" ? 0 : 4)
        - overlaps.length * 18 - tight.length * 4 - closeUsjSlots.length * 10 + smartCuts * 5 + manualCuts * 2;
      const score = usjComplete ? Math.max(25, Math.min(98, rawScore)) : null;
      const issues = [{
        tone: rule.risk >= 3 ? "warn" : "info",
        text: rule.requiresUserTimes && usjComplete
          ? l("Purchased USJ slot times are included; the official app remains authoritative on the day.", "已把购买的 USJ 时段计入检查；当天仍以官方应用为准。")
          : l(rule.issue, rule.issueZh),
      }];
      overlaps.slice(0, 2).forEach((item) => issues.unshift({ tone: "critical", text: l(
        `${item.from} overlaps ${item.to} by ${Math.abs(item.gap)} minutes.`,
        `${item.from} 与 ${item.to} 重叠 ${Math.abs(item.gap)} 分钟。`,
      ) }));
      if (!overlaps.length && tight.length) issues.push({ tone: "warn", text: l(
        `${tight.length} transition${tight.length === 1 ? " has" : "s have"} under 15 minutes of explicit buffer.`,
        `${tight.length} 段衔接的明确缓冲少于 15 分钟。`,
      ) });
      if (!usjComplete) issues.unshift({ tone: "critical", text: l("Enter all three purchased USJ slot times before trusting this day.", "填写全部三个已购买的 USJ 时段后，才能信任当天安排。") });
      closeUsjSlots.forEach((item) => issues.unshift({ tone: "critical", text: l(
        `Two purchased USJ slots are only ${item.gap} minutes apart; confirm walking and queue rules.`,
        `两个已购买的 USJ 时段仅相隔 ${item.gap} 分钟；请确认步行和排队规则。`,
      ) }));
      if (scenario.delay) issues.push({ tone: scenario.delay >= 60 ? "warn" : "info", text: l(`Plan recalculated for a ${scenario.delay}-minute delay.`, `已按延误 ${scenario.delay} 分钟重新计算。`) });
      if (scenario.mode !== "normal") issues.push({ tone: "info", text: l(rule.modes[scenario.mode].advice, MODE_ADVICE_ZH[day]?.[scenario.mode] || "已启用备用建议。") });
      const dynamicRisk = overlaps.length || closeUsjSlots.length ? 4 : tight.length >= 3 ? Math.max(3, rule.risk) : rule.risk;
      return { score: score === null ? null : Math.round(score), risk: dynamicRisk, issues, smartCuts, manualCuts, buffers };
    };

    const scheduleCardHtml = (day) => {
      const rule = SCHEDULE[day], result = scheduleAssessment(day);
      if (!rule) return "";
      const labels = ["", l("Low", "低"), l("Medium", "中"), l("High", "高"), l("Critical", "极高")];
      const classes = ["", "risk-low", "risk-medium", "risk-high", "risk-critical"];
      const keepCount = Object.values(keeps[day] || {}).filter(Boolean).length;
      const bufferHtml = result.buffers.length ? `<div class="schedule-timeline" aria-label="${l("Calculated transition buffers", "计算得到的衔接缓冲")}">${result.buffers.map((item) => `<span class="${item.gap < 0 ? "overlap" : item.gap < 15 ? "tight" : ""}"><b>${item.gap < 0 ? l(`${Math.abs(item.gap)}m overlap`, `重叠 ${Math.abs(item.gap)} 分`) : l(`${item.gap}m buffer`, `缓冲 ${item.gap} 分`)}</b><small>${esc(item.from)} → ${esc(item.to)}</small></span>`).join("")}</div>` : "";
      const usjHtml = day === "15" ? `<form class="usj-times-form" id="usj-times-form"><div><span class="eyebrow">${l("PURCHASED SLOTS", "已购买时段")}</span><h3>${l("Use your actual USJ times", "填写准确的 USJ 时段")}</h3></div><label><span>${l("Nintendo entry", "任天堂入场")}</span><input type="time" name="nintendo" required value="${esc(usjTimes.nintendo)}"></label><label><span>${l("Headline ride", "重点项目")}</span><input type="time" name="headline" required value="${esc(usjTimes.headline)}"></label><label><span>${l("Harry Potter", "哈利波特")}</span><input type="time" name="harry" required value="${esc(usjTimes.harry)}"></label><button class="feature-button primary" type="submit">${l("Recalculate", "重新计算")}</button></form>` : "";
      return `${scenarioControlsHtml(day)}<section class="schedule-card ${classes[result.risk]}">
        <div class="schedule-score"><span>${l("FEASIBILITY", "可行性")}</span><strong>${result.score === null ? "—" : result.score}</strong><small>${result.score === null ? l("needs times", "需填写时间") : "/ 100"}</small></div>
        <div class="schedule-copy"><div class="schedule-title"><h2>${l("Schedule reality check", "日程现实检查")}</h2><span class="feature-chip">${labels[result.risk]} ${l("risk", "风险")}</span></div>
          <ul class="schedule-issues">${result.issues.map((item) => `<li class="${item.tone}">${esc(item.text)}</li>`).join("")}</ul>
          <div class="schedule-anchors"><b>${l("Protect", "优先保证")}</b>${(state.lang === "zh" ? rule.anchorZh : rule.anchor).map((item) => `<span>${esc(item)}</span>`).join("")}</div>
          ${bufferHtml}${usjHtml}
          <p class="schedule-disclaimer">${l("Planning estimate from structured times, buffers and fixed anchors—not live opening hours or transport status.", "基于结构化时间、缓冲和固定锚点的规划估算；不代表实时营业时间或交通状态。")}${keepCount ? ` ${l(`${keepCount} scenario override${keepCount === 1 ? "" : "s"} active.`, `已有 ${keepCount} 项情景覆盖。`)}` : ""}</p>
        </div>
      </section>`;
    };

    const eventRouteButton = (event) => {
      const href = routeLink(event);
      return href ? `<a class="feature-button primary" href="${esc(href)}" target="_blank" rel="noopener">${l("Open live directions ↗", "打开实时导航 ↗")}</a>` : "";
    };
    const todayEventCard = (label, item, day) => {
      if (!item) return `<article class="now-card empty"><span class="eyebrow">${label}</span><h2>${l("Nothing else scheduled", "没有更多安排")}</h2><p>${l("You have protected breathing room.", "你已经留出了喘息空间。")}</p></article>`;
      const schedule = SCHEDULE[day], event = item.event, start = schedule?.starts[item.index] || event.time;
      return `<article class="now-card ${item.isNext ? "next-card" : ""}"><span class="eyebrow">${label}</span><div class="now-time">${esc(start)}${schedule?.estimatedTimes ? ` <small>${l("estimate", "估计")}</small>` : ""}</div><h2>${esc(state.lang === "zh" ? event.title.zh : event.title.en)}</h2><p>${esc(state.lang === "zh" ? event.description.zh : event.description.en)}</p><div class="feature-actions">${eventRouteButton(event)}<button class="feature-button" data-progress="${item.id}">${progress[item.id] ? l("Undo completed", "撤销完成") : l("Mark completed", "标记完成")}</button></div></article>`;
    };

    const todayHtml = () => {
      const phase = tripPhase();
      if (phase.kind === "before") {
        const start = Date.parse("2026-09-07T15:00:00Z"), delta = Math.max(0, start - Date.now());
        const days = Math.floor(delta / 86400000), hours = Math.floor((delta % 86400000) / 3600000);
        const done = CHECKLIST.filter((item) => checklistState[item.id]).length + customTasks.filter((item) => item.done).length;
        const totalTasks = CHECKLIST.length + customTasks.length;
        const preview = D.days.find((item) => item.id === state.day) || D.days[0];
        return `<section class="feature-panel"><header class="feature-hero today-hero"><span class="eyebrow">${l("TODAY · TOKYO TIME", "今日 · 东京时间")}</span><h1>${l("Your trip is getting close.", "旅程越来越近了。")}</h1><p>${l("This screen becomes a live next-stop companion on September 8.", "9 月 8 日起，本页会变成实时下一站助手。")}</p><div class="countdown-card"><strong>${days}</strong><span>${l("days", "天")}</span><strong>${hours}</strong><span>${l("hours", "小时")}</span></div></header>
          <div class="today-grid"><article class="now-card"><span class="eyebrow">${l("PREPARATION", "出发准备")}</span><h2>${done}/${totalTasks} ${l("tasks ready", "项已完成")}</h2><div class="progress-bar"><i style="width:${totalTasks ? Math.round(done / totalTasks * 100) : 0}%"></i></div><p>${l("Finish reservations, save every QR offline and export a backup.", "完成预订、离线保存所有二维码，并导出备份。")}</p><button class="feature-button primary" data-view="bookings">${l("Open preparation", "打开出发准备")}</button></article>
          <article class="next-card now-card"><span class="eyebrow">${l("DAY PREVIEW", "当天预览")}</span><h2>SEP ${Number(preview.id)} · ${esc(state.lang === "zh" ? preview.title.zh : preview.title.en)}</h2><p>${esc(state.lang === "zh" ? preview.summary.zh : preview.summary.en)}</p><div class="feature-actions"><button class="feature-button" data-day="${preview.id}">${l("Open day", "打开当天")}</button><button class="feature-button" data-view="map">${l("See route", "查看路线")}</button></div></article></div>
          <div class="today-day-strip">${D.days.map((day) => `<button data-today-preview="${day.id}" class="${day.id === state.day ? "active" : ""}"><small>SEP</small><b>${Number(day.id)}</b></button>`).join("")}</div>
        </section>`;
      }
      if (phase.kind === "after") {
        const totalEvents = D.days.reduce((sum, day) => sum + day.events.length, 0), done = Object.values(progress).filter(Boolean).length;
        const actual = expenses.reduce((sum, item) => sum + item.normalizedJPY, 0);
        return `<section class="feature-panel"><header class="feature-hero today-hero"><span class="eyebrow">${l("TRIP COMPLETE", "旅程完成")}</span><h1>${l("Japan, remembered.", "日本之旅，已珍藏。")}</h1><p>${l("Your decisions, completed stops, checklist and expenses remain saved on this device.", "你的决定、完成地点、清单和支出仍保存在此设备上。")}</p></header><div class="feature-grid"><article class="now-card"><strong class="recap-number">${done}/${totalEvents}</strong><h2>${l("moments checked off", "个节点已完成")}</h2></article><article class="now-card"><strong class="recap-number">${money(actual)}</strong><h2>${l("actual logged spend", "已记录实际支出")}</h2></article></div><div class="feature-actions"><button class="feature-button primary" data-view="budget">${l("Review expenses", "查看支出")}</button><button class="feature-button" data-view="bookings">${l("Export memory backup", "导出旅行数据备份")}</button></div></section>`;
      }
      const day = phase.day, dayData = D.days.find((item) => item.id === day), events = effectiveEvents(day);
      const schedule = SCHEDULE[day], withTimes = events.map((item) => ({ ...item, start: minutes(schedule.starts[item.index]) }));
      let current = [...withTimes].reverse().find((item) => item.start <= phase.minute) || null;
      let next = withTimes.find((item) => item.start > phase.minute && !progress[item.id]) || null;
      if (!current && next) next.isNext = true;
      if (current) current.isNext = false;
      const completed = dayData.events.filter((_, index) => progress[eventIdFor(day, index)]).length;
      const percent = Math.round(completed / dayData.events.length * 100);
      return `<section class="feature-panel"><header class="feature-hero today-hero"><div><span class="eyebrow">${l("TODAY · TOKYO TIME", "今日 · 东京时间")} · ${phase.time}</span><h1>SEP ${Number(day)} · ${esc(state.lang === "zh" ? dayData.title.zh : dayData.title.en)}</h1><p>${esc(state.lang === "zh" ? dayData.summary.zh : dayData.summary.en)}</p></div><div class="progress-ring" style="--progress:${percent * 3.6}deg"><strong>${percent}%</strong><small>${l("done", "完成")}</small></div></header>${scenarioControlsHtml(day)}<div class="today-grid">${todayEventCard(l("NOW", "现在"), current, day)}${todayEventCard(l("NEXT", "下一站"), next, day)}</div><div class="today-foot"><span>${completed}/${dayData.events.length} ${l("scheduled moments complete", "个计划节点已完成")}</span><div class="feature-actions"><button class="feature-button" data-day="${day}">${l("Full day plan", "完整当天计划")}</button><button class="feature-button" data-view="map">${l("Live route map", "实时路线地图")}</button></div></div></section>`;
    };

    const excludedPlaceSet = (day) => {
      const result = new Set();
      const data = D.days.find((item) => item.id === day);
      data?.events.forEach((_, index) => {
        if (isManualCut(day, index) || isExcluded(day, index)) (EVENT_PLACES[`${day}-${index}`] || []).forEach((id) => result.add(id));
      });
      return result;
    };
    const effectiveRouteRefs = (day) => {
      const hidden = excludedPlaceSet(day);
      return (mapData.routes[day] || []).filter((id) => !hidden.has(id) && mapData.places[id]);
    };
    const placeMeta = (place) => {
      const category = {
        airport: l("airport", "机场"), station: l("station", "车站"), hotel: l("hotel", "酒店"),
        activity: l("activity", "景点"), food: l("food", "餐饮"),
      }[place.category] || place.category;
      const confidence = place.confidence === "high" ? l("verified point", "已核验地点") : l("representative point", "代表性地点");
      return `${category} · ${confidence}`;
    };
    const mapHtml = () => {
      const day = state.day, refs = effectiveRouteRefs(day), foodRefs = mapPreferences.showFood ? (mapData.foodByDay[day] || []).filter((id) => mapData.places[id]) : [];
      const dayData = D.days.find((item) => item.id === day), scenario = scenarioFor(day);
      const stopRows = refs.map((id, index) => {
        const place = mapData.places[id], note = place.note ? `<small>${esc(place.note)}</small>` : "";
        return `<button class="map-stop" data-map-stop="${esc(id)}"><span class="map-marker-number">${index + 1}</span><span><b>${esc(place.name)}</b><small>${esc(placeMeta(place))}</small>${note}</span></button>`;
      }).join("");
      const foodRows = foodRefs.map((id) => {
        const place = mapData.places[id];
        return `<button class="map-stop food" data-map-stop="${esc(id)}"><span class="map-marker-number">⌁</span><span><b>${esc(place.name)}</b><small>${l("Food pin · not part of route", "餐饮地点 · 不计入路线")}</small></span></button>`;
      }).join("");
      return `<section class="feature-panel"><header class="feature-hero map-hero"><span class="eyebrow">${l("INTERACTIVE ROUTE", "互动路线")}</span><h1>${l("Every stop, in the right order.", "每一站，按正确顺序呈现。")}</h1><p>${l("Stored coordinates, exact live links and a route that responds to manual and fallback cuts.", "保存的坐标、准确实时链接，以及会随手动／备用删减更新的路线。")}</p></header>
        <div class="map-day-strip">${D.days.map((item) => `<button data-map-day="${item.id}" class="${item.id === day ? "active" : ""}"><small>SEP</small><b>${Number(item.id)}</b></button>`).join("")}</div>
        <div class="map-summary"><div><span class="eyebrow">SEP ${Number(day)}</span><h2>${esc(state.lang === "zh" ? dayData.title.zh : dayData.title.en)}</h2><p>${refs.length} ${l("route points", "个路线点")} · ${scenario.mode === "normal" && !scenario.delay ? l("original plan", "原始计划") : l("adapted plan", "调整后计划")}</p></div><button class="feature-button ${mapPreferences.showFood ? "active" : ""}" data-map-foods aria-pressed="${mapPreferences.showFood}">${mapPreferences.showFood ? l("Hide food", "隐藏餐饮") : l("Show food", "显示餐饮")}</button></div>
        <div class="map-layout"><div class="map-canvas-wrap"><div id="trip-map" role="region" aria-label="${l("Day route map", "当天路线地图")}"></div><div class="map-offline" id="map-offline" hidden>${l("Map tiles need internet. The stored pins, route order and exact map links still work.", "地图瓦片需要联网；保存的地点、路线顺序和准确地图链接仍可使用。")}</div></div><aside class="map-stop-list"><div class="map-list-head"><b>${l("Route order", "路线顺序")}</b><span>${refs.length}</span></div>${stopRows}${foodRows}</aside></div>
        <p class="map-legal">${l("Route lines are orientation aids, not turn-by-turn navigation. Medium-confidence neighborhood points are labelled. Map tiles © OpenStreetMap contributors.", "路线线条仅用于方向参考，不是逐步导航。中等可信度的街区点已明确标注。地图瓦片 © OpenStreetMap contributors。")}</p>
      </section>`;
    };

    const dueLabel = (due) => {
      if (!validDate(due)) return l("No date", "无日期");
      const value = new Date(`${due}T12:00:00Z`);
      return new Intl.DateTimeFormat(state.lang === "zh" ? "zh-CN" : "en-GB", { month: "short", day: "numeric", timeZone: "UTC" }).format(value);
    };
    const backupHtml = () => `<section class="backup-panel"><div><span class="eyebrow">${l("PERSISTENT MEMORY", "持久记忆")}</span><h2>${l("Private, device-local and portable", "私密、本机保存、可携带")}</h2><p>${l("Every choice, completed stop, task and expense is saved on this device. Export one JSON file to move or recover it. Website and iOS storage do not cloud-sync automatically.", "所有选择、完成节点、任务和支出都保存在本设备。导出一个 JSON 文件即可迁移或恢复。网站与 iOS 版不会自动云同步。")}</p><span class="native-badge">${window.__JAPAN_TRIP_NATIVE__ ? l("Native iOS storage active", "原生 iOS 存储已启用") : l("Browser storage active", "浏览器存储已启用")}</span></div><div class="backup-actions"><button class="feature-button primary" data-export-backup>${l("Export full backup", "导出完整备份")}</button><label class="feature-button import-button">${l("Import backup", "导入备份")}<input type="file" accept="application/json,.json" data-import-backup></label></div></section>`;

    const prepHtml = () => {
      const total = CHECKLIST.length + customTasks.length, done = CHECKLIST.filter((item) => checklistState[item.id]).length + customTasks.filter((item) => item.done).length;
      const groups = [...new Set([...CHECKLIST.map((item) => item.group), ...customTasks.map((item) => item.group)])];
      const today = new Date().toISOString().slice(0, 10);
      const itemHtml = (item, custom = false) => {
        const checked = custom ? item.done : Boolean(checklistState[item.id]);
        const linked = item.booking ? C.bookings.find((booking) => booking[0] === item.booking) : null;
        const bookingReady = item.booking ? (["usj", "express"].includes(item.booking) || state.booked[item.booking]) : false;
        const linkedEvent = { fireworks: ["16", 4], sky: ["10", 3], taxi: ["16", 1] }[item.booking];
        const removedFromPlan = linkedEvent ? (isManualCut(linkedEvent[0], linkedEvent[1]) || isExcluded(linkedEvent[0], linkedEvent[1])) : false;
        const title = custom ? item.title : l(item.en, item.zh), detail = custom ? "" : l(item.detail, item.detailZh);
        const overdue = item.due && item.due < today && !checked;
        return `<article class="checklist-item ${checked ? "done" : ""} ${overdue ? "overdue" : ""}"><button class="check" data-checklist="${esc(item.id)}" data-custom="${custom}" aria-pressed="${checked}" aria-label="${l("Task complete", "任务完成")}: ${esc(title)}">${checked ? "✓" : ""}</button><div><h3>${esc(title)}</h3>${detail ? `<p>${esc(detail)}</p>` : ""}<div class="checklist-meta"><span class="${overdue ? "overdue" : ""}">${overdue ? l("Overdue · ", "已过期 · ") : ""}${dueLabel(item.due)}</span>${linked ? `<span class="${removedFromPlan ? "removed" : bookingReady ? "ready" : "pending"}">${removedFromPlan ? l("Not in current plan", "当前方案已移除") : bookingReady ? l("Booking arranged", "预订已安排") : l("Booking pending", "预订待完成")}</span>` : ""}</div></div>${custom ? `<button class="icon-button" data-delete-task="${esc(item.id)}" aria-label="${l("Delete task", "删除任务")}">×</button>` : ""}</article>`;
      };
      const groupHtml = groups.map((group) => {
        const standard = CHECKLIST.filter((item) => item.group === group), custom = customTasks.filter((item) => item.group === group);
        return `<section class="checklist-group"><header><h2>${l(...(GROUP_LABELS[group] || GROUP_LABELS.custom))}</h2><span>${standard.filter((item) => checklistState[item.id]).length + custom.filter((item) => item.done).length}/${standard.length + custom.length}</span></header>${standard.map((item) => itemHtml(item)).join("")}${custom.map((item) => itemHtml(item, true)).join("")}</section>`;
      }).join("");
      return `<section class="prep-dashboard"><div class="prep-progress"><div><span class="eyebrow">${l("PREPARATION", "出发准备")}</span><h2>${l("Ready is a feeling—and a checklist.", "准备充分，来自一张好清单。")}</h2><p>${done}/${total} ${l("tasks complete", "项任务已完成")}</p></div><div class="progress-ring" style="--progress:${total ? Math.round(done / total * 360) : 0}deg"><strong>${total ? Math.round(done / total * 100) : 0}%</strong><small>${l("ready", "就绪")}</small></div></div><div class="checklist-groups">${groupHtml}</div>
        <form class="custom-task-form" id="custom-task-form"><div><span class="eyebrow">${l("ADD YOUR OWN", "添加自定义任务")}</span><h2>${l("One more thing", "再加一件事")}</h2></div><label><span>${l("Task", "任务")}</span><input name="title" maxlength="120" required placeholder="${l("e.g. Ask hotel about luggage", "例如：询问酒店行李寄存")}"></label><label><span>${l("Due", "截止日期")}</span><input type="date" name="due" min="2026-08-01" max="2026-09-30"></label><label><span>${l("Group", "分组")}</span><select name="group">${Object.entries(GROUP_LABELS).map(([key, labels]) => `<option value="${key}">${l(...labels)}</option>`).join("")}</select></label><button class="feature-button primary" type="submit">${l("Add task", "添加任务")}</button></form>${backupHtml()}</section>`;
    };

    const plannedByCategory = (category) => {
      const base = C.categories.find((item) => item[0] === category)?.[2] || 0;
      return base - C.cuts.filter((item) => item[1] === category && state.cuts[item[0]]).reduce((sum, item) => sum + item[2], 0);
    };
    const convertToJPY = normalizeJPY;
    const expenseHtml = () => {
      const actual = expenses.reduce((sum, item) => sum + item.normalizedJPY, 0), planned = C.baseTotal - C.cuts.reduce((sum, item) => sum + (state.cuts[item[0]] ? item[2] : 0), 0);
      const mePaid = expenses.filter((item) => item.payer === "me").reduce((sum, item) => sum + item.normalizedJPY, 0), partnerPaid = expenses.filter((item) => item.payer === "partner").reduce((sum, item) => sum + item.normalizedJPY, 0);
      const balance = Math.abs(mePaid - partnerPaid) / 2, balanceText = mePaid === partnerPaid ? l("You are even", "双方已平账") : mePaid > partnerPaid ? l(`Partner owes you ${money(balance)}`, `对方应付你 ${money(balance)}`) : l(`You owe partner ${money(balance)}`, `你应付对方 ${money(balance)}`);
      const bars = C.categories.map((category) => {
        const catActual = expenses.filter((item) => item.categoryId === category[0]).reduce((sum, item) => sum + item.normalizedJPY, 0), catPlan = plannedByCategory(category[0]), percent = catPlan ? Math.min(130, catActual / catPlan * 100) : 0;
        return `<div class="expense-bar"><div><span><i style="background:${category[1]}"></i>${esc(state.lang === "zh" ? category[4] : category[3])}</span><b>${money(catActual)} / ${money(catPlan)}</b></div><div class="bar-track"><i style="width:${percent}% ;background:${category[1]}"></i></div></div>`;
      }).join("");
      const rows = [...expenses].reverse().map((item) => {
        const category = C.categories.find((entry) => entry[0] === item.categoryId), payer = { me: l("Me", "我"), partner: l("Partner", "对方"), shared: l("Shared", "共同") }[item.payer];
        return `<article class="expense-row"><div><span class="feature-chip">SEP ${Number(item.dayId)} · ${esc(state.lang === "zh" ? category?.[4] : category?.[3])}</span><h3>${item.note ? esc(item.note) : l("Untitled expense", "未命名支出")}</h3><small>${payer} · ${new Intl.DateTimeFormat(state.lang === "zh" ? "zh-CN" : "en-GB", { month: "short", day: "numeric" }).format(new Date(item.createdAt))}</small></div><div class="expense-amount"><strong>${item.currency === "JPY" ? "¥" : item.currency === "EUR" ? "€" : "CN¥"}${Number(item.amountEntered).toLocaleString()}</strong><small>≈ ${money(item.normalizedJPY)}</small></div><button class="icon-button" data-delete-expense="${esc(item.id)}" aria-label="${l("Delete expense", "删除支出")}">×</button></article>`;
      }).join("");
      return `<section class="expense-dashboard"><header><div><span class="eyebrow">${l("ACTUAL SPEND", "实际支出")}</span><h2>${l("A ledger that travels with you", "随行的实际支出账本")}</h2><p>${l("Original currency is preserved; JPY comparisons use the itinerary’s static Aug 21 reference rates.", "保留原始货币；日元对比使用行程中 8 月 21 日的静态参考汇率。")}</p></div></header><div class="expense-summary"><article><small>${l("LOGGED", "已记录")}</small><strong>${money(actual)}</strong><span>${actual <= planned ? l(`${money(planned - actual)} below plan`, `低于计划 ${money(planned - actual)}`) : l(`${money(actual - planned)} over plan`, `超出计划 ${money(actual - planned)}`)}</span></article><article><small>${l("ADJUSTED PLAN", "调整后计划")}</small><strong>${money(planned)}</strong><span>${expenses.length} ${l("entries", "笔记录")}</span></article><article><small>${l("SPLIT BALANCE", "分摊余额")}</small><strong>${money(balance)}</strong><span>${balanceText}</span></article></div><div class="expense-bars">${bars}</div>
        <form class="expense-form" id="expense-form"><label><span>${l("Day", "日期")}</span><select name="day">${D.days.map((day) => `<option value="${day.id}" ${day.id === state.day ? "selected" : ""}>SEP ${Number(day.id)}</option>`).join("")}</select></label><label><span>${l("Category", "类别")}</span><select name="category">${C.categories.map((category) => `<option value="${category[0]}">${esc(state.lang === "zh" ? category[4] : category[3])}</option>`).join("")}</select></label><label><span>${l("Amount", "金额")}</span><input name="amount" type="number" min="0.01" max="10000000" step="0.01" inputmode="decimal" required placeholder="0"></label><label><span>${l("Currency", "货币")}</span><select name="currency"><option>JPY</option><option>EUR</option><option>CNY</option></select></label><label><span>${l("Paid by", "付款人")}</span><select name="payer"><option value="shared">${l("Shared", "共同")}</option><option value="me">${l("Me", "我")}</option><option value="partner">${l("Partner", "对方")}</option></select></label><label class="expense-note"><span>${l("Note", "备注")}</span><input name="note" maxlength="160" placeholder="${l("Dinner, train, souvenir…", "晚餐、列车、纪念品……")}"></label><button class="feature-button primary" type="submit">${l("Add expense", "添加支出")}</button></form>
        <div class="expense-table"><header><h3>${l("Recent entries", "最近记录")}</h3>${expenses.length ? `<button class="feature-button" data-export-expenses>${l("Export CSV", "导出 CSV")}</button>` : ""}</header>${rows || `<div class="expense-empty"><span>¥</span><h3>${l("Nothing logged yet", "尚无记录")}</h3><p>${l("Add expenses as you spend; the plan stays visible beside the actuals.", "消费时随手添加；计划金额会始终与实际支出并列显示。")}</p></div>`}</div></section>`;
    };

    const download = (name, type, content) => {
      try {
        if (window.__exportTripFileNative?.({ filename: name, mime: type, mimeType: type, encoding: "utf8", content }) === true) return;
      } catch {}
      const blob = new Blob([content], { type }), url = URL.createObjectURL(blob), anchor = document.createElement("a");
      anchor.href = url; anchor.download = name; document.body.append(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const exportBackup = () => download(`Japan-Trip-2026-backup-${new Date().toISOString().slice(0, 10)}.json`, "application/json", JSON.stringify(bridge.snapshot(), null, 2));
    const importBackup = async (file) => {
      if (!file || file.size > 1000000) throw new Error(l("Choose a JSON backup smaller than 1 MB.", "请选择小于 1 MB 的 JSON 备份。"));
      const parsed = JSON.parse(await file.text());
      if (!parsed || parsed.version !== 1 || !parsed.storage || typeof parsed.storage !== "object") throw new Error(l("This is not a compatible trip backup.", "这不是兼容的旅行备份。"));
      const rawValidators = {
        "japan-language-v2": (value) => ["en", "zh"].includes(value),
        "japan-view-v2": (value) => ["today", "overview", "itinerary", "map", "bookings", "budget"].includes(value),
        "japan-day-v2": (value) => dayIds.has(value),
      };
      const staged = new Map();
      STORAGE_KEYS.forEach((key) => {
        if (!Object.hasOwn(parsed.storage, key)) return staged.set(key, null);
        const value = parsed.storage[key];
        if (typeof value !== "string" || value.length > 750000) throw new Error(l("The backup contains invalid stored data.", "备份中包含无效的保存数据。"));
        if (rawValidators[key]) {
          if (!rawValidators[key](value)) throw new Error(l("The backup contains an invalid app setting.", "备份中包含无效的应用设置。"));
        } else {
          try { JSON.parse(value); } catch { throw new Error(l("The backup contains malformed JSON memory.", "备份中的 JSON 数据格式错误。")); }
        }
        staged.set(key, value);
      });
      const previous = new Map(STORAGE_KEYS.map((key) => [key, localStorage.getItem(key)]));
      try {
        staged.forEach((value, key) => value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value));
      } catch {
        previous.forEach((value, key) => {
          try {
            if (value === null) localStorage.removeItem(key);
            else localStorage.setItem(key, value);
          } catch {}
        });
        throw new Error(l("Storage was full. Nothing from the backup was applied.", "存储空间已满，备份内容均未应用。"));
      }
      bridge.syncNative();
      announce(l("Backup imported. Reloading saved trip memory…", "备份已导入，正在重新载入旅行数据……"));
      window.setTimeout(() => location.reload(), 400);
    };
    const exportExpenses = () => {
      const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const rows = [["day", "category", "amount", "currency", "jpy", "payer", "note", "created_at"], ...expenses.map((item) => [item.dayId, item.categoryId, item.amountEntered, item.currency, item.normalizedJPY, item.payer, item.note, item.createdAt])];
      download("Japan-Trip-2026-expenses.csv", "text/csv;charset=utf-8", `\uFEFF${rows.map((row) => row.map(quote).join(",")).join("\n")}`);
    };

    const initMap = () => {
      const element = document.getElementById("trip-map");
      if (!element || !window.L) {
        document.getElementById("map-offline")?.removeAttribute("hidden");
        return;
      }
      const day = state.day, refs = effectiveRouteRefs(day), foodRefs = mapPreferences.showFood ? (mapData.foodByDay[day] || []).filter((id) => mapData.places[id]) : [];
      const points = refs.map((id) => mapData.places[id]).filter(Boolean);
      if (!points.length) return;
      mapInstance = L.map(element, { zoomControl: true, scrollWheelZoom: false });
      mapMarkers = new Map();
      const tiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" });
      let tileErrors = 0;
      tiles.on("tileerror", () => { if (++tileErrors >= 2) document.getElementById("map-offline")?.removeAttribute("hidden"); });
      tiles.addTo(mapInstance);
      const latLngs = [];
      refs.forEach((id, index) => {
        const point = mapData.places[id], latLng = [point.lat, point.lng]; latLngs.push(latLng);
        const marker = L.marker(latLng, { icon: L.divIcon({ className: "map-number-icon", html: `<span>${index + 1}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }), title: point.name, keyboard: true }).addTo(mapInstance);
        marker.bindPopup(`<b>${esc(point.name)}</b><br><small>${esc(placeMeta(point))}</small><br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${point.lat},${point.lng}`)}" target="_blank" rel="noopener">${l("Open exact map ↗", "打开准确地图 ↗")}</a>`);
        mapMarkers.set(id, marker);
      });
      foodRefs.forEach((id) => {
        const point = mapData.places[id], marker = L.circleMarker([point.lat, point.lng], { radius: 8, color: "#9a3f2d", weight: 3, fillColor: "#fff6ea", fillOpacity: 1 }).addTo(mapInstance);
        marker.bindPopup(`<b>${esc(point.name)}</b><br><small>${l("Food option", "餐饮选项")}</small><br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${point.lat},${point.lng}`)}" target="_blank" rel="noopener">${l("Open exact map ↗", "打开准确地图 ↗")}</a>`);
        mapMarkers.set(id, marker);
      });
      if (latLngs.length > 1) L.polyline(latLngs, { color: "#bd412c", weight: 4, opacity: 0.82, lineJoin: "round" }).addTo(mapInstance);
      mapInstance.fitBounds(L.latLngBounds(latLngs), { padding: [28, 28], maxZoom: 14 });
      window.setTimeout(() => mapInstance?.invalidateSize(), 50);
    };

    const focusSelectorAfterRender = (selector) => window.requestAnimationFrame(() => {
      const target = document.querySelector(selector);
      if (target && typeof target.focus === "function") target.focus({ preventScroll: true });
    });
    const focusDataAfterRender = (attribute, value) => window.requestAnimationFrame(() => {
      const target = [...document.querySelectorAll(`[${attribute}]`)].find((element) => element.getAttribute(attribute) === value);
      if (target && typeof target.focus === "function") target.focus({ preventScroll: true });
    });

    const bind = () => {
      document.querySelectorAll("[data-scenario-mode]").forEach((button) => button.addEventListener("click", () => {
        const day = button.dataset.scenarioDay, current = scenarioFor(day);
        scenarios[day] = { mode: modeIds.has(button.dataset.scenarioMode) ? button.dataset.scenarioMode : "normal", delay: current.delay };
        keeps[day] = {};
        const mode = scenarios[day].mode;
        persist("japan-scenarios-v1", scenarios); persist("japan-scenario-keeps-v1", keeps); render();
        focusSelectorAfterRender(`[data-scenario-day="${day}"][data-scenario-mode="${mode}"]`);
        announce(l("Fallback plan updated.", "备用计划已更新。"));
      }));
      document.querySelectorAll("[data-scenario-delay]").forEach((select) => select.addEventListener("change", () => {
        const day = select.dataset.scenarioDelay, current = scenarioFor(day), delay = Number(select.value);
        scenarios[day] = { mode: current.mode, delay: delayIds.has(delay) ? delay : 0 };
        keeps[day] = {};
        persist("japan-scenarios-v1", scenarios); persist("japan-scenario-keeps-v1", keeps); render();
        focusDataAfterRender("data-scenario-delay", day);
        announce(l("Delay plan recalculated.", "延误计划已重新计算。"));
      }));
      document.querySelectorAll("[data-scenario-keep]").forEach((button) => button.addEventListener("click", () => {
        const [day] = button.dataset.scenarioKeep.split("-");
        keeps[day] = { ...(keeps[day] || {}), [button.dataset.scenarioKeep]: true };
        persist("japan-scenario-keeps-v1", keeps); render();
        focusDataAfterRender("data-scenario-delay", day);
        announce(l("Stop kept as a scenario override.", "该地点已作为情景覆盖保留。"));
      }));
      document.querySelectorAll("[data-progress]").forEach((button) => button.addEventListener("click", () => {
        const id = button.dataset.progress; if (!eventIds.has(id)) return;
        progress[id] = !progress[id]; persist("japan-progress-v1", progress); render();
        focusDataAfterRender("data-progress", id);
        announce(progress[id] ? l("Moment marked complete.", "节点已标记完成。") : l("Completion undone.", "已撤销完成。"));
      }));
      document.querySelectorAll("[data-today-preview]").forEach((button) => button.addEventListener("click", () => {
        state.day = button.dataset.todayPreview; saveRaw("japan-day-v2", state.day); bridge.syncNative(); render();
      }));
      document.querySelectorAll("[data-map-day]").forEach((button) => button.addEventListener("click", () => navigate("map", button.dataset.mapDay)));
      document.querySelector("[data-map-foods]")?.addEventListener("click", () => {
        mapPreferences.showFood = !mapPreferences.showFood; persist("japan-map-preferences-v1", mapPreferences); render();
        focusSelectorAfterRender("[data-map-foods]");
      });
      document.querySelectorAll("[data-map-stop]").forEach((button) => button.addEventListener("click", () => {
        const marker = mapMarkers.get(button.dataset.mapStop); if (!marker || !mapInstance) return;
        mapInstance.setView(marker.getLatLng(), Math.max(mapInstance.getZoom(), 15), { animate: true }); marker.openPopup();
      }));
      document.querySelectorAll("[data-checklist]").forEach((button) => button.addEventListener("click", () => {
        const id = button.dataset.checklist;
        if (button.dataset.custom === "true") {
          customTasks = customTasks.map((item) => item.id === id ? { ...item, done: !item.done } : item);
          persist("japan-custom-checklist-v1", customTasks);
        } else if (checklistIds.has(id)) {
          checklistState[id] = !checklistState[id]; persist("japan-checklist-v1", checklistState);
        }
        render();
        focusDataAfterRender("data-checklist", id);
      }));
      document.querySelectorAll("[data-delete-task]").forEach((button) => button.addEventListener("click", () => {
        if (!(window.confirm?.(l("Delete this task?", "删除这个任务？")) ?? true)) return;
        customTasks = customTasks.filter((item) => item.id !== button.dataset.deleteTask); persist("japan-custom-checklist-v1", customTasks); render();
        focusSelectorAfterRender("#custom-task-form input[name=\"title\"]");
        announce(l("Task deleted.", "任务已删除。"));
      }));
      document.getElementById("custom-task-form")?.addEventListener("submit", (event) => {
        event.preventDefault(); const data = new FormData(event.currentTarget), title = clean(data.get("title"), 120);
        if (!title) return;
        const id = uuid(), due = data.get("due");
        customTasks.push({ id, title, due: validDate(due) ? due : "", group: Object.hasOwn(GROUP_LABELS, data.get("group")) ? data.get("group") : "custom", done: false, createdAt: new Date().toISOString() });
        customTasks = customTasks.slice(-50); persist("japan-custom-checklist-v1", customTasks); render();
        focusDataAfterRender("data-checklist", id);
        announce(l("Task added.", "任务已添加。"));
      });
      document.getElementById("usj-times-form")?.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const nextTimes = Object.fromEntries(["nintendo", "headline", "harry"].map((key) => [key, String(data.get(key) || "")]));
        if (!Object.values(nextTimes).every(validTime)) return announce(l("Enter all three valid USJ times.", "请填写三个有效的 USJ 时间。"));
        usjTimes = nextTimes;
        persist("japan-usj-times-v1", usjTimes); render();
        focusSelectorAfterRender("#usj-times-form button[type=\"submit\"]");
        announce(l("USJ times saved and feasibility recalculated.", "USJ 时段已保存，并重新计算可行性。"));
      });
      document.getElementById("expense-form")?.addEventListener("submit", (event) => {
        event.preventDefault(); const data = new FormData(event.currentTarget), amount = Number(data.get("amount")), currency = data.get("currency"), category = data.get("category"), payer = data.get("payer"), day = data.get("day");
        if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000 || !currencies.has(currency) || !categoryIds.has(category) || !payers.has(payer) || !dayIds.has(day)) return announce(l("Check the expense fields.", "请检查支出字段。"));
        const id = uuid();
        expenses.push({ id, dayId: day, categoryId: category, amountEntered: Math.round(amount * 100) / 100, currency, normalizedJPY: Math.round(convertToJPY(amount, currency)), payer, note: clean(data.get("note"), 160), createdAt: new Date().toISOString() });
        expenses = expenses.slice(-300); persist("japan-expenses-v1", expenses); render();
        focusDataAfterRender("data-delete-expense", id);
        announce(l("Expense added.", "支出已添加。"));
      });
      document.querySelectorAll("[data-delete-expense]").forEach((button) => button.addEventListener("click", () => {
        if (!(window.confirm?.(l("Delete this expense?", "删除这笔支出？")) ?? true)) return;
        expenses = expenses.filter((item) => item.id !== button.dataset.deleteExpense); persist("japan-expenses-v1", expenses); render();
        focusSelectorAfterRender("#expense-form input[name=\"amount\"]");
        announce(l("Expense deleted.", "支出已删除。"));
      }));
      document.querySelector("[data-export-expenses]")?.addEventListener("click", exportExpenses);
      document.querySelector("[data-export-backup]")?.addEventListener("click", exportBackup);
      document.querySelector("[data-import-backup]")?.addEventListener("change", (event) => importBackup(event.target.files?.[0]).catch((error) => announce(error.message)));
    };

    const afterRender = () => {
      clearInterval(todayTimer);
      if (mapInstance) { mapInstance.remove(); mapInstance = null; mapMarkers.clear(); }
      if (state.view === "map") initMap();
      if (state.view === "today" && tripPhase().kind === "during") todayTimer = window.setInterval(() => render(), 60000);
    };

    if (!window.__japanTripExportFeedbackInstalled) {
      window.__japanTripExportFeedbackInstalled = true;
      window.addEventListener("nativeTripExportResult", (event) => {
        const detail = event.detail || {};
        if (detail.status === "failed") announce(clean(detail.message, 240) || l("The export could not be shared.", "无法共享导出文件。"));
        if (detail.status === "completed") announce(l("Export shared successfully.", "导出文件已成功共享。"));
      });
    }

    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}), { once: true });
    }

    return {
      todayHtml,
      mapHtml,
      scheduleCardHtml,
      prepHtml,
      expenseHtml,
      exclusion,
      isScenarioExcluded: isExcluded,
      bind,
      afterRender,
      backupHtml,
      snapshot: bridge.snapshot,
    };
  };
})();

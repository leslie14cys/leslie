import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Award,
  BadgeInfo,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Flame,
  GraduationCap,
  HeartPulse,
  History,
  RefreshCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Target,
  Trash2,
  Trophy,
  UserRound,
} from "lucide-react";
import "./styles.css";

const SAVE_KEY = "vocational-life-sim-v1";
const SAVE_VERSION = 5;
const KEY_AGES = new Set([7, 13, 17, 18, 22, 30, 40, 50]);

const randomFrom = (items) => items[Math.floor(Math.random() * items.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const average = (items) => Math.round(items.reduce((sum, value) => sum + value, 0) / items.length);
const deepClone = (value) => (typeof structuredClone === "function" ? structuredClone(value) : JSON.parse(JSON.stringify(value)));

const statLabels = {
  health: "健康",
  wealth: "财富",
  learning: "学习",
  social: "社交",
  art: "艺术",
  pressure: "压力",
};

const riasecLabels = {
  realistic: "现实型 R",
  investigative: "研究型 I",
  artistic: "艺术型 A",
  social: "社会型 S",
  enterprising: "企业型 E",
  conventional: "常规型 C",
};

const talentLabels = {
  visualExpression: "视觉表达",
  technicalCraft: "技术实操",
  serviceCommunication: "沟通服务",
  businessOperation: "商业运营",
  researchLearning: "研究学习",
  stableExecution: "稳定执行",
};

const talentToRiasec = {
  visualExpression: ["artistic"],
  technicalCraft: ["realistic", "investigative"],
  serviceCommunication: ["social"],
  businessOperation: ["enterprising"],
  researchLearning: ["investigative"],
  stableExecution: ["conventional", "realistic"],
};

const talentMeta = {
  visualExpression: {
    icon: "VIS",
    riasec: { artistic: 18 },
    stats: { art: 8, learning: 2 },
    selfEfficacy: { creativeTasks: 12 },
    outcome: { achievement: 8, freedom: 5 },
    title: "色彩感知者",
  },
  technicalCraft: {
    icon: "TEC",
    riasec: { realistic: 14, investigative: 8 },
    stats: { learning: 5 },
    selfEfficacy: { handsOnTasks: 12 },
    outcome: { stableIncome: 6, achievement: 5 },
    title: "实操修理师",
  },
  serviceCommunication: {
    icon: "SOC",
    riasec: { social: 18 },
    stats: { social: 8 },
    selfEfficacy: { socialTasks: 12 },
    outcome: { recognition: 8, balance: 4 },
    title: "关系连接者",
  },
  businessOperation: {
    icon: "BUS",
    riasec: { enterprising: 18 },
    stats: { social: 4, learning: 3 },
    selfEfficacy: { opportunityTasks: 12 },
    outcome: { stableIncome: 8, recognition: 5 },
    title: "机会经营者",
  },
  researchLearning: {
    icon: "RES",
    riasec: { investigative: 18 },
    stats: { learning: 8 },
    selfEfficacy: { learningTasks: 12 },
    outcome: { achievement: 8 },
    title: "资料探索者",
  },
  stableExecution: {
    icon: "EXE",
    riasec: { conventional: 16, realistic: 6 },
    stats: { pressure: -4, learning: 3 },
    selfEfficacy: { routineTasks: 12 },
    outcome: { stableIncome: 9, balance: 5 },
    title: "稳定执行者",
  },
};

const barrierPool = [
  { key: "resourceLimit", label: "资源有限", description: "家庭资金和外部课程机会有限。", impact: { wealth: -1200, supports: { family: -8 } } },
  { key: "lowConfidence", label: "信心不足", description: "容易低估自己的能力，需要更多正反馈。", impact: { selfEfficacy: { confidence: -12 } } },
  { key: "pressureSensitive", label: "压力敏感", description: "高压环境下表现波动，需要节奏管理。", impact: { pressure: 8, selfEfficacy: { resilience: -8 } } },
  { key: "informationGap", label: "信息缺口", description: "对真实岗位和升学路径了解不足。", impact: { careerMaturity: { information: -8 } } },
  { key: "familyExpectation", label: "期待拉扯", description: "家人更看重稳定，个人兴趣需要用证据争取。", impact: { supports: { family: -5 }, pressure: 5 } },
];

const birthRegions = ["川西平原的小城", "成渝交界的县城", "嘉陵江边的老城区", "川南丘陵镇", "攀西山地社区", "成都近郊新城"];
const familyBackgrounds = [
  "父母经营小店，收入不高但愿意投入教育。",
  "家庭成员多，资源紧张，照顾与责任很早进入生活。",
  "家中有人从事制造业，对技能型职业有直观认识。",
  "长辈重视稳定，希望孩子将来有一份可靠工作。",
  "家里支持艺术兴趣，但对长期路径缺乏清晰判断。",
];
const clubs = ["手绘社", "摄影与短视频社", "技能竞赛队", "志愿服务队", "创业实践社", "校园融媒体中心"];
const schoolsByPath = {
  vocational: ["市级中职学校", "区县职业高中", "民办技工学校"],
  college: ["应用型本科院校", "高职专科院校", "职业本科试点院校"],
  work: ["本地工作室", "连锁门店", "制造企业车间", "社区服务机构"],
};

function scoreObject(keys, min = 22, max = 58) {
  return Object.fromEntries(keys.map((key) => [key, randomInt(min, max)]));
}

function baseCareerProfile() {
  return {
    riasec: scoreObject(Object.keys(riasecLabels), 18, 56),
    talents: scoreObject(Object.keys(talentLabels), 18, 56),
    selfEfficacy: {
      confidence: randomInt(30, 58),
      creativeTasks: randomInt(28, 58),
      handsOnTasks: randomInt(28, 58),
      socialTasks: randomInt(28, 58),
      opportunityTasks: randomInt(24, 54),
      learningTasks: randomInt(30, 60),
      routineTasks: randomInt(30, 60),
      resilience: randomInt(30, 58),
    },
    outcomeExpectations: {
      stableIncome: randomInt(34, 64),
      freedom: randomInt(26, 58),
      recognition: randomInt(26, 58),
      achievement: randomInt(30, 62),
      balance: randomInt(30, 64),
    },
    supports: {
      family: randomInt(28, 60),
      teachers: randomInt(24, 54),
      peers: randomInt(24, 54),
      resources: randomInt(20, 52),
    },
    barriers: {},
    careerMaturity: {
      awareness: randomInt(12, 28),
      information: randomInt(10, 25),
      goals: randomInt(8, 24),
      action: randomInt(10, 26),
    },
    careerNarrative: {
      identity: "正在形成",
      evidence: [],
      questions: ["我真正擅长什么？", "我愿意长期投入什么？"],
    },
  };
}

function addNested(base, delta = {}) {
  const next = deepClone(base);
  Object.entries(delta).forEach(([group, values]) => {
    if (typeof values === "number") {
      next[group] = clamp((next[group] ?? 0) + values);
      return;
    }
    next[group] = next[group] ?? {};
    Object.entries(values).forEach(([key, value]) => {
      next[group][key] = clamp((next[group][key] ?? 0) + value);
    });
  });
  return next;
}

function addStats(stats, delta = {}) {
  const next = { ...stats };
  Object.entries(delta).forEach(([key, value]) => {
    if (key === "wealth") {
      next.wealth = Math.max(0, next.wealth + value);
    } else {
      next[key] = clamp((next[key] ?? 0) + value);
    }
  });
  return next;
}

function createTalentProfile(character) {
  const profile = character.careerProfile;
  const ranked = Object.entries(profile.talents).sort((a, b) => b[1] - a[1]);
  const main = ranked.slice(0, 2).map(([key]) => key);
  const latent = ranked[2]?.[0] ?? "researchLearning";
  const barrier = randomFrom(barrierPool);

  main.forEach((talent) => {
    const meta = talentMeta[talent];
    profile.talents[talent] = clamp(profile.talents[talent] + 18);
    profile.riasec = addNested({ riasec: profile.riasec }, { riasec: meta.riasec }).riasec;
    profile.selfEfficacy = addNested({ selfEfficacy: profile.selfEfficacy }, { selfEfficacy: meta.selfEfficacy }).selfEfficacy;
    profile.outcomeExpectations = addNested({ outcomeExpectations: profile.outcomeExpectations }, { outcomeExpectations: meta.outcome }).outcomeExpectations;
    character.stats = addStats(character.stats, meta.stats);
  });

  profile.talents[latent] = clamp(profile.talents[latent] + 8);
  profile.barriers[barrier.key] = barrier;
  applyBarrier(character, barrier);
  profile.careerNarrative.identity = `${main.map((key) => talentLabels[key]).join(" + ")}型学习者`;

  return { main, latent, barrier };
}

function applyBarrier(character, barrier) {
  if (barrier.impact.wealth || barrier.impact.pressure) {
    character.stats = addStats(character.stats, {
      wealth: barrier.impact.wealth ?? 0,
      pressure: barrier.impact.pressure ?? 0,
    });
  }
  if (barrier.impact.supports) {
    character.careerProfile.supports = addNested(
      { supports: character.careerProfile.supports },
      { supports: barrier.impact.supports }
    ).supports;
  }
  if (barrier.impact.selfEfficacy) {
    character.careerProfile.selfEfficacy = addNested(
      { selfEfficacy: character.careerProfile.selfEfficacy },
      { selfEfficacy: barrier.impact.selfEfficacy }
    ).selfEfficacy;
  }
  if (barrier.impact.careerMaturity) {
    character.careerProfile.careerMaturity = addNested(
      { careerMaturity: character.careerProfile.careerMaturity },
      { careerMaturity: barrier.impact.careerMaturity }
    ).careerMaturity;
  }
}

function createCharacter() {
  const character = {
    id: crypto.randomUUID(),
    name: randomFrom(["林澈", "周见川", "陈若晴", "罗一鸣", "唐念", "许知远"]),
    gender: randomFrom(["女", "男", "非限定"]),
    birthRegion: randomFrom(birthRegions),
    birthDate: `${randomInt(2005, 2026)}-${String(randomInt(1, 12)).padStart(2, "0")}-${String(randomInt(1, 28)).padStart(2, "0")}`,
    familyBackground: randomFrom(familyBackgrounds),
    school: "未入学",
    major: "未定",
    club: "未加入",
    path: "幼年",
    job: "未就业",
    relationship: "主要依赖家人",
    stats: {
      health: randomInt(62, 88),
      wealth: randomInt(1200, 18000),
      learning: randomInt(35, 58),
      social: randomInt(30, 55),
      art: randomInt(32, 62),
      pressure: randomInt(10, 30),
    },
    careerProfile: baseCareerProfile(),
  };

  character.talentProfile = createTalentProfile(character);
  character.title = "尚未形成称号";
  return character;
}

function titleForCharacter(character, age = 1) {
  if (age < 7) return "尚未形成称号";
  const [first, second] = character.talentProfile.main;
  const has = (talent) => first === talent || second === talent;
  if (age < 17) {
    if (has("visualExpression")) return "图像观察者";
    if (has("technicalCraft")) return "动手探索者";
    if (has("serviceCommunication")) return "同伴连接者";
    if (has("businessOperation")) return "规则组织者";
    if (has("researchLearning")) return "好奇记录者";
    return "稳定练习者";
  }
  if (age < 22) {
    if (has("visualExpression")) return "见习创作者";
    if (has("technicalCraft")) return "技能探索者";
    if (has("serviceCommunication")) return "关系协调者";
    if (has("businessOperation")) return "机会经营者";
    if (has("researchLearning")) return "资料研究员";
    return "稳定执行者";
  }
  if (has("visualExpression")) return "视觉方案师";
  if (has("technicalCraft")) return "技术实作者";
  if (has("serviceCommunication")) return "协作服务者";
  if (has("businessOperation")) return "运营推进者";
  if (has("researchLearning")) return "学习研究者";
  return "可靠执行者";
}

function displayIdentityLabel(character, age) {
  if (age < 7) return `观察标签：${character.talentProfile.main.map((key) => talentLabels[key]).join(" / ")}`;
  return `称号：${titleForCharacter(character, age)}`;
}

function createInitialGame() {
  const character = createCharacter();
  const firstEvent = {
    id: "birth_context",
    age: 1,
    title: "一岁：天赋底色初现",
    description: `${character.name}出生在${character.birthRegion}。${character.familyBackground}初始财富为 ${character.stats.wealth}。早期观察显示：${character.talentProfile.main.map((key) => talentLabels[key]).join("、")}更容易被激活。`,
    choices: [],
    selectedChoice: "自动事件",
    reflection: "早期天赋不是命运，只是更容易获得投入感的入口。",
  };
  const seed = {
    version: SAVE_VERSION,
    character,
    age: 1,
    phase: phaseForAge(1, character),
    timeline: [firstEvent],
    reflections: [],
    achievements: [],
    isDead: false,
    deathAge: randomInt(72, 92),
  };
  return { ...seed, currentEvent: generateEvent(seed) };
}

function phaseForAge(age, character) {
  if (age < 7) return "幼年探索";
  if (age < 13) return "兴趣启蒙";
  if (age < 17) return "自我概念";
  if (age < 18) return "专业选择";
  if (age < 22) {
    if (character.path === "work") return "早期就业";
    if (character.path === "vocational") return "技校/高职";
    return "升学/训练";
  }
  if (age < 30) return "初入职场";
  if (age < 50) return "职业发展";
  return "退休生活";
}

function topKey(group) {
  return Object.entries(group).sort((a, b) => b[1] - a[1])[0]?.[0];
}

function choice(id, label, statDelta, careerDelta, note, meta = {}) {
  return { id, label, statDelta, careerDelta, note, meta };
}

function eventTemplate(id, title, description, choices, meta = {}) {
  return { id, title, description, choices, meta };
}

function generateEvent(state) {
  if (state.isDead) return null;
  const age = state.age + 1;
  if (age >= state.deathAge || state.character.stats.health <= 8) {
    return eventTemplate(
      `death_${age}`,
      `${age}岁：人生终点`,
      "年龄、健康、压力和长期生活方式共同形成结局。系统将生成完整人生总结。",
      [choice("A", "查看人生总结", {}, {}, "人生终局。", { theory: "lifeSummary" })]
    );
  }

  const nextEvent = keyAgeEvent(state, age) ?? commonEvent(state, age);
  return {
    ...nextEvent,
    age,
    choices: generateTalentBasedChoices(state, nextEvent.choices),
  };
}

function commonEvent(state, age) {
  const pool = eventPoolForAge(state, age);
  const used = new Set(state.timeline.map((item) => item.id));
  const fresh = pool.filter((event) => !used.has(event.id));
  return randomFrom(fresh.length ? fresh : [adaptiveEventForAge(state, age)]);
}

function keyAgeEvent(state, age) {
  const options = {
    7: eventTemplate(
      "key_7_interest",
      "7岁：兴趣线索关卡",
      "入学后，你开始在课堂、手工、游戏和同伴互动中看见自己的偏好。你需要选择一种方式继续试探天赋。",
      [
        choice("A", "每周完成一个视觉小作品", { art: 7, learning: 2, pressure: 2 }, { talents: { visualExpression: 7 }, riasec: { artistic: 6 }, careerMaturity: { action: 3 } }, "兴趣被作品化。", { talents: ["visualExpression"], riasec: ["artistic"], values: ["achievement"] }),
        choice("B", "参加工具、模型或拆装活动", { learning: 5, pressure: 1 }, { talents: { technicalCraft: 7 }, riasec: { realistic: 6, investigative: 3 } }, "技术操作被激活。", { talents: ["technicalCraft"], riasec: ["realistic"] }),
        choice("C", "加入班级服务和合作任务", { social: 7, pressure: -1 }, { talents: { serviceCommunication: 7 }, riasec: { social: 6 } }, "社会性优势开始出现。", { talents: ["serviceCommunication"], riasec: ["social"] }),
        choice("D", "建立稳定作息和基础练习", { learning: 5, pressure: -1 }, { talents: { stableExecution: 6 }, riasec: { conventional: 5 } }, "执行习惯更稳定。", { talents: ["stableExecution"], riasec: ["conventional"], values: ["stableIncome"] }),
      ],
      { theory: "Super" }
    ),
    13: eventTemplate(
      "key_13_self",
      "13岁：自我概念关卡",
      "你开始比较成绩、特长和他人评价。这个阶段的关键不是定终身，而是把模糊的喜欢变成可观察证据。",
      [
        choice("A", "公开展示作品并接受反馈", { art: 5, pressure: 4 }, { talents: { visualExpression: 5 }, selfEfficacy: { confidence: 4, creativeTasks: 4 }, careerMaturity: { action: 3 } }, "自我概念更接近创意表达。", { talents: ["visualExpression"], riasec: ["artistic"] }),
        choice("B", "收集三个真实职业案例", { learning: 5 }, { talents: { researchLearning: 5 }, careerMaturity: { information: 6, awareness: 3 } }, "职业信息意识增强。", { talents: ["researchLearning"], riasec: ["investigative"] }),
        choice("C", "组织一次小组任务", { social: 5, pressure: 2 }, { talents: { serviceCommunication: 4, businessOperation: 3 }, selfEfficacy: { socialTasks: 4 } }, "沟通与组织经验增加。", { talents: ["serviceCommunication", "businessOperation"], riasec: ["social", "enterprising"] }),
        choice("D", "减少比较，先稳住基础成绩", { learning: 4, pressure: -3 }, { talents: { stableExecution: 4 }, selfEfficacy: { routineTasks: 3 } }, "基础稳定，自我探索较慢。", { talents: ["stableExecution"], riasec: ["conventional"] }),
      ],
      { theory: "Super" }
    ),
    17: eventTemplate(
      "key_17_major",
      "17岁：中职专业选择关卡",
      "你需要在专业、技能竞赛、升学和就业之间做阶段性选择。系统会根据天赋给出契合度，但不会替你决定。",
      [
        choice("A", "数字媒体/平面设计方向", { art: 6, learning: 3, pressure: 2 }, { talents: { visualExpression: 7 }, riasec: { artistic: 6 }, careerMaturity: { goals: 4 } }, "专业身份靠近视觉表达。", { talents: ["visualExpression"], riasec: ["artistic"], values: ["achievement", "freedom"], path: "design" }),
        choice("B", "智能制造/技术实训方向", { learning: 5, pressure: 2 }, { talents: { technicalCraft: 7 }, riasec: { realistic: 6, investigative: 3 }, careerMaturity: { goals: 4 } }, "专业身份靠近技术实操。", { talents: ["technicalCraft"], riasec: ["realistic"], values: ["stableIncome"], path: "technical" }),
        choice("C", "电商运营/新媒体方向", { social: 4, learning: 3, pressure: 3 }, { talents: { businessOperation: 7, serviceCommunication: 3 }, riasec: { enterprising: 6 }, careerMaturity: { goals: 4 } }, "专业身份靠近商业转化。", { talents: ["businessOperation", "serviceCommunication"], riasec: ["enterprising", "social"], values: ["recognition", "stableIncome"], path: "operation" }),
        choice("D", "先综合探索，做三类体验任务", { learning: 4, pressure: 1 }, { talents: { researchLearning: 5 }, careerMaturity: { awareness: 5, information: 5 } }, "探索面扩大，目标需要后续收束。", { talents: ["researchLearning"], riasec: ["investigative"], values: ["balance"], path: "explore" }),
      ],
      { theory: "RIASEC" }
    ),
    18: eventTemplate(
      "key_18_path",
      "18岁：升学/技校/就业转职关卡",
      "下一阶段会改变资源、压力和同伴圈。高契合路径更顺手，挑战路径也可能通过支持和自我效能跑通。",
      [
        choice("A", "进入高职/职业本科，主攻数字创意", { wealth: -3000, learning: 6, art: 5, pressure: 3 }, { talents: { visualExpression: 5, researchLearning: 3 }, careerMaturity: { goals: 4, action: 3 } }, "升学资源增加。", { talents: ["visualExpression", "researchLearning"], riasec: ["artistic", "investigative"], values: ["achievement"], path: "college" }),
        choice("B", "进入技校/培训项目，强化实操", { wealth: -1800, learning: 4, pressure: 2 }, { talents: { technicalCraft: 6, stableExecution: 3 }, careerMaturity: { action: 4 } }, "实操训练增加。", { talents: ["technicalCraft", "stableExecution"], riasec: ["realistic", "conventional"], values: ["stableIncome"], path: "vocational" }),
        choice("C", "直接就业，从助理岗位开始", { wealth: 4500, social: 3, pressure: 5 }, { talents: { stableExecution: 4, serviceCommunication: 3 }, careerMaturity: { action: 5 } }, "收入增加，适应压力上升。", { talents: ["stableExecution", "serviceCommunication"], riasec: ["realistic", "social"], values: ["stableIncome"], path: "work" }),
        choice("D", "边工作边自学，保留转向可能", { wealth: 2000, learning: 3, pressure: 6 }, { talents: { researchLearning: 4, stableExecution: 3 }, careerMaturity: { goals: 3 } }, "自由度高，但自律要求更高。", { talents: ["researchLearning", "stableExecution"], riasec: ["investigative", "conventional"], values: ["freedom"], path: "hybrid" }),
      ],
      { theory: "SCCT" }
    ),
    22: eventTemplate(
      "key_22_decision",
      "22岁：就业/升学决策关卡",
      "你已经积累课程、作品或岗位经验。现在要判断：继续深造、就业、转向，还是休整后重建节奏。",
      [
        choice("A", "进入相关行业，升级作品集", { wealth: 9000, art: 3, pressure: 4 }, { talents: { visualExpression: 4, stableExecution: 3 }, careerMaturity: { action: 5 } }, "真实项目成为职业信用。", { talents: ["visualExpression", "stableExecution"], riasec: ["artistic", "conventional"], values: ["achievement"], outcome: "job" }),
        choice("B", "继续升学或考证", { wealth: -4500, learning: 7, pressure: 4 }, { talents: { researchLearning: 6 }, careerMaturity: { goals: 4 } }, "理论和学历补强。", { talents: ["researchLearning"], riasec: ["investigative"], values: ["achievement"], outcome: "graduate" }),
        choice("C", "转向新媒体/电商运营", { wealth: 7000, social: 4, pressure: 5 }, { talents: { businessOperation: 6, serviceCommunication: 3 }, careerMaturity: { action: 4 } }, "商业转化经验增加。", { talents: ["businessOperation", "serviceCommunication"], riasec: ["enterprising", "social"], values: ["recognition"], outcome: "operation" }),
        choice("D", "短期休整，重新评估生活节奏", { health: 6, wealth: -2500, pressure: -8 }, { careerMaturity: { awareness: 4 }, outcomeExpectations: { balance: 6 } }, "降低压力，行动节奏需要重建。", { talents: ["stableExecution"], riasec: ["conventional"], values: ["balance"], outcome: "rest" }),
      ],
      { theory: "SCCT" }
    ),
    30: eventTemplate(
      "key_30_adapt",
      "30岁：职业适应关卡",
      "职业路径已经形成惯性。你要决定是更新能力、扩大影响、尝试副业，还是降低负荷。",
      careerUpgradeChoices(),
      { theory: "Savickas" }
    ),
    40: eventTemplate(
      "key_40_rebuild",
      "40岁：职业转型关卡",
      "家庭责任、健康和职业上限同时出现。你需要重新解释自己的职业价值。",
      midCareerChoices(),
      { theory: "Savickas" }
    ),
    50: eventTemplate(
      "key_50_legacy",
      "50岁：退休意义关卡",
      "工作不再是唯一身份。过去的能力可以转化为健康管理、家庭关系、社区贡献或作品整理。",
      retirementChoices(),
      { theory: "Super" }
    ),
  };
  return options[age];
}

function eventPoolForAge(state, age) {
  if (age <= 6) return earlyEvents(age);
  if (age <= 12) return primaryEvents(age);
  if (age <= 16) return teenEvents(age);
  if (age <= 21) return studentEvents(age, state.character.path);
  if (age <= 29) return youngCareerEvents(age);
  if (age <= 39) return careerEvents(age);
  if (age <= 49) return midCareerEvents(age);
  return retireEvents(age);
}

function earlyEvents(age) {
  const eventsByAge = {
    2: [
      eventTemplate("early_2_play_signal", "2岁：游戏方式分化", "你对积木、涂色、讲故事和模仿照护者有不同反应。照护者需要判断怎样提供探索机会。", [
        choice("A", "做一本涂画小册", { art: 4, pressure: -1 }, { talents: { visualExpression: 4 }, riasec: { artistic: 3 } }, "视觉表达被鼓励。", { talents: ["visualExpression"], riasec: ["artistic"] }),
        choice("B", "玩大颗粒积木和拼插", { learning: 3 }, { talents: { technicalCraft: 4 }, riasec: { realistic: 3 } }, "动手兴趣增加。", { talents: ["technicalCraft"], riasec: ["realistic"] }),
        choice("C", "玩照顾玩偶的角色游戏", { social: 3 }, { talents: { serviceCommunication: 4 }, riasec: { social: 3 } }, "照顾和表达经验增加。", { talents: ["serviceCommunication"], riasec: ["social"] }),
        choice("D", "保持熟悉玩法和固定流程", { health: 2, pressure: -3 }, { talents: { stableExecution: 2 }, outcomeExpectations: { balance: 3 } }, "稳定感提高。", { talents: ["stableExecution"], riasec: ["conventional"], values: ["balance"] }),
      ]),
      eventTemplate("early_2_emotion", "2岁：一次情绪小风暴", "你因为等待、陌生环境或玩具被拿走而哭闹。照护者的处理方式会影响安全感和表达方式。", [
        choice("A", "先安抚，再让你画出情绪", { art: 3, pressure: -2 }, { talents: { visualExpression: 3 }, selfEfficacy: { confidence: 2 } }, "情绪被转化为表达。", { talents: ["visualExpression"] }),
        choice("B", "用拼图或积木转移注意力", { learning: 2, pressure: -1 }, { talents: { technicalCraft: 3 }, selfEfficacy: { handsOnTasks: 2 } }, "动手活动帮助稳定情绪。", { talents: ["technicalCraft"] }),
        choice("C", "引导你说出想要什么", { social: 3, pressure: -1 }, { talents: { serviceCommunication: 3 }, selfEfficacy: { socialTasks: 2 } }, "需求表达能力提高。", { talents: ["serviceCommunication"] }),
        choice("D", "保持固定规则，不额外让步", { health: 1, pressure: 1 }, { talents: { stableExecution: 3 }, selfEfficacy: { routineTasks: 2 } }, "边界感更清晰。", { talents: ["stableExecution"] }),
      ]),
    ],
    3: [
      eventTemplate("early_3_kindergarten_entry", "3岁：第一次集体生活", "你进入幼儿园或托育环境，开始面对等待、轮流、分享和离开照护者。", [
        choice("A", "用画画记录每天见到的事", { art: 4, pressure: -1 }, { talents: { visualExpression: 4 }, selfEfficacy: { confidence: 2 } }, "新环境被转化为表达。", { talents: ["visualExpression"] }),
        choice("B", "多玩积木区和拼插区", { learning: 3 }, { talents: { technicalCraft: 4 }, selfEfficacy: { handsOnTasks: 2 } }, "结构探索增加。", { talents: ["technicalCraft"] }),
        choice("C", "和固定小伙伴一起游戏", { social: 4, pressure: -1 }, { talents: { serviceCommunication: 4 }, supports: { peers: 2 } }, "同伴安全感增加。", { talents: ["serviceCommunication"] }),
        choice("D", "照护者帮你建立入园仪式", { health: 2, pressure: -3 }, { talents: { stableExecution: 3 }, selfEfficacy: { routineTasks: 2 } }, "分离焦虑下降。", { talents: ["stableExecution"] }),
      ]),
      eventTemplate("early_3_language_burst", "3岁：语言表达突然变多", "你开始用更长句子描述看到的东西，也会反复追问“为什么”。", [
        choice("A", "给你讲图画书并复述故事", { art: 2, learning: 3 }, { talents: { visualExpression: 3, researchLearning: 2 } }, "图像和语言连接增强。", { talents: ["visualExpression", "researchLearning"] }),
        choice("B", "一起观察玩具怎么动", { learning: 3 }, { talents: { technicalCraft: 3, researchLearning: 2 } }, "因果探索增加。", { talents: ["technicalCraft", "researchLearning"] }),
        choice("C", "鼓励你表达需要和感受", { social: 4, pressure: -1 }, { talents: { serviceCommunication: 4 } }, "表达需求更清楚。", { talents: ["serviceCommunication"] }),
        choice("D", "固定睡前问答时间", { health: 2, learning: 2 }, { talents: { stableExecution: 3 } }, "语言练习变成稳定习惯。", { talents: ["stableExecution"] }),
      ]),
    ],
    4: [
      eventTemplate("early_4_make_believe", "4岁：假装游戏变复杂", "你开始安排角色、规则和情节，游戏里出现“店铺、医院、修理、舞台”等场景。", [
        choice("A", "搭一个小舞台表演故事", { art: 4, social: 1 }, { talents: { visualExpression: 4, serviceCommunication: 1 } }, "表达和想象增强。", { talents: ["visualExpression"] }),
        choice("B", "搭建车站、房子或修理台", { learning: 3 }, { talents: { technicalCraft: 4 } }, "结构和空间感增强。", { talents: ["technicalCraft"] }),
        choice("C", "和小伙伴分角色玩游戏", { social: 4, pressure: 1 }, { talents: { serviceCommunication: 4 } }, "协商与轮流经验增加。", { talents: ["serviceCommunication"] }),
        choice("D", "照护者帮你收纳和复盘玩具", { pressure: -2, learning: 1 }, { talents: { stableExecution: 4 } }, "秩序感和整理习惯增强。", { talents: ["stableExecution"] }),
      ]),
      eventTemplate("early_4_fine_motor", "4岁：小手精细动作训练", "剪纸、穿珠、涂色边界和拼图都变得更有挑战。你需要更多耐心和手眼协调。", [
        choice("A", "练习涂色和剪贴画", { art: 4, pressure: 1 }, { talents: { visualExpression: 4 } }, "手部控制支持视觉表达。", { talents: ["visualExpression"] }),
        choice("B", "玩拼图、螺丝和扣具玩具", { learning: 3, pressure: 1 }, { talents: { technicalCraft: 4 } }, "精细操作增强。", { talents: ["technicalCraft"] }),
        choice("C", "和同伴一起完成大拼图", { social: 3, learning: 1 }, { talents: { serviceCommunication: 3, technicalCraft: 1 } }, "合作完成任务的经验增加。", { talents: ["serviceCommunication"] }),
        choice("D", "每天短时间练习，不强迫完成", { health: 2, pressure: -2 }, { talents: { stableExecution: 3 } }, "耐心和节奏更稳定。", { talents: ["stableExecution"] }),
      ]),
    ],
    5: [
      eventTemplate("early_5_rule_game", "5岁：规则游戏初体验", "你开始理解输赢、轮流、计数和简单规则。一次游戏输赢会影响你的情绪反应。", [
        choice("A", "把游戏过程画下来", { art: 3, pressure: -1 }, { talents: { visualExpression: 3 }, selfEfficacy: { confidence: 1 } }, "情绪被外化表达。", { talents: ["visualExpression"] }),
        choice("B", "研究规则为什么这样设计", { learning: 3 }, { talents: { technicalCraft: 2, researchLearning: 3 } }, "规则理解增强。", { talents: ["technicalCraft", "researchLearning"] }),
        choice("C", "练习输了也说祝贺", { social: 4, pressure: 1 }, { talents: { serviceCommunication: 4 }, selfEfficacy: { resilience: 2 } }, "社会情绪能力提高。", { talents: ["serviceCommunication"] }),
        choice("D", "固定玩两局就休息", { health: 2, pressure: -2 }, { talents: { stableExecution: 3 }, selfEfficacy: { routineTasks: 2 } }, "自我调节更稳定。", { talents: ["stableExecution"] }),
      ]),
      eventTemplate("early_5_curiosity_walk", "5岁：一次观察散步", "你在路上注意到招牌、车辆、植物、店铺和人们的工作动作。照护者可以把观察变成不同活动。", [
        choice("A", "回家画一张观察地图", { art: 4, learning: 1 }, { talents: { visualExpression: 4, researchLearning: 1 } }, "视觉记录能力提高。", { talents: ["visualExpression"] }),
        choice("B", "拆解看到的工具和机器用途", { learning: 3 }, { talents: { technicalCraft: 4 } }, "工具意识增强。", { talents: ["technicalCraft"] }),
        choice("C", "和店主或邻居打招呼", { social: 4, pressure: 1 }, { talents: { serviceCommunication: 4 } }, "社会接触更自然。", { talents: ["serviceCommunication"] }),
        choice("D", "整理当天看到的三件事", { learning: 2, pressure: -1 }, { talents: { stableExecution: 3, researchLearning: 1 } }, "观察变成可复述经验。", { talents: ["stableExecution", "researchLearning"] }),
      ]),
    ],
    6: [
      eventTemplate("early_6_school_ready", "6岁：入学准备期", "你快要进入小学，照护者开始帮助你适应更固定的作息、材料整理和课堂等待。", [
        choice("A", "准备一本图画记录本", { art: 4, learning: 1 }, { talents: { visualExpression: 4 }, careerMaturity: { awareness: 1 } }, "表达材料成为入学过渡物。", { talents: ["visualExpression"] }),
        choice("B", "练习整理书包和文具", { learning: 2, pressure: -1 }, { talents: { stableExecution: 4 }, selfEfficacy: { routineTasks: 3 } }, "自理能力增强。", { talents: ["stableExecution"] }),
        choice("C", "和同伴模拟课堂规则", { social: 4, pressure: 1 }, { talents: { serviceCommunication: 4 }, supports: { peers: 2 } }, "集体规则适应提高。", { talents: ["serviceCommunication"] }),
        choice("D", "用安全工具做一个小手工作品", { art: 2, learning: 3, pressure: 1 }, { talents: { technicalCraft: 4, visualExpression: 1 } }, "手工与操作经验增加。", { talents: ["technicalCraft", "visualExpression"] }),
      ]),
      eventTemplate("early_6_first_responsibility", "6岁：第一次小责任", "家里给你一个很小的固定责任，例如整理餐具、照看植物或收拾画笔。", [
        choice("A", "负责收拾画笔和纸张", { art: 2, pressure: -1 }, { talents: { visualExpression: 2, stableExecution: 3 } }, "兴趣材料和秩序感连接。", { talents: ["visualExpression", "stableExecution"] }),
        choice("B", "负责检查玩具是否归位", { learning: 2 }, { talents: { technicalCraft: 2, stableExecution: 3 } }, "分类和检查意识增强。", { talents: ["technicalCraft", "stableExecution"] }),
        choice("C", "负责提醒家人浇花", { social: 3, pressure: 1 }, { talents: { serviceCommunication: 3, stableExecution: 2 } }, "提醒和协作经验增加。", { talents: ["serviceCommunication", "stableExecution"] }),
        choice("D", "只做一项，完成后贴星星", { health: 1, pressure: -2 }, { talents: { stableExecution: 4 }, selfEfficacy: { confidence: 2 } }, "小责任带来可见正反馈。", { talents: ["stableExecution"] }),
      ]),
    ],
  };
  return eventsByAge[age] ?? eventsByAge[6];
}

function primaryEvents(age) {
  return [
    eventTemplate(`primary_project_${age}`, `${age}岁：长期作业任务`, "老师布置持续两周的小项目，需要计划、材料和展示。", [
      choice("A", "做图文观察册", { learning: 4, art: 3, pressure: 2 }, { talents: { visualExpression: 3, researchLearning: 2 }, careerMaturity: { action: 2 } }, "项目证据增加。", { talents: ["visualExpression", "researchLearning"], riasec: ["artistic", "investigative"] }),
      choice("B", "做演示模型", { learning: 3, pressure: 2 }, { talents: { technicalCraft: 4 }, selfEfficacy: { handsOnTasks: 3 } }, "动手验证经验增加。", { talents: ["technicalCraft"], riasec: ["realistic"] }),
      choice("C", "采访家人邻居", { social: 4, learning: 2 }, { talents: { serviceCommunication: 3 }, careerMaturity: { information: 2 } }, "沟通与信息搜集提高。", { talents: ["serviceCommunication"], riasec: ["social"] }),
      choice("D", "只完成最低要求", { pressure: -3, learning: 1 }, { outcomeExpectations: { balance: 2 }, selfEfficacy: { routineTasks: 1 } }, "压力下降，作品证据较少。", { talents: ["stableExecution"], values: ["balance"] }),
    ]),
    eventTemplate(`primary_feedback_${age}`, `${age}岁：老师指出习惯问题`, "你被指出拖延、粗心或不愿提问。你要选择改进方式。", [
      choice("A", "每天固定练习 20 分钟", { learning: 5, pressure: 2 }, { talents: { stableExecution: 5 }, selfEfficacy: { routineTasks: 4 }, careerMaturity: { action: 2 } }, "自律系统开始形成。", { talents: ["stableExecution"], riasec: ["conventional"] }),
      choice("B", "每周找老师问一次问题", { learning: 4, social: 2 }, { supports: { teachers: 4 }, careerMaturity: { information: 3 } }, "求助能力提高。", { talents: ["researchLearning", "serviceCommunication"] }),
      choice("C", "让同学监督打卡", { social: 3, pressure: 1 }, { supports: { peers: 4 }, selfEfficacy: { confidence: 2 } }, "同伴支持增加。", { talents: ["serviceCommunication"] }),
      choice("D", "考试前再集中处理", { pressure: -3, learning: -1 }, { careerMaturity: { action: -2 } }, "短期轻松，长期风险上升。", { values: ["balance"] }),
    ]),
  ];
}

function teenEvents(age) {
  return [
    eventTemplate(`teen_identity_${age}`, `${age}岁：我适合什么`, "同学之间出现成绩、特长和外貌比较。你第一次认真想：以后靠什么立足。", [
      choice("A", "把设计审美当长期方向试试", { art: 5, pressure: 2 }, { talents: { visualExpression: 5 }, careerMaturity: { goals: 2 } }, "职业想象靠近创意表达。", { talents: ["visualExpression"], riasec: ["artistic"] }),
      choice("B", "研究技术岗位和证书", { learning: 4 }, { talents: { technicalCraft: 3, researchLearning: 3 }, careerMaturity: { information: 4 } }, "岗位信息意识增强。", { talents: ["technicalCraft", "researchLearning"], riasec: ["realistic", "investigative"] }),
      choice("C", "加入班级活动训练组织", { social: 5, pressure: 1 }, { talents: { serviceCommunication: 4, businessOperation: 2 } }, "组织经验增加。", { talents: ["serviceCommunication", "businessOperation"], riasec: ["social", "enterprising"] }),
      choice("D", "先按家长期望走", { pressure: -2, learning: 1 }, { outcomeExpectations: { stableIncome: 3 }, careerMaturity: { goals: -1 } }, "稳定感增强，自我探索不足。", { talents: ["stableExecution"], values: ["stableIncome"] }),
    ]),
    eventTemplate(`teen_parent_${age}`, `${age}岁：家长期望拉扯`, "家人希望你选择稳定方向，但你对创意、技术或服务路径有自己的想法。", [
      choice("A", "用作品和成绩证明方向", { art: 4, learning: 3, pressure: 4 }, { selfEfficacy: { confidence: 4 }, careerMaturity: { action: 4 } }, "用证据争取自主空间。", { talents: ["visualExpression", "stableExecution"] }),
      choice("B", "一起查专业就业信息", { learning: 3, social: 2 }, { supports: { family: 4 }, careerMaturity: { information: 5 } }, "沟通基于信息而非情绪。", { talents: ["researchLearning", "serviceCommunication"] }),
      choice("C", "接受家人建议优先稳定", { pressure: -1, wealth: 500 }, { outcomeExpectations: { stableIncome: 5 }, careerMaturity: { goals: 1 } }, "稳定目标增强。", { talents: ["stableExecution"], values: ["stableIncome"] }),
      choice("D", "表面答应，私下继续摸索", { pressure: 2, art: 2 }, { outcomeExpectations: { freedom: 3 }, selfEfficacy: { resilience: 2 } }, "保留探索，但沟通成本增加。", { values: ["freedom"] }),
    ]),
  ];
}

function studentEvents(age, path) {
  const base = [
    eventTemplate(`student_club_${age}`, `${age}岁：社团与专业课冲突`, "社团活动很吸引人，但专业课也进入关键训练期。", [
      choice("A", "把社团项目合并成课程作品", { art: 4, learning: 3, pressure: 2 }, { talents: { visualExpression: 3, stableExecution: 2 }, careerMaturity: { action: 3 } }, "活动转化为作品证据。", { talents: ["visualExpression", "stableExecution"] }),
      choice("B", "优先专业课", { learning: 5, pressure: 1 }, { talents: { stableExecution: 4 }, careerMaturity: { goals: 3 } }, "专业基础更稳。", { talents: ["stableExecution"] }),
      choice("C", "投入社团组织", { social: 5, pressure: 2 }, { talents: { serviceCommunication: 4, businessOperation: 3 } }, "组织经验增加。", { talents: ["serviceCommunication", "businessOperation"] }),
      choice("D", "两个都参加，靠熬夜完成", { art: 3, social: 3, health: -3, pressure: 6 }, { selfEfficacy: { resilience: 2 } }, "短期产出增加，健康压力上升。", { values: ["achievement"] }),
    ]),
    eventTemplate(`student_intern_${age}`, `${age}岁：第一次实习机会`, "一家本地机构提供短期实习，岗位不完美，但能接触真实流程。", [
      choice("A", "接受实习并记录岗位流程", { wealth: 2500, pressure: 3 }, { careerMaturity: { awareness: 4, information: 3 }, talents: { stableExecution: 2 } }, "真实职业认知增加。", { talents: ["stableExecution"], values: ["stableIncome"] }),
      choice("B", "拒绝实习，集中做作品", { art: 4, learning: 3 }, { talents: { visualExpression: 4 }, outcomeExpectations: { achievement: 3 } }, "作品质量提高。", { talents: ["visualExpression"] }),
      choice("C", "实习后请教岗位要求", { social: 3, learning: 3 }, { talents: { serviceCommunication: 3, researchLearning: 2 }, careerMaturity: { information: 4 } }, "岗位信息更准确。", { talents: ["serviceCommunication", "researchLearning"] }),
      choice("D", "只把实习当赚钱机会", { wealth: 3500, learning: -1 }, { outcomeExpectations: { stableIncome: 4 }, careerMaturity: { awareness: -1 } }, "收入增加，职业反思不足。", { values: ["stableIncome"] }),
    ]),
  ];
  if (path === "work") {
    base.push(eventTemplate(`work_adapt_${age}`, `${age}岁：刚入职的适应压力`, "主管更看重准时、沟通和返工速度。你要决定怎样适应。", [
      choice("A", "整理岗位流程清单", { learning: 3, pressure: 2 }, { talents: { stableExecution: 5 }, careerMaturity: { action: 4 } }, "职场适应速度提高。", { talents: ["stableExecution"] }),
      choice("B", "多问同事学规矩", { social: 4, learning: 2 }, { talents: { serviceCommunication: 4 }, careerMaturity: { information: 4 } }, "隐性规则掌握更快。", { talents: ["serviceCommunication"] }),
      choice("C", "下班继续练技能", { art: 4, pressure: 4, health: -1 }, { talents: { technicalCraft: 4, visualExpression: 2 } }, "能力成长加快，疲劳上升。", { talents: ["technicalCraft", "visualExpression"] }),
      choice("D", "只完成分内任务", { pressure: -2, wealth: 2000 }, { outcomeExpectations: { stableIncome: 3 }, careerMaturity: { action: -1 } }, "短期稳定，成长速度下降。", { values: ["stableIncome"] }),
    ]));
  }
  return base;
}

function youngCareerEvents(age) {
  return [
    eventTemplate(`young_portfolio_${age}`, `${age}岁：作品集升级`, "过去的作品能证明努力，但不足以证明岗位能力。", [
      choice("A", "围绕真实需求重做作品集", { art: 4, pressure: 3 }, { talents: { visualExpression: 4, stableExecution: 2 }, careerMaturity: { action: 4 } }, "作品更接近岗位标准。", { talents: ["visualExpression", "stableExecution"] }),
      choice("B", "找兼职项目补经历", { wealth: 4000, pressure: 4, social: 2 }, { talents: { serviceCommunication: 2, businessOperation: 2 }, careerMaturity: { action: 3 } }, "真实项目经验增加。", { talents: ["serviceCommunication", "businessOperation"] }),
      choice("C", "考证或补学历", { wealth: -2500, learning: 5, pressure: 3 }, { talents: { researchLearning: 4 }, careerMaturity: { goals: 3 } }, "证书信用增强。", { talents: ["researchLearning"] }),
      choice("D", "先投简历，边被拒边调整", { pressure: 5, social: 2 }, { selfEfficacy: { resilience: 4 }, careerMaturity: { information: 3 } }, "市场反馈增加。", { talents: ["stableExecution"] }),
    ]),
    eventTemplate(`young_love_${age}`, `${age}岁：亲密关系与职业节奏`, "你遇到互有好感的人，但作息、收入和城市选择都不稳定。", [
      choice("A", "坦诚讨论未来计划", { social: 4, pressure: 1 }, { talents: { serviceCommunication: 4 }, outcomeExpectations: { balance: 3 } }, "关系质量和规划意识提高。", { talents: ["serviceCommunication"], values: ["balance"] }),
      choice("B", "优先事业，关系放慢", { learning: 3, pressure: 2 }, { outcomeExpectations: { achievement: 4 }, talents: { stableExecution: 2 } }, "职业投入增加。", { talents: ["stableExecution"], values: ["achievement"] }),
      choice("C", "共同做副业项目", { wealth: 3000, social: 3, pressure: 4 }, { talents: { businessOperation: 4, serviceCommunication: 3 } }, "收益和风险同步增加。", { talents: ["businessOperation", "serviceCommunication"] }),
      choice("D", "回避讨论，轻松相处", { pressure: -2, social: 2 }, { careerMaturity: { goals: -1 }, outcomeExpectations: { freedom: 2 } }, "短期轻松，长期不确定性增加。", { values: ["freedom"] }),
    ]),
  ];
}

function careerUpgradeChoices() {
  return [
    choice("A", "系统学习新工具并做案例", { learning: 5, pressure: 3 }, { talents: { researchLearning: 4, technicalCraft: 3 }, careerMaturity: { action: 4 } }, "职业适应力提高。", { talents: ["researchLearning", "technicalCraft"] }),
    choice("B", "争取带项目或带新人", { social: 5, pressure: 5, wealth: 5000 }, { talents: { serviceCommunication: 4, businessOperation: 3 } }, "影响力提高。", { talents: ["serviceCommunication", "businessOperation"] }),
    choice("C", "发展副业测试市场", { wealth: 3000, pressure: 6, art: 3 }, { talents: { businessOperation: 5, visualExpression: 2 }, outcomeExpectations: { freedom: 4 } }, "商业探索增强。", { talents: ["businessOperation", "visualExpression"], values: ["freedom"] }),
    choice("D", "维持稳定，降低竞争", { health: 4, pressure: -5 }, { outcomeExpectations: { stableIncome: 4, balance: 5 } }, "可持续性增强。", { talents: ["stableExecution"], values: ["balance", "stableIncome"] }),
  ];
}

function careerEvents(age) {
  return [
    eventTemplate(`career_upgrade_${age}`, `${age}岁：行业工具更新`, "新的设计工具、自动化平台或运营方法进入行业。", careerUpgradeChoices()),
    eventTemplate(`career_side_${age}`, `${age}岁：副业机会出现`, "朋友邀请你做一个小项目。它可能带来收入，也可能消耗休息和家庭时间。", [
      choice("A", "接下项目并明确交付", { wealth: 6000, pressure: 4 }, { talents: { stableExecution: 4, serviceCommunication: 3 }, careerMaturity: { action: 3 } }, "项目管理经验提高。", { talents: ["stableExecution", "serviceCommunication"] }),
      choice("B", "只负责最擅长部分", { wealth: 3500, pressure: 2 }, { talents: { technicalCraft: 3, visualExpression: 2 }, outcomeExpectations: { balance: 2 } }, "收益和风险可控。", { talents: ["technicalCraft", "visualExpression"] }),
      choice("C", "做成长期业务测试", { wealth: 3000, pressure: 5 }, { talents: { businessOperation: 5 }, outcomeExpectations: { freedom: 4 } }, "商业探索增强。", { talents: ["businessOperation"] }),
      choice("D", "拒绝项目，保护健康", { health: 4, pressure: -4 }, { outcomeExpectations: { balance: 5 } }, "生活稳定度上升。", { values: ["balance"] }),
    ]),
  ];
}

function midCareerChoices() {
  return [
    choice("A", "转向教学、培训或带徒", { social: 5, pressure: -1 }, { talents: { serviceCommunication: 5 }, outcomeExpectations: { achievement: 3 } }, "经验传承能力增强。", { talents: ["serviceCommunication"], riasec: ["social"] }),
    choice("B", "继续冲刺高收入项目", { wealth: 12000, pressure: 8, health: -4 }, { outcomeExpectations: { stableIncome: 5, recognition: 4 }, selfEfficacy: { resilience: 3 } }, "财富增加，健康成本上升。", { talents: ["businessOperation"], values: ["stableIncome", "recognition"] }),
    choice("C", "调整作息，降低健康风险", { health: 8, pressure: -5, wealth: -2000 }, { outcomeExpectations: { balance: 6 }, talents: { stableExecution: 3 } }, "长期可持续性提高。", { talents: ["stableExecution"], values: ["balance"] }),
    choice("D", "跨界到社区公共文化项目", { social: 4, wealth: -1000, art: 2 }, { talents: { serviceCommunication: 4, visualExpression: 2 } }, "社会连接增强。", { talents: ["serviceCommunication", "visualExpression"] }),
  ];
}

function midCareerEvents(age) {
  return [
    eventTemplate(`middle_health_${age}`, `${age}岁：体检提醒`, "体检显示一些指标不理想。压力、作息和收入目标需要重新排序。", midCareerChoices()),
    eventTemplate(`middle_mentor_${age}`, `${age}岁：年轻人来请教你`, "一名年轻同事或学生想向你学习经验。你需要决定是否整理隐性经验。", [
      choice("A", "系统带教完成项目", { social: 5, pressure: 2 }, { talents: { serviceCommunication: 5 }, outcomeExpectations: { achievement: 3 } }, "经验传承增强。", { talents: ["serviceCommunication"] }),
      choice("B", "整理教程或案例", { learning: 2, art: 2 }, { talents: { researchLearning: 3, stableExecution: 3 }, careerMaturity: { awareness: 4 } }, "知识结构化提高。", { talents: ["researchLearning", "stableExecution"] }),
      choice("C", "只给关键建议", { social: 2, pressure: -1 }, { outcomeExpectations: { balance: 3 } }, "关系保持，投入有限。", { values: ["balance"] }),
      choice("D", "拒绝带教，专注个人事务", { health: 2, social: -2 }, { outcomeExpectations: { freedom: 3 } }, "个人时间增加。", { values: ["freedom"] }),
    ]),
  ];
}

function retirementChoices() {
  return [
    choice("A", "半退休，接少量项目", { wealth: 6000, pressure: 2, art: 2 }, { talents: { technicalCraft: 2, visualExpression: 2 }, outcomeExpectations: { freedom: 3 } }, "保持手感。", { talents: ["technicalCraft", "visualExpression"] }),
    choice("B", "正式退休，投入家庭和兴趣", { health: 6, pressure: -7, wealth: -3000 }, { outcomeExpectations: { balance: 7 } }, "生活平衡提高。", { values: ["balance"] }),
    choice("C", "成为社区课堂老师", { social: 5, pressure: 1 }, { talents: { serviceCommunication: 5 }, outcomeExpectations: { achievement: 3 } }, "经验转化为传承。", { talents: ["serviceCommunication"] }),
    choice("D", "整理作品和人生回顾", { art: 4, learning: 2 }, { careerMaturity: { awareness: 5 }, outcomeExpectations: { achievement: 4 } }, "职业叙事更完整。", { talents: ["visualExpression", "researchLearning"] }),
  ];
}

function retireEvents(age) {
  return [eventTemplate(`retire_meaning_${age}`, `${age}岁：退休后的意义安排`, "工作不再是唯一中心。你需要安排健康、兴趣、家庭和社会连接。", retirementChoices())];
}

function adaptiveEventForAge(state, age) {
  const talent = topKey(state.character.careerProfile.talents);
  const label = talentLabels[talent];
  return eventTemplate(`adaptive_${age}_${talent}`, `${age}岁：${label}天赋的新场景`, `这一年没有固定剧本。你的${label}天赋在新的生活情境中被触发，需要决定是投入、验证、求助还是保守处理。`, [
    choice("A", "投入一个小项目验证", { learning: 3, pressure: 2 }, { talents: { [talent]: 4 }, careerMaturity: { action: 3 } }, "天赋被项目化。", { talents: [talent] }),
    choice("B", "向老师或前辈请教", { social: 3, learning: 2 }, { supports: { teachers: 3 }, careerMaturity: { information: 3 } }, "外部支持增加。", { talents: ["serviceCommunication", "researchLearning"] }),
    choice("C", "记录反馈再决定", { learning: 2, pressure: -1 }, { careerMaturity: { awareness: 3, information: 2 } }, "自我观察增强。", { talents: ["researchLearning"] }),
    choice("D", "暂时保守，先稳住节奏", { health: 2, pressure: -3 }, { outcomeExpectations: { balance: 3 } }, "压力降低，探索延后。", { values: ["balance"] }),
  ]);
}

function calculateCareerFit(character, option, contextAge = 0) {
  const profile = character.careerProfile;
  const meta = option.meta ?? {};
  const talentScore = meta.talents?.length ? average(meta.talents.map((key) => profile.talents[key] ?? 45)) : 50;
  const interestScore = meta.riasec?.length ? average(meta.riasec.map((key) => profile.riasec[key] ?? 45)) : talentScore;
  const valueScore = meta.values?.length ? average(meta.values.map((key) => profile.outcomeExpectations[key] ?? 45)) : 50;
  const supportScore = average(Object.values(profile.supports));
  const barrierPenalty = Object.keys(profile.barriers ?? {}).length * 4 + Math.max(0, character.stats.pressure - 60) * 0.25;
  const resourceScore = Math.round(clamp((supportScore + Math.min(100, character.stats.wealth / 250) + character.stats.health) / 3 - barrierPenalty));
  const score = Math.round(interestScore * 0.35 + talentScore * 0.35 + valueScore * 0.15 + resourceScore * 0.15);
  const strategicAge = [17, 18, 22].includes(contextAge);
  let tag = score >= 72 ? "高契合" : score >= 54 ? "可挑战" : strategicAge ? "高风险" : "需支持";
  if (contextAge <= 6) tag = score >= 60 ? "强线索" : "需陪伴";
  if (contextAge > 6 && contextAge < 13) tag = score >= 60 ? "可探索" : "需支持";
  return { score, tag, talentScore, interestScore, valueScore, resourceScore, age: contextAge };
}

function generateTalentBasedChoices(state, choices) {
  const contextAge = state.age + 1;
  return choices.map((item) => ({
    ...item,
    fit: calculateCareerFit(state.character, item, contextAge),
  }));
}

function applyChoice(state, selected) {
  const event = state.currentEvent;
  const nextAge = event.age;
  let character = deepClone(state.character);
  character.stats = addStats(character.stats, selected.statDelta);
  character.careerProfile = addNested(character.careerProfile, selected.careerDelta);
  character.careerProfile.careerNarrative.evidence = [
    ...(character.careerProfile.careerNarrative.evidence ?? []),
    `${nextAge}岁：${selected.label}`,
  ].slice(-8);

  if (nextAge === 17) {
    character.major = selected.label;
    character.school = randomFrom(schoolsByPath.vocational);
    character.path = "vocational";
  }
  if (nextAge === 18) {
    character.path = selected.meta?.path ?? "college";
    character.school = character.path === "work" ? randomFrom(schoolsByPath.work) : randomFrom(schoolsByPath[character.path === "hybrid" ? "vocational" : character.path] ?? schoolsByPath.college);
    character.club = character.path === "work" ? "职场项目小组" : randomFrom(clubs);
  }
  if (nextAge === 22) {
    character.path = selected.meta?.outcome ?? "job";
    character.job =
      selected.meta?.outcome === "graduate" ? "继续升学/证书备考" :
      selected.meta?.outcome === "operation" ? "电商/新媒体运营" :
      selected.meta?.outcome === "rest" ? "阶段性休整" :
      randomFrom(["视觉设计助理", "新媒体设计师", "实训助教", "短视频剪辑师", "门店陈列设计"]);
  }
  if (nextAge >= 24 && character.job === "未就业") {
    character.job = randomFrom(["视觉设计助理", "内容运营", "实训教师助理", "门店陈列设计"]);
  }

  character.title = titleForCharacter(character, nextAge);
  const completedEvent = {
    ...event,
    selectedChoice: `${selected.id}. ${selected.label}`,
    selectedFit: selected.fit,
    reflection: selected.note,
  };
  const nextTimeline = [...state.timeline, completedEvent];
  const died = event.id?.startsWith("death_");
  const nextState = {
    ...state,
    version: SAVE_VERSION,
    character,
    age: nextAge,
    phase: died ? "已故" : phaseForAge(nextAge, character),
    timeline: nextTimeline,
    isDead: died,
  };
  nextState.achievements = unlockAchievements(nextState);
  nextState.reflections = KEY_AGES.has(nextAge)
    ? [generateTheoryReflection(nextState, nextAge), ...(state.reflections ?? [])]
    : state.reflections ?? [];
  nextState.lifeSummary = died ? generateLifeSummary(nextState) : state.lifeSummary;
  nextState.currentEvent = died ? null : generateEvent(nextState);
  return nextState;
}

function unlockAchievements(state) {
  const unlocked = new Map((state.achievements ?? []).map((item) => [item.id, item]));
  const add = (id, title, description) => {
    if (!unlocked.has(id)) unlocked.set(id, { id, title, description, age: state.age });
  };
  const text = state.timeline.map((item) => `${item.title}${item.selectedChoice}${item.reflection}`).join("");
  if (/作品|画册|作品集/.test(text)) add("first_work", "第一件作品", "把兴趣变成可展示成果。");
  if (/实习|岗位/.test(text)) add("internship", "真实岗位接触", "获得职场流程经验。");
  if (state.age >= 17) add("major_choice", "专业方向已定", "完成中职专业方向选择。");
  if (state.age >= 22) add("career_gate", "青年分岔", "完成就业/升学/转向决策。");
  if (state.character.stats.pressure < 25 && state.age >= 13) add("pressure_manager", "压力管理者", "能在选择中控制压力水平。");
  if (Object.values(state.character.careerProfile.careerMaturity).every((value) => value >= 45)) add("career_ready", "生涯成熟", "职业认知、信息、目标和行动均衡提升。");
  if (state.age >= 40) add("career_rebuild", "中年再建构", "开始重新解释职业价值。");
  return [...unlocked.values()];
}

function generateTheoryReflection(state, age) {
  const theory = theoryForAge(age);
  const profile = state.character.careerProfile;
  const riasecCode = Object.entries(profile.riasec)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key]) => riasecLabels[key].split(" ")[0])
    .join("-");
  const mainTalents = state.character.talentProfile.main.map((key) => talentLabels[key]).join("、");
  const lowestSupport = Object.entries(profile.supports).sort((a, b) => a[1] - b[1])[0]?.[0];
  const supportLabels = { family: "家庭支持", teachers: "教师支持", peers: "同伴支持", resources: "资源条件" };
  return {
    age,
    title: `${age}岁生涯知识卡`,
    theory: theory.name,
    concept: theory.concept,
    identity: `当前 RIASEC 代码：${riasecCode}；主天赋：${mainTalents}。`,
    interpretation: theory.interpretation,
    risk: `SCCT 提醒：当前最弱支持项是${supportLabels[lowestSupport] ?? "支持条件"}，需要主动补资源。`,
    advice: "下一阶段至少保留一个可验证证据：作品、证书、实习、访谈记录或项目复盘。",
  };
}

function theoryForAge(age) {
  if (age <= 13) {
    return {
      name: "Super 生涯发展理论",
      concept: "成长阶段强调兴趣、能力和自我概念的形成。",
      interpretation: "本阶段不急于定职业，而是积累“我喜欢什么、我能做好什么”的证据。",
    };
  }
  if (age === 17) {
    return {
      name: "RIASEC 兴趣匹配",
      concept: "职业兴趣可用现实型、研究型、艺术型、社会型、企业型、常规型描述。",
      interpretation: "专业选择不是看热闹，而是看兴趣、能力和学习环境是否匹配。",
    };
  }
  if (age === 18 || age === 22) {
    return {
      name: "SCCT 社会认知职业理论",
      concept: "自我效能、结果期待、支持和阻碍会共同影响选择。",
      interpretation: "高契合不等于必胜，低契合也不是失败；关键是能否补足支持和行动证据。",
    };
  }
  return {
    name: "职业建构理论",
    concept: "职业发展是持续讲述和重写自我故事的过程。",
    interpretation: "你做过什么、如何解释经历、愿意承担什么角色，会共同形成职业身份。",
  };
}

function generateLifeSummary(state) {
  const periods = [
    ["幼年", [1, 12]],
    ["青少年", [13, 17]],
    ["青年", [18, 29]],
    ["中年", [30, 49]],
    ["老年", [50, 120]],
  ].map(([label, [start, end]]) => {
    const events = state.timeline.filter((item) => item.age >= start && item.age <= end);
    return {
      label,
      interest: events.find((item) => /作品|技术|组织|实习|岗位|健康/.test(`${item.title}${item.selectedChoice}`))?.selectedChoice ?? "没有形成明确记录",
      impact: events.slice(-2).map((item) => item.selectedChoice).filter(Boolean).join("；") || "影响较弱",
      relation: relationByPeriod(label, state.character),
    };
  });
  return {
    title: `${state.character.name}的人生总结`,
    identity: careerIdentityText(state.character),
    periods,
    finalEvaluation: finalEvaluation(state),
  };
}

function relationByPeriod(label, character) {
  if (label === "幼年") return "以家庭照护和早期同伴为主。";
  if (label === "青少年") return "老师、同伴和家庭期待共同影响自我概念。";
  if (label === "青年") return `围绕${character.school}、${character.club}和${character.job}形成支持网络。`;
  if (label === "中年") return "工作合作、家庭责任和行业关系共同塑造稳定性。";
  return "家庭、社区和经验传承成为主要关系。";
}

function finalEvaluation(state) {
  const profile = state.character.careerProfile;
  const maturity = average(Object.values(profile.careerMaturity));
  const support = average(Object.values(profile.supports));
  const fit = average([maturity, support, state.character.stats.health, clamp(100 - state.character.stats.pressure)]);
  return `职业结局评价：匹配度 ${fit}/100，主天赋 ${state.character.talentProfile.main.map((key) => talentLabels[key]).join("、")}，财富 ${state.character.stats.wealth}，健康 ${state.character.stats.health}/100。评价只反映选择、资源、能力和自我认同的综合结果。`;
}

function careerIdentityText(character) {
  const profile = character.careerProfile;
  const riasecCode = Object.entries(profile.riasec)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key]) => riasecLabels[key].split(" ")[0])
    .join("-");
  const title = character.title === "尚未形成称号" ? "称号尚未形成" : character.title;
  return `职业身份画像：${title}，RIASEC 倾向 ${riasecCode}，主天赋为${character.talentProfile.main.map((key) => talentLabels[key]).join("、")}，潜在天赋为${talentLabels[character.talentProfile.latent]}。`;
}

function normalizeCharacter(character) {
  if (!character?.careerProfile?.riasec || !character?.careerProfile?.talents) {
    const fresh = createCharacter();
    return { ...fresh, ...character, careerProfile: fresh.careerProfile, talentProfile: fresh.talentProfile, title: fresh.title };
  }
  character.talentProfile = character.talentProfile ?? {
    main: Object.entries(character.careerProfile.talents).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([key]) => key),
    latent: Object.entries(character.careerProfile.talents).sort((a, b) => b[1] - a[1])[2]?.[0] ?? "researchLearning",
    barrier: randomFrom(barrierPool),
  };
  character.title = titleForCharacter(character, 1);
  return character;
}

function saveGame(state) {
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, version: SAVE_VERSION }));
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    parsed.version = SAVE_VERSION;
    parsed.character = normalizeCharacter(parsed.character);
    parsed.achievements = parsed.achievements ?? [];
    parsed.reflections = parsed.reflections ?? [];
    parsed.timeline = parsed.timeline ?? [];
    parsed.currentEvent = parsed.isDead ? null : generateEvent(parsed);
    return parsed;
  } catch {
    return null;
  }
}

function formatSigned(value) {
  return value > 0 ? `+${value}` : `${value}`;
}

function summarizeStatDelta(delta = {}) {
  return Object.entries(delta).filter(([, value]) => value !== 0).map(([key, value]) => `${statLabels[key] ?? key}${formatSigned(value)}`);
}

function summarizeCareerDelta(delta = {}) {
  const labels = {
    talents: talentLabels,
    riasec: riasecLabels,
    careerMaturity: { awareness: "职业认知", information: "信息搜集", goals: "目标设定", action: "行动执行" },
    selfEfficacy: { confidence: "自信", creativeTasks: "创意自效", handsOnTasks: "实操自效", socialTasks: "社交自效", opportunityTasks: "机会自效", learningTasks: "学习自效", routineTasks: "执行自效", resilience: "抗压自效" },
    outcomeExpectations: { stableIncome: "稳定收入", freedom: "自由发展", recognition: "社会认可", achievement: "专业成就", balance: "生活平衡" },
    supports: { family: "家庭支持", teachers: "教师支持", peers: "同伴支持", resources: "资源条件" },
  };
  return Object.entries(delta).flatMap(([group, values]) =>
    Object.entries(values).filter(([, value]) => value !== 0).map(([key, value]) => `${labels[group]?.[key] ?? key}${formatSigned(value)}`)
  );
}

function StatBar({ label, value, tone = "cyan" }) {
  const displayWidth = label === "财富" ? clamp(value / 250) : clamp(value);
  return (
    <div className="metric">
      <div className="metric-head"><span>{label}</span><strong>{value}</strong></div>
      <div className="meter"><span className={`fill ${tone}`} style={{ width: `${displayWidth}%` }} /></div>
    </div>
  );
}

function TalentBadge({ talent, muted = false }) {
  return (
    <span className={`talent-badge ${muted ? "muted" : ""}`}>
      <b>{talentMeta[talent]?.icon ?? "TLT"}</b>
      {talentLabels[talent]}
    </span>
  );
}

function FitBadge({ fit }) {
  if (!fit) return null;
  const tone = ["高契合", "强线索", "可探索"].includes(fit.tag) ? "good" : ["可挑战", "需陪伴"].includes(fit.tag) ? "mid" : "risk";
  return <span className={`fit-badge ${tone}`}>{fit.tag} {fit.score}</span>;
}

function ChoiceEffects({ item }) {
  const statEffects = summarizeStatDelta(item.statDelta);
  const careerEffects = summarizeCareerDelta(item.careerDelta);
  const early = item.fit?.age <= 6;
  const child = item.fit?.age <= 12;
  return (
    <small className="choice-effects">
      {statEffects.length > 0 && <em>奖励/代价：{statEffects.slice(0, 4).join("，")}</em>}
      {careerEffects.length > 0 && <em>{child ? "成长变化" : "生涯变化"}：{careerEffects.slice(0, 4).join("，")}</em>}
      <em>{early ? "成长线索" : child ? "探索线索" : "契合拆解"}：兴趣 {item.fit?.interestScore ?? 0} / 天赋 {item.fit?.talentScore ?? 0} / 支持 {item.fit?.resourceScore ?? 0}</em>
    </small>
  );
}

function ReflectionCard({ reflection }) {
  if (!reflection) return null;
  return (
    <article className="theory-card">
      <div className="section-title"><BookOpen size={18} /><h3>{reflection.title}</h3></div>
      <span className="theory-pill">{reflection.theory}</span>
      <p>{reflection.concept}</p>
      <ul>
        <li>{reflection.identity}</li>
        <li>{reflection.interpretation}</li>
        <li>{reflection.risk}</li>
        <li>{reflection.advice}</li>
      </ul>
    </article>
  );
}

function LifeMap({ age }) {
  const nodes = [
    [7, "兴趣"],
    [13, "自我"],
    [17, "专业"],
    [18, "转职"],
    [22, "分岔"],
    [30, "适应"],
    [40, "重构"],
    [50, "传承"],
  ];
  return (
    <div className="quest-map">
      <div className="quest-line" />
      <div className="quest-progress" style={{ width: `${Math.min(100, (age / 55) * 100)}%` }} />
      {nodes.map(([point, label]) => (
        <div key={point} className={`quest-node ${age >= point ? "done" : ""}`} style={{ left: `${Math.min(88, Math.max(4, (point / 55) * 100))}%` }}>
          <b>{point}</b><span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function CareerPanel({ character, showAll }) {
  const profile = character.careerProfile;
  const groups = [
    ["RIASEC", profile.riasec, riasecLabels],
    ["天赋值", profile.talents, talentLabels],
    ["自我效能", profile.selfEfficacy, {
      confidence: "自信", creativeTasks: "创意", handsOnTasks: "实操", socialTasks: "社交", opportunityTasks: "机会", learningTasks: "学习", routineTasks: "执行", resilience: "抗压",
    }],
    ["支持系统", profile.supports, { family: "家庭", teachers: "教师", peers: "同伴", resources: "资源" }],
  ];
  return (
    <aside className="panel career-panel">
      <div className="section-title"><BriefcaseBusiness size={20} /><h2>天赋面板</h2></div>
      <p className="identity">{careerIdentityText(character)}</p>
      <div className="talent-row">
        {character.talentProfile.main.map((key) => <TalentBadge key={key} talent={key} />)}
        <TalentBadge talent={character.talentProfile.latent} muted />
      </div>
      <div className="barrier-card">
        <ShieldAlert size={18} />
        <div><strong>{character.talentProfile.barrier.label}</strong><p>{character.talentProfile.barrier.description}</p></div>
      </div>
      {groups.slice(0, showAll ? groups.length : 2).map(([title, values, labels]) => (
        <section key={title} className="career-group">
          <h3>{title}</h3>
          {Object.entries(values).map(([key, value]) => <StatBar key={key} label={labels[key] ?? key} value={value} tone="violet" />)}
        </section>
      ))}
    </aside>
  );
}

function AchievementShelf({ achievements }) {
  return (
    <section className="achievement-shelf">
      <div className="section-title"><Trophy size={20} /><h2>成就</h2></div>
      {achievements.length === 0 ? <p>尚未解锁成就。完成作品、实习、专业选择或压力管理后会点亮。</p> : (
        <div className="achievement-grid">
          {achievements.map((item) => (
            <article key={item.id}><Award size={18} /><strong>{item.title}</strong><span>{item.age}岁</span><p>{item.description}</p></article>
          ))}
        </div>
      )}
    </section>
  );
}

function Summary({ summary }) {
  if (!summary) return null;
  return (
    <section className="summary">
      <h2>{summary.title}</h2>
      <p>{summary.identity}</p>
      <div className="period-grid">
        {summary.periods.map((period) => (
          <article key={period.label}>
            <h3>{period.label}</h3>
            <p><strong>兴趣：</strong>{period.interest}</p>
            <p><strong>选择影响：</strong>{period.impact}</p>
            <p><strong>人际关系：</strong>{period.relation}</p>
          </article>
        ))}
      </div>
      <p className="final-eval">{summary.finalEvaluation}</p>
    </section>
  );
}

function App() {
  const [game, setGame] = useState(() => loadGame() ?? createInitialGame());
  const [showProfile, setShowProfile] = useState(false);
  const character = game.character;
  const event = game.currentEvent;
  const latestReflection = game.reflections?.[0];
  const level = Math.max(1, Math.floor(game.age / 3) + 1);

  useEffect(() => saveGame(game), [game]);

  const startNew = () => setGame(createInitialGame());
  const clearSave = () => {
    localStorage.removeItem(SAVE_KEY);
    setGame(createInitialGame());
  };
  const handleChoice = (selected) => setGame((prev) => applyChoice(prev, selected));

  const statTone = (key) => (key === "pressure" ? "red" : key === "wealth" ? "green" : "cyan");

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">职业生涯规划 RPG</p>
          <h1>天赋驱动人生选择系统</h1>
        </div>
        <div className="actions">
          <button onClick={startNew}><RefreshCcw size={18} />新人生</button>
          <button onClick={() => setShowProfile((value) => !value)}><Target size={18} />职业画像</button>
          <button onClick={clearSave} className="danger"><Trash2 size={18} />清除存档</button>
        </div>
      </header>

      <section className="layout">
        <aside className="panel profile-panel">
          <div className="hero-card">
            <div className="portrait">
              <span>{character.name.slice(0, 1)}</span>
              <i>Lv.{level}</i>
            </div>
            <div>
              <p className="rank">{displayIdentityLabel(character, game.age)}</p>
              <h2>{character.name}</h2>
              <p>{character.gender}，{character.birthDate}</p>
              <p>{character.birthRegion}</p>
              <div className="talent-row compact">{character.talentProfile.main.map((key) => <TalentBadge key={key} talent={key} />)}</div>
            </div>
          </div>
          <dl className="fact-list">
            <div><dt>年龄</dt><dd>{game.age} 岁</dd></div>
            <div><dt>阶段</dt><dd>{game.phase}</dd></div>
            <div><dt>学校/单位</dt><dd>{character.school}</dd></div>
            <div><dt>专业/路径</dt><dd>{character.major}</dd></div>
            <div><dt>社团/组织</dt><dd>{character.club}</dd></div>
            <div><dt>职业</dt><dd>{character.job}</dd></div>
          </dl>
          <div className="stats">
            {Object.entries(character.stats).map(([key, value]) => <StatBar key={key} label={statLabels[key]} value={value} tone={statTone(key)} />)}
          </div>
        </aside>

        <section className="panel event-panel">
          <LifeMap age={game.age} />
          {!game.isDead && event ? (
            <article className="quest-card">
              <div className="event-head">
                <span className="age-badge"><Swords size={16} />{event.age}岁</span>
                <div><p className="quest-type">剧情任务</p><h2>{event.title}</h2></div>
              </div>
              <p className="event-copy">{event.description}</p>
              <div className="choice-grid">
                {event.choices.map((item) => (
                  <button key={item.id} onClick={() => handleChoice(item)} className="choice-button">
                    <span>{item.id}</span>
                    <strong>{item.label}</strong>
                    <FitBadge fit={item.fit} />
                    <ChoiceEffects item={item} />
                  </button>
                ))}
              </div>
            </article>
          ) : <Summary summary={game.lifeSummary} />}
          <ReflectionCard reflection={latestReflection} />
        </section>

        <CareerPanel character={character} showAll={showProfile} />
      </section>

      <section className="bottom-grid">
        <section className="panel timeline-panel">
          <div className="section-title"><History size={20} /><h2>人生关卡日志</h2></div>
          <div className="timeline-list">
            {[...game.timeline].reverse().slice(0, 12).map((item) => (
              <article key={`${item.age}-${item.id}`}>
                <span>{item.age}岁</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.selectedChoice}</p>
                  {item.selectedFit && <small>{item.selectedFit.tag}：{item.selectedFit.score}</small>}
                  {item.reflection && <small>{item.reflection}</small>}
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="panel">
          <AchievementShelf achievements={game.achievements ?? []} />
        </section>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);

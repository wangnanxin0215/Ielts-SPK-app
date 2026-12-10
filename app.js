/* fluently · 雅思听说工作台
   纯原生 JS，无框架、无构建。所有状态存 localStorage，刷新不丢。
   云同步为可选增强：仅当页面运行在云服务保留域名下才启用。 */
(function () {
  "use strict";

  var D = window.FLUENT_DATA;
  var C = window.FLUENT_CONFIG;
  var $ = function (id) { return document.getElementById(id); };

  /* ============================ 工具 ============================ */
  function pad2(n) { return String(n).padStart(2, "0"); }
  function dayKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function parseDay(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function daysBetween(a, b) { return Math.round((parseDay(b) - parseDay(a)) / 86400000); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var toastTimer = null;
  function toast(text) {
    var el = $("toast");
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  /* ============================ 自定义词库 ============================
     用户在「词库管理」里添加的词存在 localStorage，与 data.js 的内置词
     按场景合并。自定义词还可以带出新场景，场景 tab 会一起出现。 */
  var BANK_KEY = "fluently.custom.v1";

  function normalizeCustom(c, i) {
    c = c || {};
    return {
      id: String(c.id || ("c" + Date.now() + "_" + i)),
      scene: String(c.scene == null ? "" : c.scene).trim(),
      word: String(c.word == null ? "" : c.word).trim(),
      phonetic: String(c.phonetic == null ? "" : c.phonetic).trim() || "/ /",
      type: String(c.type == null ? "" : c.type).trim() || "NOUN",
      meaning: String(c.meaning == null ? "" : c.meaning).trim() || "（未填写释义）",
      example: String(c.example == null ? "" : c.example).trim(),
      translation: String(c.translation == null ? "" : c.translation).trim()
    };
  }

  function loadBank() {
    try {
      var arr = JSON.parse(localStorage.getItem(BANK_KEY) || "[]");
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (c) {
        return c && typeof c === "object" &&
          String(c.word || "").trim() && String(c.example || "").trim();
      }).map(normalizeCustom);
    } catch (e) { return []; }
  }

  var BANK = loadBank();

  function saveBank() {
    try { localStorage.setItem(BANK_KEY, JSON.stringify(BANK)); }
    catch (e) { toast("本地存储不可用，词库未能保存"); }
  }

  function allScenes() {
    var keys = D.sceneKeys.slice();
    BANK.forEach(function (c) {
      if (c.scene && keys.indexOf(c.scene) === -1) keys.push(c.scene);
    });
    return keys;
  }

  /* ============================ 状态 ============================ */
  var KEY = "fluently.state.v1";
  var DEFAULT_SCENE = "S3 学术话题";
  var defaults = function () {
    return {
      scene: DEFAULT_SCENE,
      index: 0,
      showTranslation: true,
      rate: 0.9,
      name: "Lynn",
      dailyGoal: 5,
      today: { date: dayKey(new Date()), done: 0 },
      lastActive: dayKey(new Date()),
      streak: 1,
      week: {},                 // 'YYYY-MM-DD' -> 学习分钟数
      known: {},                // word -> { count, firstAt, lastAt }
      conv: { messages: [], turnCount: 0 },
      sentenceIndex: 0,
      records: [],              // 最近练习记录（本地副本）
      weekExpanded: false
    };
  };

  function loadState() {
    var base = defaults();
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return base;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") return base;
      Object.keys(base).forEach(function (k) {
        if (saved[k] !== undefined && saved[k] !== null) base[k] = saved[k];
      });
      // 防止脏数据导致崩溃
      if (allScenes().indexOf(base.scene) === -1) base.scene = DEFAULT_SCENE;
      if (!Array.isArray(base.conv.messages)) base.conv.messages = [];
      if (!Array.isArray(base.records)) base.records = [];
      if (!base.week || typeof base.week !== "object") base.week = {};
      if (!base.known || typeof base.known !== "object") base.known = {};
      if (!base.today || typeof base.today !== "object") base.today = { date: dayKey(new Date()), done: 0 };
    } catch (e) {
      // localStorage 被禁用或数据损坏时，用默认状态继续运行
    }
    return base;
  }

  var S = loadState();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 隐私模式下静默失败 */ }
  }

  function rollDate() {
    var t = dayKey(new Date());
    if (S.today.date !== t) {
      S.today = { date: t, done: 0 };
      var gap = daysBetween(S.lastActive, t);
      S.streak = gap === 1 ? (S.streak || 0) + 1 : 1;
    }
    S.lastActive = t;
    save();
  }

  function bumpGoal(n) {
    rollDate();
    S.today.done += n;
    save();
    renderHeader();
  }

  /* 学习时长：仅统计「页面可见 + 近期有交互」的时间，避免挂机刷数据 */
  var lastInteraction = Date.now();
  ["click", "keydown", "pointerdown", "scroll", "touchstart"].forEach(function (evt) {
    document.addEventListener(evt, function () { lastInteraction = Date.now(); }, { passive: true });
  });
  function startStudyTimer() {
    setInterval(function () {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastInteraction > 120000) return;   // 2 分钟无操作不计
      var k = dayKey(new Date());
      S.week[k] = (Number(S.week[k]) || 0) + 0.25;          // 每 15 秒 +0.25 分钟
      save();
    }, 15000);
  }

  /* ============================ 顶部 / 欢迎区 ============================ */
  var WEEK_EN = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  var MONTH_EN = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

  function renderHeader() {
    var now = new Date();
    $("todayLabel").textContent = WEEK_EN[now.getDay()] + ", " + MONTH_EN[now.getMonth()] + " " + now.getDate();
    var h = now.getHours();
    var greet = h < 11 ? "早上好" : (h < 18 ? "下午好" : "晚上好");
    $("greeting").innerHTML = esc(greet) + "，" + esc(S.name || "同学") + ' <span class="sun">☀</span>';
    $("streakText").textContent = (S.streak || 1) + " 天连学";
    var done = S.today.done || 0;
    var goal = clamp(Number(S.dailyGoal) || 5, 1, 30);
    $("goalCount").textContent = done + " / " + goal;
    $("goalFill").style.width = clamp(done / goal * 100, 0, 100) + "%";
    $("goalNote").textContent = done >= goal ? "今日目标已达成，保持住 👍" : "刷词、对话或跟读任意一项即计入目标";
    var initial = (S.name || "L").trim().charAt(0).toUpperCase();
    $("avatarBtn").textContent = initial || "L";
  }

  /* ============================ 词汇卡 ============================ */
  function wordsOf(scene) {
    var base = D.vocabulary[scene] ? D.vocabulary[scene].slice() : [];
    var extra = BANK.filter(function (c) { return c.scene === scene; })
      .map(function (c) { return [c.word, c.phonetic, c.type, c.meaning, c.example, c.translation]; });
    return base.concat(extra);
  }
  function currentWord() {
    var arr = wordsOf(S.scene);
    if (!arr.length) return null;
    var row = arr[clamp(S.index, 0, arr.length - 1)];
    return {
      word: row[0], phonetic: row[1], type: row[2], meaning: row[3],
      example: row[4] || "", translation: row[5] || "", synonyms: row[6] || ""
    };
  }

  function renderSceneTabs() {
    var html = allScenes().map(function (key) {
      var custom = D.sceneKeys.indexOf(key) === -1;
      return '<button type="button" role="tab" class="scene-tab' + (key === S.scene ? " is-active" : "") +
        '" data-scene="' + esc(key) + '" aria-selected="' + (key === S.scene) + '"' +
        (custom ? ' title="自建场景"' : "") + ">" + esc(key) + "</button>";
    }).join("");
    $("sceneTabs").innerHTML = html;
  }

  function renderWord(keepSentenceIndex) {
    var w = currentWord();
    if (!w) return;
    var arr = wordsOf(S.scene);
    $("sceneTag").textContent = S.scene;
    $("wordCounter").textContent = "词汇 " + pad2(S.index + 1) + " / " + pad2(arr.length);
    $("wordText").textContent = w.word;
    $("wordPhonetic").textContent = w.phonetic;
    $("wordType").textContent = w.type;
    $("wordMeaning").textContent = w.meaning;
    // 516 核心词表新增词没有英文例句：不显示空白，改提示 + 同义替换
    var hasExample = !!String(w.example || "").trim();
    $("wordExample").textContent = hasExample
      ? "“" + w.example + "”"
      : "本词来自 516 核心词表，暂无例句；先听发音、记同义替换，再跟读下方句子。";
    $("wordExample").classList.toggle("is-empty", !hasExample);
    $("wordTranslation").textContent = w.translation;
    $("wordTranslation").hidden = !hasExample || !S.showTranslation;
    $("toggleTrans").hidden = !hasExample;
    $("toggleTrans").querySelector("span").textContent = S.showTranslation ? "隐藏翻译" : "显示翻译";
    $("speakExample").hidden = !hasExample;
    $("synRow").hidden = !w.synonyms;
    $("wordSynonyms").textContent = w.synonyms || "";
    $("draft").placeholder = '尝试用 “' + w.word + '” 说 2–3 句完整的话（也可以点麦克风语音输入）。';
    renderConversationMeta();
    renderSentences(!keepSentenceIndex);
  }

  function setScene(key) {
    if (allScenes().indexOf(key) === -1) return;
    if (TTS.sequenceRunning) endSequence(true);   // 换场景时停掉字幕播放
    var changed = key !== S.scene;
    S.scene = key;
    S.index = 0;
    if (changed) resetConversation(true);
    save();
    clearRecording();
    renderSceneTabs();
    renderWord();
    syncCloudProfile();
  }

  function nextWord(markKnown) {
    if (TTS.sequenceRunning) endSequence(true);   // 翻词前先还原词卡
    var w = currentWord();
    if (!w) return;
    if (markKnown) {
      var k = dayKey(new Date());
      var item = S.known[w.word] || { count: 0, firstAt: k };
      item.count += 1;
      item.lastAt = k;
      S.known[w.word] = item;
      addRecord({
        module: "listening",
        item_id: "vocab:" + S.scene + ":" + w.word,
        item_title: w.word,
        correct: 1,
        total: 1,
        duration_sec: 8,
        detail: { scene: S.scene, phonetic: w.phonetic, action: "认识" }
      });
      bumpGoal(1);
      renderReview();
    }
    var arr = wordsOf(S.scene);
    S.index = (S.index + 1) % arr.length;
    save();
    clearRecording();
    renderWord();
  }

  /* ============================ 语音朗读（兼容性修复） ============================ */
  var TTS = { voice: null, active: false, sequenceRunning: false };
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    var voices = window.speechSynthesis.getVoices() || [];
    var en = voices.filter(function (v) { return /^en(-|_)/i.test(v.lang); });
    TTS.voice = en.find(function (v) { return /en-US/i.test(v.lang); }) ||
                en.find(function (v) { return /en-GB/i.test(v.lang); }) ||
                en[0] || null;
  }
  if ("speechSynthesis" in window) {
    try { window.speechSynthesis.onvoiceschanged = pickVoice; pickVoice(); } catch (e) { /* ignore */ }
  }

  function setSpeaking(on) {
    TTS.active = on;
    // 序列播放由字幕面板承担状态提示，句间不再让「正在朗读…」闪烁
    $("speakingTip").hidden = TTS.sequenceRunning || !on;
    $("speakWord").classList.toggle("is-playing", on || TTS.sequenceRunning);
  }

  function speak(text, rate, onDone, onBoundary, fromSequence) {
    // 单句朗读会 cancel 掉合成队列；若正在「听本场景」，先收尾再读，避免字幕跳句
    if (!fromSequence && TTS.sequenceRunning) endSequence(true);
    if (!("speechSynthesis" in window) || !text) {
      toast("当前浏览器不支持语音朗读，建议使用 Chrome / Edge / Safari");
      if (onDone) onDone(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      // Chrome 在页面长时间挂起后会暂停合成，resume 可恢复
      window.speechSynthesis.resume();
    } catch (e) { /* ignore */ }

    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = rate || Number(S.rate) || 0.9;
    u.pitch = 1;
    u.volume = 1;
    if (TTS.voice) u.voice = TTS.voice;
    // onboundary 只在 Chrome / Edge 等内核可用，取不到 charIndex 时自动降级为整句字幕
    if (typeof onBoundary === "function") {
      u.onboundary = function (ev) {
        try { onBoundary(typeof ev.charIndex === "number" ? ev.charIndex : -1); }
        catch (e) { /* ignore */ }
      };
    }
    var settled = false;
    function finish(ok) {
      if (settled) return;
      settled = true;
      setSpeaking(false);
      if (onDone) onDone(ok);
    }
    u.onstart = function () { setSpeaking(true); };
    u.onend = function () { finish(true); };
    u.onerror = function () { finish(false); };
    try { window.speechSynthesis.speak(u); } catch (e) { finish(false); }
    // 兜底：某些内核不触发 onend，按文本长度估算上限
    setTimeout(function () { finish(true); }, Math.min(30000, 2500 + text.length * 90));
  }

  /* ---------- 场景朗读字幕 ----------
     每个场景里只有十余个词条带英文例句（516 核心词表大多没有），旧的
     「听本场景」只朗读这些例句，页面文字却一直停在当前词，看起来就是
     字幕不跟随。现在按词条逐条朗读：有例句读例句，无例句读单词本身；
     字幕面板、词卡、进度条与逐词高亮同步，播完 / 停止后自动还原。 */
  function captionItems() {
    return wordsOf(S.scene).map(function (row) {
      var example = String(row[4] || "").trim();
      var word = String(row[0] || "").trim();
      return {
        word: word, phonetic: row[1] || "", type: row[2] || "", meaning: row[3] || "",
        example: example, translation: row[5] || "", synonyms: row[6] || "",
        text: example || word, hasExample: !!example
      };
    }).filter(function (it) { return !!it.text; });
  }

  function renderWordPreview(item, i, total) {
    // 只更新词卡显示，不改 S.index、不写 localStorage；播放结束由 renderWord 还原
    $("sceneTag").textContent = S.scene;
    $("wordCounter").textContent = "字幕 " + pad2(i + 1) + " / " + pad2(total);
    $("wordText").textContent = item.word;
    $("wordPhonetic").textContent = item.phonetic;
    $("wordType").textContent = item.type;
    $("wordMeaning").textContent = item.meaning;
    $("wordExample").textContent = item.hasExample
      ? "“" + item.example + "”"
      : "本词来自 516 核心词表，暂无例句；先听发音、记同义替换，再跟读下方句子。";
    $("wordExample").classList.toggle("is-empty", !item.hasExample);
    $("wordTranslation").textContent = item.translation;
    $("wordTranslation").hidden = !item.hasExample || !S.showTranslation;
    $("toggleTrans").hidden = !item.hasExample;
    $("toggleTrans").querySelector("span").textContent = S.showTranslation ? "隐藏翻译" : "显示翻译";
    $("speakExample").hidden = !item.hasExample;
    $("synRow").hidden = !item.synonyms;
    $("wordSynonyms").textContent = item.synonyms || "";
  }

  function renderCaption(item, i, total) {
    $("sceneCaption").hidden = false;
    $("captionMode").textContent = item.hasExample ? "场景字幕 · 例句朗读" : "场景字幕 · 词条朗读";
    $("captionCount").textContent = pad2(i + 1) + " / " + pad2(total);
    $("captionFill").style.width = ((i + 1) / total * 100).toFixed(2) + "%";
    $("captionWord").textContent = item.word;
    $("captionPhonetic").textContent = item.phonetic || "";
    $("captionPos").textContent = item.type || "";
    $("captionZh").textContent = item.hasExample ? (item.translation || item.meaning) : item.meaning;
    $("captionZh").hidden = !S.showTranslation;
    $("captionSyn").hidden = !item.synonyms;
    $("captionSynText").textContent = item.synonyms || "";
    // 英文按词拆成 span，onboundary 用 charIndex 定位逐词高亮
    var parts = (item.text || "").match(/\S+\s*/g) || [];
    var pos = 0;
    $("captionEn").innerHTML = parts.map(function (p) {
      var start = pos; pos += p.length;
      return '<span class="cap-w" data-start="' + start + '" data-end="' + pos + '">' + esc(p) + "</span>";
    }).join("");
    renderWordPreview(item, i, total);
  }

  function highlightCaption(charIndex) {
    var spans = $("captionEn").querySelectorAll(".cap-w");
    if (!spans.length || typeof charIndex !== "number" || charIndex < 0) return;
    var active = null;
    for (var i = 0; i < spans.length; i++) {
      if (charIndex >= Number(spans[i].getAttribute("data-start")) &&
          charIndex < Number(spans[i].getAttribute("data-end"))) { active = spans[i]; break; }
    }
    for (var j = 0; j < spans.length; j++) spans[j].classList.toggle("is-current", spans[j] === active);
  }

  function hideCaption() {
    $("sceneCaption").hidden = true;
    $("captionEn").innerHTML = "";
    $("captionFill").style.width = "0%";
  }

  function endSequence(doCancel) {
    TTS.sequenceRunning = false;
    if (doCancel) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    setSpeaking(false);
    $("playScene").innerHTML = '<svg class="ic"><use href="#i-headphones"/></svg>听本场景';
    hideCaption();
    renderWord(true);   // 还原播放前的词卡，但保留跟读句进度
  }

  function speakSequence(items) {
    if (TTS.sequenceRunning) { endSequence(true); return; }
    var list = (items || []).map(function (it) {
      return typeof it === "string"
        ? { text: it, word: "", phonetic: "", type: "", meaning: "", example: it, translation: "", synonyms: "", hasExample: true }
        : it;
    }).filter(function (it) { return it && String(it.text || "").trim(); });
    if (!list.length) { toast("当前场景没有可朗读的内容"); return; }
    TTS.sequenceRunning = true;
    $("playScene").innerHTML = '<svg class="ic"><use href="#i-pause"/></svg>停止播放';
    var i = 0;
    function step() {
      if (!TTS.sequenceRunning) return;
      if (i >= list.length) { endSequence(false); return; }
      var item = list[i];
      renderCaption(item, i, list.length);
      speak(item.text, Number(S.rate),
        function () { i += 1; setTimeout(step, 320); },
        function (idx) { if (TTS.sequenceRunning) highlightCaption(idx); },
        true);
    }
    step();
  }

  /* ============================ 情景对话 ============================ */
  function renderConversationMeta() {
    var w = currentWord();
    if (w) {
      $("convTitle").textContent = "围绕 “" + w.word + "” 说一段话";
      $("convSubtitle").textContent = 'Try to describe a real situation where you would naturally use the word "' + w.word + '".';
      $("composerHint").textContent = "本地引导练习 · 练习重点：" + w.word;
    } else {
      $("convTitle").textContent = "谈谈一个环保的选择";
      $("convSubtitle").textContent = "Describe a positive change you have made to your lifestyle.";
      $("composerHint").textContent = "本地引导练习 · sustainable · make a difference";
    }
  }

  function aiQuestion() {
    var w = currentWord();
    return w
      ? 'Can you use the word "' + w.word + '" in a sentence about your life?'
      : "What sustainable habits have you adopted recently?";
  }

  function renderChat() {
    var html = S.conv.messages.map(function (m) {
      if (m.role === "ai") {
        return '<div class="msg"><span class="msg-avatar">AI</span><div class="bubble"><p>' + esc(m.text) +
          '</p><button type="button" class="read-line" data-read="' + esc(m.text) +
          '"><svg class="ic"><use href="#i-volume"/></svg>听这句发音</button></div></div>';
      }
      return '<div class="msg"><div class="bubble-user">' + esc(m.text) + "</div></div>";
    }).join("");
    $("chat").innerHTML = html;
    $("chat").scrollTop = $("chat").scrollHeight;
  }

  function resetConversation(silent) {
    S.conv = {
      messages: [{ id: Date.now(), role: "ai", text: aiQuestion() }],
      turnCount: 0
    };
    $("draft").value = "";
    save();
    renderChat();
    renderConversationMeta();
    if (!silent) toast("已开启新一轮对话");
  }

  function buildReply(turn) {
    var w = currentWord();
    var pool = w ? D.wordReplies : D.generalReplies;
    var tpl = pool[Math.min(turn - 1, pool.length - 1)];
    return w ? tpl.replace(/\{word\}/g, w.word) : tpl;
  }

  function sendMessage() {
    var text = $("draft").value.trim();
    if (!text) { toast("先写点什么，或用麦克风说一句"); return; }
    var t = Date.now();
    S.conv.messages.push({ id: t, role: "user", text: text });
    S.conv.turnCount = (S.conv.turnCount || 0) + 1;
    S.conv.messages.push({ id: t + 1, role: "ai", text: buildReply(S.conv.turnCount) });
    $("draft").value = "";
    if (S.conv.messages.length > 60) S.conv.messages = S.conv.messages.slice(-60);
    save();
    renderChat();
    addRecord({
      module: "speaking",
      item_id: "conv:" + S.conv.turnCount,
      item_title: "情景对话 · 第 " + S.conv.turnCount + " 轮",
      correct: 1,
      total: 1,
      duration_sec: Math.min(180, Math.max(10, text.length)),
      detail: { words: text.split(/\s+/).length, topic: (currentWord() || {}).word || "general" }
    });
    bumpGoal(1);
  }

  /* 语音识别：错误分类 + 明确降级提示 */
  var ASR = { recognition: null, listening: false, supported: null };
  function speechHint(text) {
    var el = $("speechHint");
    el.textContent = text || "";
    el.hidden = !text;
  }
  function initASR() {
    var Cls = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Cls) {
      ASR.supported = false;
      $("speechBtn").disabled = true;
      $("speechBtn").querySelector("span").textContent = "语音输入不可用";
      speechHint("当前浏览器不支持语音识别（需 Edge / Chrome 桌面或安卓端）。你仍可直接键盘输入，功能不受影响。");
      return;
    }
    ASR.supported = true;
    try {
      var r = new Cls();
      r.lang = "en-US";
      r.interimResults = false;
      r.maxAlternatives = 1;
      r.continuous = false;
      r.onresult = function (event) {
        var parts = [];
        for (var i = 0; i < event.results.length; i++) {
          var seg = event.results[i][0];
          if (seg && seg.transcript) parts.push(seg.transcript);
        }
        var text = parts.join(" ").trim();
        if (!text) return;
        var box = $("draft");
        box.value = box.value ? box.value.replace(/\s*$/, "") + " " + text : text;
        box.focus();
        speechHint("已转成文字，确认后点「发送」。");
      };
      r.onerror = function (event) {
        ASR.listening = false;
        setASRButton(false);
        var map = {
          "not-allowed": "麦克风权限被拒绝，请在浏览器地址栏允许麦克风后重试。",
          "service-not-allowed": "语音服务未授权，请检查浏览器设置。",
          "no-speech": "没有听清，请靠近麦克风再说一次。",
          "network": "语音识别需要联网，当前网络不可用。",
          "audio-capture": "没有检测到可用的麦克风设备。",
          "aborted": ""
        };
        speechHint(map[event.error] || "语音识别中断，可重试或改用键盘输入。");
      };
      r.onend = function () { ASR.listening = false; setASRButton(false); };
      ASR.recognition = r;
    } catch (e) {
      ASR.supported = false;
      $("speechBtn").disabled = true;
      speechHint("语音识别初始化失败，可直接使用键盘输入。");
    }
  }
  function setASRButton(on) {
    var btn = $("speechBtn");
    btn.querySelector("span").textContent = on ? "正在听写…" : "语音输入";
    btn.classList.toggle("is-recording", on);
    btn.style.background = on ? "#f7e0a4" : "";
  }
  function toggleASR() {
    if (!ASR.recognition) { speechHint("当前浏览器不支持语音识别，请用键盘输入。"); return; }
    if (ASR.listening) {
      try { ASR.recognition.stop(); } catch (e) { /* ignore */ }
      ASR.listening = false;
      setASRButton(false);
      return;
    }
    speechHint("");
    try {
      ASR.recognition.start();
      ASR.listening = true;
      setASRButton(true);
      $("composerHint").textContent = "正在语音听写，请清晰、自然地说 1–2 句英文。";
    } catch (e) {
      ASR.listening = false;
      setASRButton(false);
      speechHint("语音识别启动过于频繁，请稍等几秒再试。");
    }
  }

  /* ============================ 发音跟读 ============================ */
  var REC = { recording: false, recorder: null, stream: null, chunks: [], url: null, timer: null, startedAt: 0 };

  function sentences() {
    var w = currentWord();
    var list = [];
    var seen = {};
    // 无例句的核心词不生成空跟读句，只保留固定句
    if (w && String(w.example || "").trim()) {
      list.push({
        text: w.example,
        focus: w.word,
        phonetic: w.phonetic,
        tip: "跟读这句例句，特别注意单词 “" + w.word + "” 的重音与连读。"
      });
      seen[w.example] = true;
    }
    // 当前单词例句可能与固定句重合（例如 sustainable），去重避免连续两句一样
    D.pronunciationSentences.forEach(function (s) {
      if (!seen[s.text]) { list.push(s); seen[s.text] = true; }
    });
    return list;
  }

  function renderSentences(resetIndex) {
    var list = sentences();
    if (resetIndex) S.sentenceIndex = 0;
    S.sentenceIndex = clamp(S.sentenceIndex || 0, 0, list.length - 1);
    var cur = list[S.sentenceIndex];
    $("sentenceText").textContent = "“" + cur.text + "”";
    $("sentenceFocus").textContent = cur.focus;
    $("sentencePhonetic").textContent = cur.phonetic;
    $("sentenceTip").textContent = cur.tip;
    $("sentenceCounter").textContent = "句子 " + (S.sentenceIndex + 1) + " / " + list.length;
    $("prevSentence").disabled = S.sentenceIndex === 0;
    $("nextSentence").disabled = S.sentenceIndex === list.length - 1;
    $("pronNotice").hidden = true;
    $("playback").hidden = !REC.url;
    save();
  }

  function clearRecording() {
    stopRecording(true);
    if (REC.url) { try { URL.revokeObjectURL(REC.url); } catch (e) { /* ignore */ } REC.url = null; }
    $("audioPlayer").removeAttribute("src");
    $("playback").hidden = true;
  }

  function setSentence(i) {
    var list = sentences();
    S.sentenceIndex = clamp(i, 0, list.length - 1);
    clearRecording();
    renderSentences(false);
  }

  function pickMime() {
    var list = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/ogg"];
    if (typeof MediaRecorder === "undefined") return "";
    for (var i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) { /* ignore */ }
    }
    return "";   // 交给浏览器默认，避免硬编码 webm 在 Safari 上失败
  }

  function notice(text) {
    var el = $("pronNotice");
    el.textContent = text;
    el.hidden = !text;
  }

  function setRecordButton(on) {
    var btn = $("recordBtn");
    btn.classList.toggle("is-recording", on);
    btn.querySelector("span").textContent = on ? "结束录音" : "开始跟读";
    btn.querySelector("use").setAttribute("href", on ? "#i-stop" : "#i-mic");
    $("recordTimer").hidden = !on;
  }

  function startTimer() {
    REC.startedAt = Date.now();
    clearInterval(REC.timer);
    REC.timer = setInterval(function () {
      $("recordSeconds").textContent = ((Date.now() - REC.startedAt) / 1000).toFixed(1);
    }, 100);
  }

  function stopRecording(doStop) {
    if (REC.timer) { clearInterval(REC.timer); REC.timer = null; }
    if (REC.recording && REC.recorder && doStop) {
      try { REC.recorder.stop(); } catch (e) { /* ignore */ }
    } else if (REC.stream) {
      REC.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      REC.stream = null;
    }
    REC.recording = false;
    setRecordButton(false);
  }

  function toggleRecording() {
    if (REC.recording) { stopRecording(true); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      notice("当前浏览器不支持录音，建议使用最新版 Chrome / Edge / Safari。");
      return;
    }
    if (!window.isSecureContext && location.protocol !== "file:") {
      notice("录音需要 HTTPS（或 localhost）环境。GitHub Pages 已默认提供 HTTPS。");
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      REC.stream = stream;
      REC.chunks = [];
      var mime = pickMime();
      var recorder;
      try {
        recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      } catch (e) {
        recorder = new MediaRecorder(stream);
      }
      recorder.ondataavailable = function (e) {
        if (e.data && e.data.size > 0) REC.chunks.push(e.data);
      };
      recorder.onstop = function () {
        stream.getTracks().forEach(function (t) { try { t.stop(); } catch (err) {} });
        REC.stream = null;
        if (!REC.chunks.length) { notice("没有录到声音，请检查麦克风后再试。"); return; }
        var type = recorder.mimeType || mime || "audio/webm";
        var blob = new Blob(REC.chunks, { type: type });
        if (REC.url) URL.revokeObjectURL(REC.url);
        REC.url = URL.createObjectURL(blob);
        $("audioPlayer").src = REC.url;
        $("playback").hidden = false;
        var cur = sentences()[S.sentenceIndex];
        var secs = Math.round((Date.now() - REC.startedAt) / 1000);
        notice("录音完成（" + secs + " 秒）。示例纠音：" + cur.tip);
        addRecord({
          module: "speaking",
          item_id: "pron:" + cur.focus,
          item_title: "跟读 · " + cur.focus,
          correct: 1,
          total: 1,
          duration_sec: secs,
          detail: { sentence: cur.text, mime: type }
        });
        bumpGoal(1);
      };
      recorder.start();
      REC.recorder = recorder;
      REC.recording = true;
      setRecordButton(true);
      startTimer();
      notice("正在录音，请跟读上方句子…");
    }).catch(function (err) {
      var n = (err && err.name) || "";
      notice(n === "NotAllowedError" || n === "PermissionDeniedError"
        ? "麦克风权限被拒绝，请在浏览器设置中允许后重试。"
        : (n === "NotFoundError" ? "没有检测到麦克风设备。" : "无法访问麦克风，请检查设备与浏览器权限。"));
    });
  }

  /* ============================ 进度 / 复习 ============================ */
  function lastSevenDays() {
    var out = [];
    var now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      out.push({ key: dayKey(d), label: "日一二三四五六".charAt(d.getDay()), minutes: Number(S.week[dayKey(d)]) || 0 });
    }
    return out;
  }

  function renderWeek() {
    var days = lastSevenDays();
    var max = Math.max.apply(null, days.map(function (d) { return d.minutes; }).concat([1]));
    var today = dayKey(new Date());
    $("weekChart").innerHTML = days.map(function (d) {
      var pct = clamp(d.minutes / max * 100, 4, 100);
      var isToday = d.key === today;
      return '<div class="bar-col"><div class="bar-wrap"><div class="bar' + (isToday ? " is-today" : "") +
        '" style="height:' + pct.toFixed(1) + '%" title="' + d.key + " · " + d.minutes.toFixed(1) +
        ' 分钟"></div></div><span class="bar-label' + (isToday ? " is-today" : "") + '">' + d.label + "</span></div>";
    }).join("");
    var total = days.reduce(function (sum, d) { return sum + d.minutes; }, 0);
    $("weekTotal").textContent = total >= 60 ? (total / 60).toFixed(1) + " 小时" : Math.round(total) + " 分钟";
    $("weekDetail").hidden = !S.weekExpanded;
    $("weekDetail").innerHTML = days.map(function (d) {
      return "<div><span>" + d.key + "（周" + d.label + "）</span><span>" + d.minutes.toFixed(1) + " 分钟</span></div>";
    }).join("");
  }

  function renderReview() {
    var t = dayKey(new Date());
    var due = Object.keys(S.known).filter(function (w) {
      return daysBetween(S.known[w].lastAt || t, t) >= 3;
    });
    var total = Object.keys(S.known).length;
    if (!total) {
      $("reviewText").textContent = "先认识几个词，系统会自动为你安排间隔复习。";
    } else if (due.length) {
      $("reviewText").textContent = "还有 " + due.length + " 个词汇（如 " + due.slice(0, 3).join("、") + "）进入复习时间，花几分钟巩固一下吧。";
    } else {
      $("reviewText").textContent = "已掌握 " + total + " 个词汇，暂时没有到期复习，继续保持。";
    }
  }

  /* ============================ 云端同步 ============================ */
  var Cloud = { available: false, client: null, session: null, pendingOtp: null, sdkPromise: null, remoteCount: 0 };

  function originMatches() {
    try { return location.origin === new URL(C.endpoint).origin; } catch (e) { return false; }
  }

  function loadSdk() {
    if (window.WorkBuddyCloud) return Promise.resolve(window.WorkBuddyCloud);
    if (Cloud.sdkPromise) return Cloud.sdkPromise;
    Cloud.sdkPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = C.sdkUrl;
      s.async = true;
      s.onload = function () {
        window.WorkBuddyCloud ? resolve(window.WorkBuddyCloud) : reject(new Error("SDK 全局对象缺失"));
      };
      s.onerror = function () { reject(new Error("云端 SDK 加载失败")); };
      document.head.appendChild(s);
    });
    return Cloud.sdkPromise;
  }

  function cloudMsg(text, ok) {
    var el = $("cloudMsg");
    el.textContent = text || "";
    el.hidden = !text;
    el.classList.toggle("is-ok", !!ok);
  }

  function renderSyncUI() {
    var badge = $("syncBadge");
    var signed = !!Cloud.session;
    if (Cloud.available && signed) {
      badge.classList.add("is-cloud");
      badge.querySelector("use").setAttribute("href", "#i-cloud");
      badge.querySelector("span").textContent = "已同步" + (Cloud.remoteCount ? " · " + Cloud.remoteCount : "");
    } else {
      badge.classList.remove("is-cloud");
      badge.querySelector("use").setAttribute("href", "#i-cloud-off");
      badge.querySelector("span").textContent = "本地模式";
    }
    $("syncDesc").textContent = !Cloud.available
      ? "当前部署域名未授权云端访问，记录保存在这台设备。所有练习功能照常可用。"
      : (signed ? "登录成功，练习记录会同步到云端，换设备也能接着练。" : "登录后练习记录同步到云端，换设备也能接着练。");
    $("cloudSignedOut").hidden = !Cloud.available || signed;
    $("cloudSignedIn").hidden = !Cloud.available || !signed;
    $("modalNote").textContent = !Cloud.available
      ? "云同步需要在应用保留域名下运行（服务端校验精确 Origin）。GitHub Pages / 本地打开会自动使用本地模式；这不是故障，也不会影响练习。"
      : "验证码登录由平台托管，应用不会保存你的密码明文或长期密钥。";
    if (signed) {
      var u = Cloud.session.user || {};
      $("cloudUser").textContent = u.email || u.phone || "已登录用户";
    }
    var form = $("cloudSignedOut");
    if (!Cloud.available) {
      form.querySelectorAll("input, button").forEach(function (el) { el.disabled = true; });
    }
  }

  function addRecord(rec) {
    rec.created_at = new Date().toISOString();
    S.records.unshift(rec);
    if (S.records.length > 200) S.records.length = 200;
    save();
    // 云端写入（不发送 owner_id，由数据库 DEFAULT auth.uid() 与 RLS 决定归属）
    if (Cloud.available && Cloud.client && Cloud.session) {
      var row = {
        module: rec.module,
        item_id: rec.item_id,
        item_title: rec.item_title,
        correct: rec.correct,
        total: rec.total,
        duration_sec: rec.duration_sec,
        detail: rec.detail || {}
      };
      Cloud.client.database.from("practice_records").insert(row).select()
        .then(function (res) {
          if (res && res.error) {
            toast("云端写入失败：" + (res.error.message || "请稍后重试") + "（记录已保存在本机）");
          } else {
            Cloud.remoteCount += 1;
            renderSyncUI();
          }
        })
        .catch(function () { toast("云端不可达，记录已保存在本机"); });
    }
  }

  function pullRecords() {
    if (!Cloud.client || !Cloud.session) return;
    Cloud.client.database.from("practice_records")
      .select("id, module, item_id, item_title, correct, total, duration_sec, created_at")
      .order("created_at", { ascending: false })
      .limit(50)
      .then(function (res) {
        if (!res || res.error || !Array.isArray(res.data)) {
          toast("云端记录读取失败，已继续使用本机记录");
          return;
        }
        Cloud.remoteCount = res.data.length;
        renderSyncUI();
      })
      .catch(function () { toast("云端记录读取失败，已继续使用本机记录"); });
  }

  function syncCloudProfile() {
    if (!Cloud.available || !Cloud.client || !Cloud.session) return;
    Cloud.client.database.from("study_profile").upsert({
      exam_date: null,
      target_band: null,
      daily_goal_min: clamp(Number(S.dailyGoal) || 5, 1, 30) * 2,
      updated_at: new Date().toISOString()
    }, { onConflict: "owner_id" }).then(function (res) {
      if (res && res.error) toast("学习目标同步失败，已保存在本机");
    }).catch(function () { /* 静默，本地已保存 */ });
  }

  function initCloud() {
    Cloud.available = originMatches();
    renderSyncUI();
    if (!Cloud.available) return;   // GitHub Pages / 本地：不发起任何外部请求
    loadSdk().then(function (W) {
      Cloud.client = W.createWorkBuddyCloud({
        endpoint: C.endpoint,
        oauthRelayBaseUrl: C.oauthRelayBaseUrl,
        publishableKey: C.publishableKey
      });
      try {
        Cloud.client.auth.onAuthStateChange(function (event, session) {
          Cloud.session = session || null;
          renderSyncUI();
          if (Cloud.session) pullRecords();
        });
      } catch (e) { /* 旧版本 SDK 无此事件时继续 */ }
      return Cloud.client.auth.getSession();
    }).then(function (res) {
      Cloud.session = res && res.data ? res.data : null;
      renderSyncUI();
      if (Cloud.session) pullRecords();
    }).catch(function (err) {
      Cloud.available = false;
      renderSyncUI();
      $("modalNote").textContent = "云端服务暂不可用（" + (err.message || "网络错误") + "），已切换到本地模式，练习不受影响。";
    });
  }

  async function sendCode() {
    var email = $("emailInput").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { cloudMsg("请输入有效的邮箱地址"); return; }
    if (!Cloud.client) { cloudMsg("云端服务尚未就绪，请稍后再试"); return; }
    $("sendCodeBtn").disabled = true;
    cloudMsg("正在发送验证码…", true);
    try {
      var sent = await Cloud.client.auth.sendOtp({ email: email });
      $("sendCodeBtn").disabled = false;
      if (sent.error) { cloudMsg(sent.error.message || "验证码发送失败"); return; }
      Cloud.pendingOtp = {
        email: email,
        verificationId: sent.data.verificationId,
        isExistingUser: sent.data.isExistingUser
      };
      cloudMsg("验证码已发送到 " + email + "，请查收后填写。", true);
    } catch (e) {
      $("sendCodeBtn").disabled = false;
      cloudMsg("网络异常，验证码未发送，请重试");
    }
  }

  async function signIn() {
    var p = Cloud.pendingOtp;
    var email = $("emailInput").value.trim();
    var token = $("codeInput").value.trim();
    var pw = $("passwordInput").value;
    if (!p || p.email !== email) { cloudMsg("请先为当前邮箱获取验证码"); return; }
    if (!token) { cloudMsg("请输入验证码"); return; }
    if (!p.isExistingUser && pw.length < 6) { cloudMsg("首次注册需要设置至少 6 位密码"); return; }
    $("signInBtn").disabled = true;
    try {
      var completed = await Cloud.client.auth.verifyOtp({
        email: p.email,
        verificationId: p.verificationId,
        isExistingUser: p.isExistingUser,
        token: token,
        password: p.isExistingUser ? undefined : pw
      });
      $("signInBtn").disabled = false;
      if (completed.error) { cloudMsg(completed.error.message || "验证失败，请检查验证码"); return; }
      Cloud.pendingOtp = null;
      Cloud.session = completed.data;
      $("passwordInput").value = "";
      $("codeInput").value = "";
      cloudMsg("登录成功，正在同步记录…", true);
      renderSyncUI();
      pullRecords();
      syncCloudProfile();
    } catch (e) {
      $("signInBtn").disabled = false;
      cloudMsg("网络异常，登录未完成，请重试");
    }
  }

  async function signOut() {
    if (!Cloud.client) return;
    try { await Cloud.client.auth.signOut(); } catch (e) { /* ignore */ }
    Cloud.session = null;
    Cloud.remoteCount = 0;
    renderSyncUI();
    toast("已退出登录，记录继续保存在本机");
  }

  /* ============================ 词库管理 ============================ */
  function openWordBank() {
    closeModal();
    $("wordModal").hidden = false;
    renderBank();
  }
  function closeWordBank() { $("wordModal").hidden = true; }

  function bankMsg(text, isError) {
    var el = $("bankMsg");
    el.textContent = text;
    el.hidden = false;
    el.style.color = isError ? "#b4553f" : "#4b6a4c";
  }

  function builtinCount() {
    return D.sceneKeys.reduce(function (n, k) { return n + D.vocabulary[k].length; }, 0);
  }

  function renderBank() {
    $("bankStat").textContent = "内置 " + builtinCount() + " 词 / " + D.sceneKeys.length +
      " 个场景 · 自定义 " + BANK.length + " 词 · 当前场景共 " + wordsOf(S.scene).length + " 词";
    $("customCount").textContent = BANK.length;
    $("sceneOptions").innerHTML = allScenes().map(function (k) {
      return '<option value="' + esc(k) + '"></option>';
    }).join("");
    $("nwScene").placeholder = "留空 = 当前场景（" + S.scene + "）";
    renderCustomList();
  }

  function renderCustomList() {
    if (!BANK.length) {
      $("customList").innerHTML = '<p class="bank-empty">还没有自定义词。用上面的表单加一个，或批量导入。</p>';
      return;
    }
    $("customList").innerHTML = BANK.map(function (c) {
      return '<div class="custom-item"><div><strong>' + esc(c.word) + "</strong>" +
        '<span class="custom-scene">' + esc(c.scene) + "</span>" +
        "<p>" + esc(c.meaning) + " · " + esc(c.example) + "</p></div>" +
        '<button class="icon-btn" type="button" data-del="' + esc(c.id) + '" aria-label="删除 ' + esc(c.word) + '">' +
        '<svg class="ic"><use href="#i-trash"/></svg></button></div>';
    }).join("");
  }

  function wordExists(scene, word) {
    var low = word.toLowerCase();
    return wordsOf(scene).some(function (r) { return String(r[0]).toLowerCase() === low; });
  }

  function addCustom(c) {
    var rec = normalizeCustom(c, BANK.length);
    if (!rec.word || !rec.example) return { ok: false, reason: "缺少单词或例句" };
    rec.scene = rec.scene || S.scene;
    if (wordExists(rec.scene, rec.word)) return { ok: false, reason: "该场景里已有 “" + rec.word + "”" };
    BANK.push(rec);
    return { ok: true, rec: rec };
  }

  function refreshAfterBank(preferScene, preferWord) {
    if (TTS.sequenceRunning) endSequence(true);   // 词库变动时停掉字幕播放
    var scenes = allScenes();
    if (preferScene && scenes.indexOf(preferScene) !== -1) S.scene = preferScene;
    if (scenes.indexOf(S.scene) === -1 || !wordsOf(S.scene).length) S.scene = DEFAULT_SCENE;
    var arr = wordsOf(S.scene);
    if (preferWord) {
      var at = -1;
      arr.forEach(function (r, i) { if (String(r[0]).toLowerCase() === preferWord.toLowerCase()) at = i; });
      S.index = at >= 0 ? at : 0;
    }
    S.index = clamp(S.index, 0, Math.max(0, arr.length - 1));
    S.sentenceIndex = 0;
    save();
    saveBank();
    clearRecording();
    renderSceneTabs();
    renderWord();
    renderBank();
  }

  function handleAddWord() {
    var c = {
      word: $("nwWord").value,
      phonetic: $("nwPhonetic").value,
      type: $("nwType").value,
      meaning: $("nwMeaning").value,
      example: $("nwExample").value,
      translation: $("nwTranslation").value,
      scene: $("nwScene").value
    };
    var r = addCustom(c);
    if (!r.ok) { bankMsg("未添加：" + r.reason, true); return; }
    ["nwWord", "nwPhonetic", "nwMeaning", "nwExample", "nwTranslation"].forEach(function (id) { $(id).value = ""; });
    refreshAfterBank(r.rec.scene, r.rec.word);
    bankMsg("已添加 “" + r.rec.word + "” 到「" + r.rec.scene + "」，现在就能练。", false);
    toast("已加入词库：" + r.rec.word);
  }

  function parseBulk(text) {
    var t = String(text || "").trim();
    if (!t) return [];
    if (t.charAt(0) === "[") {
      try {
        var arr = JSON.parse(t);
        if (!Array.isArray(arr)) return [];
        return arr.map(function (x) {
          if (Array.isArray(x)) {
            return { word: x[0], phonetic: x[1], type: x[2], meaning: x[3], example: x[4], translation: x[5], scene: x[6] };
          }
          return x || {};
        });
      } catch (e) { return []; }
    }
    return t.split(/\r?\n/).map(function (line) {
      var s = line.trim();
      if (!s || s.charAt(0) === "#") return null;
      var p = line.split("|").map(function (x) { return x.trim(); });
      return { word: p[0], meaning: p[1], example: p[2], translation: p[3], phonetic: p[4], type: p[5], scene: p[6] };
    }).filter(Boolean);
  }

  function handleImport() {
    var items = parseBulk($("bankBulk").value);
    if (!items.length) { bankMsg("没有解析到内容：请检查格式（前 3 项必填），或粘贴 JSON 数组。", true); return; }
    var ok = 0, skip = 0, last = null;
    items.forEach(function (c) {
      var r = addCustom(c);
      if (r.ok) { ok++; last = r.rec; } else skip++;
    });
    refreshAfterBank(last ? last.scene : null, last ? last.word : null);
    bankMsg("导入完成：新增 " + ok + " 条，跳过 " + skip + " 条（重复或缺少必填项）。", ok === 0);
  }

  function handleExport() {
    if (!BANK.length) { bankMsg("还没有自定义词可导出。", true); return; }
    $("bankBulk").value = BANK.map(function (c) {
      return [c.word, c.meaning, c.example, c.translation, c.phonetic, c.type, c.scene].join(" | ");
    }).join("\n");
    try { $("bankBulk").focus(); $("bankBulk").select(); } catch (e) { /* 部分浏览器不支持自动选中 */ }
    bankMsg("已生成 " + BANK.length + " 条备份文本，请复制保存到别处。", false);
  }

  function handleTemplate() {
    $("bankBulk").value = [
      "commute | 通勤 | I commute to work by train. | 我坐火车通勤。",
      "landlord | 房东 | The landlord fixed the heating quickly. | 房东很快修好了暖气。 | /ˈlændlɔːd/ | NOUN | S1 住宿租房",
      "# 每行一条：单词 | 释义 | 英文例句 | 例句翻译 | 音标 | 词性 | 场景（后 4 项可省略）"
    ].join("\n");
    bankMsg("模板已填入，改成你自己的词再点「导入」。", false);
  }

  function handleDelete(id) {
    var idx = -1;
    BANK.forEach(function (c, i) { if (c.id === id) idx = i; });
    if (idx < 0) return;
    var gone = BANK.splice(idx, 1)[0];
    refreshAfterBank(null, null);
    bankMsg("已删除 “" + gone.word + "”。如需恢复，可从备份文本重新导入。", false);
  }

  /* ============================ 弹层 / 导航 ============================ */
  function openModal() {
    closeWordBank();
    $("nameInput").value = S.name || "";
    $("goalInput").value = S.dailyGoal || 5;
    cloudMsg("");
    renderSyncUI();
    $("modal").hidden = false;
  }
  function closeModal() { $("modal").hidden = true; }

  function setActiveNav(hash) {
    document.querySelectorAll(".topnav a, .mobile-tabs a").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("href") === hash);
    });
  }

  function bindEvents() {
    // 词汇卡
    $("sceneTabs").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-scene]");
      if (btn) setScene(btn.dataset.scene);
    });
    $("speakWord").addEventListener("click", function () { var w = currentWord(); if (w) speak(w.word); });
    $("speakExample").addEventListener("click", function () { var w = currentWord(); if (w) speak(w.example || w.word); });
    $("playScene").addEventListener("click", function () { speakSequence(captionItems()); });
    $("toggleTrans").addEventListener("click", function () {
      S.showTranslation = !S.showTranslation;
      save();
      $("wordTranslation").hidden = !S.showTranslation;
      if (TTS.sequenceRunning) $("captionZh").hidden = !S.showTranslation;
      this.querySelector("span").textContent = S.showTranslation ? "隐藏翻译" : "显示翻译";
    });
    $("knowWord").addEventListener("click", function () { nextWord(true); });
    $("rateSwitch").addEventListener("click", function (e) {
      var b = e.target.closest("[data-rate]");
      if (!b) return;
      S.rate = Number(b.dataset.rate);
      save();
      $("rateSwitch").querySelectorAll("button").forEach(function (x) { x.classList.toggle("is-active", x === b); });
    });
    $("rateSwitch").querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("is-active", Number(b.dataset.rate) === Number(S.rate));
    });

    // 对话卡
    $("sendBtn").addEventListener("click", sendMessage);
    $("draft").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sendMessage(); }
    });
    $("resetConv").addEventListener("click", function () { resetConversation(false); });
    $("speechBtn").addEventListener("click", toggleASR);
    $("chat").addEventListener("click", function (e) {
      var b = e.target.closest("[data-read]");
      if (b) speak(b.dataset.read);
    });

    // 发音卡
    $("speakSentence").addEventListener("click", function () { speak(sentences()[S.sentenceIndex].text); });
    $("recordBtn").addEventListener("click", toggleRecording);
    $("prevSentence").addEventListener("click", function () { setSentence(S.sentenceIndex - 1); });
    $("nextSentence").addEventListener("click", function () { setSentence(S.sentenceIndex + 1); });

    // 进度卡
    $("toggleWeek").addEventListener("click", function () {
      S.weekExpanded = !S.weekExpanded;
      save();
      renderWeek();
    });

    // 词库管理
    $("openWordBank").addEventListener("click", openWordBank);
    $("addWordBtn").addEventListener("click", handleAddWord);
    $("importWordsBtn").addEventListener("click", handleImport);
    $("exportWordsBtn").addEventListener("click", handleExport);
    $("templateBtn").addEventListener("click", handleTemplate);
    $("wordModal").addEventListener("click", function (e) {
      if (e.target.hasAttribute("data-close-bank")) { closeWordBank(); return; }
      var del = e.target.closest("[data-del]");
      if (del) handleDelete(del.dataset.del);
    });
    $("wordModal").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); handleAddWord(); }
    });

    // 弹层 / 账号
    $("avatarBtn").addEventListener("click", openModal);
    $("syncBadge").addEventListener("click", openModal);
    $("progressTab").addEventListener("click", function (e) { e.preventDefault(); openModal(); });
    $("modal").addEventListener("click", function (e) { if (e.target.hasAttribute("data-close")) closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeModal(); closeWordBank(); } });
    $("saveProfile").addEventListener("click", function () {
      var name = $("nameInput").value.trim().slice(0, 20) || "同学";
      var goal = clamp(parseInt($("goalInput").value, 10) || 5, 1, 30);
      S.name = name;
      S.dailyGoal = goal;
      save();
      renderHeader();
      syncCloudProfile();
      closeModal();
      toast("设置已保存");
    });
    $("sendCodeBtn").addEventListener("click", sendCode);
    $("signInBtn").addEventListener("click", signIn);
    $("signOutBtn").addEventListener("click", signOut);

    // 导航高亮
    document.querySelectorAll(".topnav a, .mobile-tabs a").forEach(function (a) {
      a.addEventListener("click", function () {
        var h = a.getAttribute("href");
        if (h && h.charAt(0) === "#" && $(h.slice(1))) setActiveNav(h);
      });
    });
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var ids = ["vocabulary", "conversation", "practice"];
        var best = ids[0];
        ids.forEach(function (id) {
          var el = $(id);
          if (el && el.getBoundingClientRect().top <= 180) best = id;
        });
        setActiveNav("#" + best);
        ticking = false;
      });
    }, { passive: true });
  }

  /* ============================ 启动 ============================ */
  function boot() {
    rollDate();
    renderHeader();
    renderSceneTabs();
    renderWord();
    if (!S.conv.messages.length) resetConversation(true);
    else renderChat();
    renderSentences(false);
    renderWeek();
    renderReview();
    bindEvents();
    initASR();
    initCloud();
    startStudyTimer();
    // PWA：仅 HTTPS 下注册，本地 file:// / http 直接跳过
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(function () { /* 不影响主功能 */ });
    }
    // 每 5 分钟刷新一次日期相关显示，避免跨天不更新
    setInterval(function () { rollDate(); renderHeader(); renderWeek(); }, 300000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

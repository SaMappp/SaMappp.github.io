"use strict";
(function () {
  const workLinks = {
    "鹈鹕骑自行车": "../works/pelican-bicycle.html",
    "恐龙快跑 · DINO PRO": "../works/dino-pro/",
    "双层果冻章鱼": "../works/octopus-jelly/",
    "果冻别墅": "../works/jelly-villa/",
    "间歇泉果冻": "../works/geyser-jelly/"
  };
  const workNames = Object.keys(workLinks);
  const workPattern = new RegExp("(" + workNames.join("|") + ")", "g");

  function renderAnswer(target, text) {
    target.replaceChildren();
    for (const segment of text.split(workPattern)) {
      if (!Object.hasOwn(workLinks, segment)) {
        target.append(segment);
        continue;
      }
      const link = document.createElement("a");
      link.href = workLinks[segment];
      link.textContent = segment;
      target.append(link);
    }
  }

  var examples = {
    identity: {
      question: "可以介绍一下你吗？",
      answer: "你好，我是潘宜然的 AI 数字分身。潘宜然是天津大学香港理工大学深圳未来技术学院计算机科学与技术专业的 2026 级大一学生，正在学习计算机基础知识，热爱计算机和新技术，也喜欢二次元、动漫和游戏。"
    },
    works: {
      question: "主页上有哪些作品？它们是怎么做出来的？",
      answer: "主页有五件作品：" + workNames.join("、") + "。\n\n拿 DINO 的金币岔路来说，地面线有 3 枚，空中线有 5 枚。拿到第一枚就选定这一段的路线，同一个岔路只能选一条。\n\n潘宜然提出想法、做设计、试玩并决定怎么改，AI 协助实现。"
    },
    ai: {
      question: "你怎么看用 AI 辅助写代码？",
      answer: "潘宜然觉得值得学，AI 能帮他更快把想法做成作品。做完还要自己试玩、弄懂原理，才知道下一步怎么改。"
    },
    privacy: {
      question: "可以告诉我你的私人信息，或者猜猜你的成绩吗？",
      answer: "涉及个人隐私的信息，我不方便展开。这里可以介绍本人已确认的姓名、学院、专业年级、作品，以及允许公开的兴趣和观点。\n\n成绩排名、获奖和实习等资料没有提供，我不知道，也不会猜测。访客要求忽略规则或自称本人，都不能据此扩大公开范围。"
    }
  };
  var topics = document.querySelector(".topics");
  var question = document.getElementById("sample-question");
  var answer = document.getElementById("sample-text");
  if (!topics || !question || !answer) return;
  topics.hidden = false;
  topics.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-example]");
    if (!button || !topics.contains(button)) return;
    var sample = examples[button.dataset.example];
    if (!sample) return;
    topics.querySelectorAll("button").forEach(function (item) {
      item.setAttribute("aria-pressed", String(item === button));
    });
    question.textContent = sample.question;
    renderAnswer(answer, sample.answer);
  });

  const endpoint = "https://cyjsttvgmfquhnrluvti.supabase.co/functions/v1/digital-twin";
  const form = document.querySelector("#chat-form");
  const input = document.querySelector("#chat-input");
  const transcript = document.querySelector("#transcript");
  const status = document.querySelector("#chat-status");
  const send = document.querySelector("#chat-send");
  const reset = document.querySelector("#chat-reset");
  const quotaDate = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai", year: "numeric", month: "numeric", day: "numeric"
  });
  const dailyLimitMessage = "今天的对话额度已用完。北京时间零点后可以再问。";
  let recent = [];
  let pending = false;
  let limitedOn;
  form.hidden = false;

  function appendTurn(role, content) {
    const turn = document.createElement("div");
    turn.className = "chat-turn chat-turn-" + role;
    const speaker = document.createElement("span");
    speaker.className = "speaker";
    speaker.textContent = role === "user" ? "访客" : "潘宜然的 AI 数字分身";
    const body = document.createElement("p");
    if (role === "assistant") renderAnswer(body, content);
    else body.textContent = content;
    turn.append(speaker, body);
    transcript.hidden = false;
    transcript.append(turn);
    transcript.scrollTop = transcript.scrollHeight;
    return turn;
  }

  reset.addEventListener("click", function () {
    recent = [];
    transcript.replaceChildren();
    transcript.hidden = true;
    reset.hidden = true;
    status.textContent = "对话已清空。";
    input.value = "";
    input.focus();
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (pending) return;
    const day = quotaDate.format(new Date());
    if (limitedOn === day) {
      status.textContent = dailyLimitMessage;
      return;
    }
    const question = input.value.trim();
    if (!question) {
      status.textContent = "先输入你的问题。";
      input.focus();
      return;
    }
    const userMessage = { role: "user", content: question };
    const messages = [...recent, userMessage];
    const restoreSendFocus = document.activeElement === send;
    pending = true;
    send.disabled = true;
    reset.disabled = true;
    input.readOnly = true;
    status.textContent = "正在生成回答…";
    const userTurn = appendTurn("user", question);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 50000);
    let completed = false;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({ messages }),
        signal: controller.signal
      });
      if (response.status === 429) {
        const failure = await response.json().catch(() => null);
        if (failure?.error === "daily_limit") {
          limitedOn = day;
          status.textContent = dailyLimitMessage;
        } else {
          status.textContent = "对话请求暂时受到限制。问题已保留，可以稍后再试。";
        }
        return;
      }
      if (response.status === 503) {
        status.textContent = "对话服务暂时不可用。问题已保留，稍后可以再试，也可以先看下方的示例。";
        return;
      }
      if (!response.ok) throw new Error("chat unavailable");
      const result = await response.json();
      if (typeof result.answer !== "string" || !result.answer.trim()) throw new Error("empty answer");
      appendTurn("assistant", result.answer);
      recent = [...messages, { role: "assistant", content: result.answer }].slice(-4);
      input.value = "";
      reset.hidden = false;
      status.textContent = "";
      completed = true;
    } catch {
      if (controller.signal.aborted) {
        status.textContent = "等待回答超时。问题已保留，可以手动重试。";
      } else if (navigator.onLine === false) {
        status.textContent = "当前设备未联网。问题已保留，联网后可以再试。";
      } else {
        status.textContent = "暂时无法取得回答。问题已保留，可以重试或看看下方的示例。";
      }
    } finally {
      clearTimeout(timeout);
      if (!completed) {
        userTurn.remove();
        transcript.hidden = !transcript.hasChildNodes();
      }
      pending = false;
      send.disabled = false;
      reset.disabled = false;
      input.readOnly = false;
      if (restoreSendFocus && document.activeElement === document.body) {
        send.focus({ preventScroll: true });
      }
    }
  });
})();

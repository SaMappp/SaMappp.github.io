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
      question: "主页上有哪些作品？你和 AI 分别做了什么？",
      answer: "主页有五件可以直接打开的作品：" + workNames.join("、") + "。\n\n潘宜然负责提出想法、设计、试玩和判断，AI 协助具体实现。\n\n间歇泉的完整场景用 WebGPU 在显卡上绘制实时三维水面和喷发。设备跑不动时，打开作品页就可以试轻量喷发。"
    },
    ai: {
      question: "你怎么看用 AI 辅助写代码？",
      answer: "我会根据潘宜然确认的观点回答。他觉得 AI 辅助编程值得学，它能更快把想法做成作品。\n\n做完还要自己试玩、发现问题、理解核心原理，才能判断下一步该怎么改。"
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
  let recent = [];
  let pending = false;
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
    const question = input.value.trim();
    if (!question) {
      status.textContent = "先输入你的问题。";
      input.focus();
      return;
    }
    const userMessage = { role: "user", content: question };
    const messages = [...recent, userMessage];
    pending = true;
    send.disabled = true;
    reset.disabled = true;
    input.readOnly = true;
    status.textContent = "正在生成回答…";
    const userTurn = appendTurn("user", question);
    let completed = false;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({ messages }),
        signal: AbortSignal.timeout(50000)
      });
      if (response.status === 429) {
        status.textContent = "今天的对话额度已用完。北京时间零点后可以再问。";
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
      status.textContent = "暂时无法取得回答。问题已保留，可以重试或看看下方的示例。";
    } finally {
      if (!completed) {
        userTurn.remove();
        transcript.hidden = !transcript.hasChildNodes();
      }
      pending = false;
      send.disabled = false;
      reset.disabled = false;
      input.readOnly = false;
    }
  });
})();

"use strict";
(function () {
  var examples = {
    identity: {
      question: "可以介绍一下你吗？",
      answer: "你好，我是潘宜然的 AI 数字分身。潘宜然是天津大学香港理工大学深圳未来技术学院计算机科学与技术专业的 2026 级大一学生，正在学习计算机基础知识，热爱计算机和新技术，也喜欢二次元、动漫和游戏。"
    },
    works: {
      question: "主页上有哪些作品？你和 AI 分别做了什么？",
      links: [
        ["鹈鹕骑自行车", "../works/pelican-bicycle.html"],
        ["恐龙快跑 · DINO PRO", "../works/dino-pro/"],
        ["双层果冻章鱼", "../works/octopus-jelly/"],
        ["果冻别墅", "../works/jelly-villa/"],
        ["间歇泉果冻", "../works/geyser-jelly/"]
      ],
      answer: "我在分身里介绍的是潘宜然的作品。他负责提出想法、设计、试玩和判断，AI 协助具体实现。\n\n间歇泉的完整场景用 WebGPU 在显卡上绘制实时三维水面和喷发。设备跑不动时，打开作品页就可以试轻量喷发。"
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
    answer.replaceChildren();
    if (sample.links) {
      answer.append("主页有五件可以直接打开的作品：");
      sample.links.forEach(function ([title, url], index) {
        if (index > 0) answer.append("、");
        var link = document.createElement("a");
        link.href = url;
        link.textContent = title;
        answer.append(link);
      });
      answer.append("。\n\n");
    }
    answer.append(sample.answer);
  });
})();

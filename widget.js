/* Chat bubble. Add to any page:
   <script src="https://YOUR-CHATBOT-ADDRESS/widget.js"></script> */
(function () {
  "use strict";
  var api = new URL("/chat", document.currentScript.src).href;
  var history = [];

  function start() {
    var host = document.createElement("div");
    document.body.appendChild(host);
    // Shadow DOM keeps your site's CSS and the widget's CSS apart
    var root = host.attachShadow({ mode: "open" });
    root.innerHTML =
      "<style>" +
      "*{box-sizing:border-box;font-family:system-ui,sans-serif}" +
      "#open{position:fixed;right:16px;bottom:16px;z-index:2147483647;border:0;border-radius:28px;padding:14px 20px;background:#111111;color:#fff;font-size:15px;cursor:pointer}" +
      "#box{position:fixed;right:16px;bottom:76px;z-index:2147483647;width:min(360px,calc(100vw - 32px));height:min(500px,calc(100vh - 100px));display:flex;flex-direction:column;background:#fff;color:#111;border:1px solid #d1d5db;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);overflow:hidden}" +
      "#box[hidden]{display:none}" +
      "#head{background:#111111;color:#fff;padding:12px 16px;font-weight:600}" +
      "#log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}" +
      ".m{padding:8px 12px;border-radius:10px;max-width:85%;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.45}" +
      ".user{align-self:flex-end;background:#e5e5e5}.bot{align-self:flex-start;background:#f3f4f6}" +
      ".m a{display:block;font-size:12px;color:#111111;margin-top:4px}" +
      "form{display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb}" +
      "input{flex:1;min-width:0;padding:10px;border:1px solid #d1d5db;border-radius:8px;font-size:16px}" +
      "form button{border:0;border-radius:8px;padding:0 14px;background:#111111;color:#fff;cursor:pointer}" +
      "button:disabled{opacity:.5}" +
      "</style>" +
      "<div id='box' hidden role='dialog' aria-label='Chat'>" +
      "<div id='head'>Ask us anything</div><div id='log' aria-live='polite'></div>" +
      "<form><input maxlength='1000' placeholder='Type your question' aria-label='Your question'><button>Send</button></form>" +
      "</div><button id='open' aria-expanded='false'>Chat with us</button>";

    var box = root.getElementById("box"), log = root.getElementById("log");
    var toggle = root.getElementById("open");
    var form = root.querySelector("form"), input = root.querySelector("input");
    var send = form.querySelector("button");

    // textContent only: replies are never treated as HTML
    function add(who, text, sources) {
      var bubble = document.createElement("div");
      bubble.className = "m " + who;
      bubble.textContent = text;
      (sources || []).forEach(function (url) {
        if (!/^https?:\/\//.test(url)) return;
        var link = document.createElement("a");
        link.href = url;
        link.textContent = "Read more: " + (new URL(url).pathname.replace(/\/$/, "") || "home page");
        bubble.appendChild(link);
      });
      log.appendChild(bubble);
      log.scrollTop = log.scrollHeight;
      return bubble;
    }

    add("bot", "Hi! How can I help you?");
    toggle.onclick = function () {
      box.hidden = !box.hidden;
      toggle.setAttribute("aria-expanded", String(!box.hidden));
      if (!box.hidden) input.focus();
    };

    form.onsubmit = function (event) {
      event.preventDefault();
      var question = input.value.trim();
      if (!question || send.disabled) return;
      input.value = "";
      send.disabled = true;
      add("user", question);
      history.push({ role: "user", content: question });
      var waiting = add("bot", "Typing...");
      fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-9) })
      })
        .then(function (r) {
          return r.json().then(function (data) {
            if (!r.ok) throw new Error(data.error);
            return data;
          });
        })
        .then(function (data) {
          waiting.remove();
          add("bot", data.reply, data.sources);
          history.push({ role: "assistant", content: data.reply });
        })
        .catch(function (error) {
          waiting.remove();
          history.pop();
          input.value = question;
          add("bot", error.message && error.name === "Error" ? error.message : "Connection problem. Please try again.");
        })
        .then(function () { send.disabled = false; });
    };
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();

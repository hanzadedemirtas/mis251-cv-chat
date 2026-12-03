(function () {
  const MAX_CHARS = 1000;
  const WELCOME_TEXT =
    "Hi! I'm Hanzade's Resume Assistant. Ask me anything about her education at Boğaziçi University, coursework, projects, or technical skills.";

  const printCvBtn = document.getElementById("printCvBtn");
  const chatResetBtn = document.getElementById("chatResetBtn");
  const chatMessages = document.getElementById("chatMessages");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const chatSendBtn = document.getElementById("chatSendBtn");
  const charCounter = document.getElementById("charCounter");
  const suggestionButtons = document.querySelectorAll(".suggestion-chip");

  let history = [];
  let isSending = false;

  function updateCharCounter() {
    const len = chatInput.value.length;
    charCounter.textContent = `${len}/${MAX_CHARS}`;
    charCounter.classList.toggle("is-near-limit", len >= 850 && len < MAX_CHARS);
    charCounter.classList.toggle("is-at-limit", len >= MAX_CHARS);
  }

  function renderFormattedText(container, text) {
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(
          document.createTextNode(text.slice(lastIndex, match.index))
        );
      }

      const token = match[0];
      if (token.startsWith("**") && token.endsWith("**")) {
        const strong = document.createElement("strong");
        strong.textContent = token.slice(2, -2);
        container.appendChild(strong);
      } else if (token.startsWith("`") && token.endsWith("`")) {
        const code = document.createElement("code");
        code.textContent = token.slice(1, -1);
        container.appendChild(code);
      }
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      container.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function appendMessage(role, text, isError = false) {
    const bubble = document.createElement("div");
    bubble.className = `msg ${
      isError ? "msg-error" : role === "user" ? "msg-user" : "msg-bot"
    }`;
    if (role === "user" || isError) {
      bubble.textContent = text;
    } else {
      renderFormattedText(bubble, text);
    }
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return bubble;
  }

  function appendTypingIndicator() {
    const bubble = document.createElement("div");
    bubble.className = "msg msg-bot";
    bubble.setAttribute("aria-label", "Assistant is typing");

    const dots = document.createElement("span");
    dots.className = "typing-dots";
    for (let i = 0; i < 3; i += 1) {
      dots.appendChild(document.createElement("span"));
    }

    bubble.appendChild(dots);
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return bubble;
  }

  function resetConversation() {
    history = [];
    chatMessages.innerHTML = "";
    appendMessage("model", WELCOME_TEXT);
  }

  async function sendMessage(rawText) {
    const message = rawText.trim();
    if (!message || isSending) return;

    isSending = true;
    chatSendBtn.disabled = true;
    chatInput.value = "";
    updateCharCounter();

    appendMessage("user", message);
    const typingBubble = appendTypingIndicator();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });

      const data = await res.json().catch(() => ({}));
      typingBubble.remove();

      if (!res.ok || !data.reply) {
        appendMessage(
          "model",
          data.error || "Sorry, something went wrong. Please try again.",
          true
        );
      } else {
        appendMessage("model", data.reply);
        history.push({ role: "user", text: message });
        history.push({ role: "model", text: data.reply });
        if (history.length > 10) {
          history = history.slice(-10);
        }
      }
    } catch (_err) {
      typingBubble.remove();
      appendMessage(
        "model",
        "Network error while contacting the server. Please try again.",
        true
      );
    } finally {
      isSending = false;
      chatSendBtn.disabled = false;
      chatInput.focus();
    }
  }

  if (printCvBtn) {
    printCvBtn.addEventListener("click", () => window.print());
  }

  chatResetBtn.addEventListener("click", resetConversation);

  suggestionButtons.forEach((chip) => {
    chip.addEventListener("click", () => {
      const q = chip.getAttribute("data-question");
      if (q) {
        sendMessage(q);
      }
    });
  });

  chatInput.addEventListener("input", updateCharCounter);

  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(chatInput.value);
    }
  });

  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(chatInput.value);
  });

  updateCharCounter();
  resetConversation();
})();

	const tabs = document.querySelectorAll('[data-tab-target]')
	const tabContents = document.querySelectorAll('[data-tab-content]')
	
	tabs.forEach(tab => {
		tab.addEventListener('click', () => {
			const target = document.querySelector
			(tab.dataset.tabTarget)
			tabContents.forEach(tabContent => {
				tabContent.classList.remove('active')
			})
			tabs.forEach(tab => {
				tab.classList.remove('active')
			})
			tab.classList.add('active')
			target.classList.add('active')
		})
	})

	const coverToggle = document.querySelector('#coverToggle');
const coverLabel = document.querySelector('#switchLabel');
const coverIcon = document.querySelector('#switchIcon');

coverToggle.addEventListener('click', () => {
    const isOpen = document.body.classList.toggle('cover-open');

    coverLabel.textContent = isOpen ? 'CLOSE' : 'OPEN';
    coverIcon.textContent = isOpen ? '♥' : '♡';

    coverToggle.setAttribute('aria-expanded', isOpen);
});

// MOCHI FOX + AI CHAT
const foxToggle = document.querySelector("#foxToggle");
const foxChat = document.querySelector("#foxChat");
const foxClose = document.querySelector("#foxClose");
const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#chatInput");
const chatMessages = document.querySelector("#chatMessages");
const chatSend = document.querySelector("#chatSend");

let chatHistory = [];
let chatBusy = false;

function toggleFoxChat(show) {
    foxChat.hidden = !show;
    foxToggle.setAttribute("aria-expanded", String(show));

    if (show) {
        chatInput.focus();
    }
}

foxToggle.addEventListener("click", () => {
    toggleFoxChat(foxChat.hidden);
});

foxClose.addEventListener("click", () => {
    toggleFoxChat(false);
});

function addChatMessage(message, className) {
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${className}`;
    bubble.textContent = message;

    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return bubble;
}

chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = chatInput.value.trim();

    if (!message || chatBusy) return;

    chatBusy = true;
    chatSend.disabled = true;
    chatInput.disabled = true;

    addChatMessage(message, "user-reply");
    chatInput.value = "";

    chatHistory.push({
        role: "user",
        content: message
    });

    // Keep recent messages so the conversation has context.
    chatHistory = chatHistory.slice(-12);

    const typing = addChatMessage(
        "Mochi is typing... ♡",
        "fox-reply"
    );

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messages: chatHistory
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Chat request failed.");
        }

        typing.remove();

        const reply = data.content || "Oopsie, I got no reply 😭";
        addChatMessage(reply, "fox-reply");

        chatHistory.push({
            role: "assistant",
            content: reply
        });

        chatHistory = chatHistory.slice(-12);

    } catch (error) {
        typing.textContent = error instanceof Error &&
            error.message.includes("OPENAI_API_KEY")
            ? "Mochi needs OPENAI_API_KEY in Replit Secrets before replying ♡"
            : "Aww, I couldn't connect right now. Check the server and try again! ♡";

        console.error("Mochi chat error:", error);

        // Remove the failed user message from conversation history.
        chatHistory.pop();

    } finally {
        chatBusy = false;
        chatSend.disabled = false;
        chatInput.disabled = false;
        chatInput.focus();
    }
});

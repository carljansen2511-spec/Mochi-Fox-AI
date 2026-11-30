document.addEventListener("DOMContentLoaded", () => {
    // ========================================
    // 1. TAB NAVIGATION
    // ========================================

    const tabs = [...document.querySelectorAll(".tab[data-tab-target]")];
    const tabContents = document.querySelectorAll("[data-tab-content]");
    const tabNavigation = document.querySelector(".tab-navigation");
    const signboard = document.querySelector("#tabSignboard");
    const tabHeartIndicator = document.querySelector("#tabHeartIndicator");
    const tabRibbonIndicator = document.querySelector("#tabRibbonIndicator");
    const tabGarden = document.querySelector("#tabGarden");
    const pawTrail = document.querySelector("#tabPawTrail");
    const secretMessage = document.querySelector("#tabSecretMessage");
    const loveMeter = document.querySelector(".nav-love-meter");
    const loveMeterFill = document.querySelector("#loveMeterFill");
    const loveMeterCount = document.querySelector("#loveMeterCount");
    const heartCollection = document.querySelector("#heartCollection");
    const mailboxToggle = document.querySelector("#mailboxToggle");
    const mailboxLetters = document.querySelector("#mailboxLetters");
    const mailboxClose = document.querySelector("#mailboxClose");
    const mailboxMessage = document.querySelector("#mailboxMessage");
    const memoryCharm = document.querySelector("#memoryCharm");
    const navSkyDecor = document.querySelector("#navSkyDecor");
    const navWeather = document.querySelector("#navWeather");
    const visitedTabs = new Set();
    const collectedHearts = new Set();
    const flowerByTab = {
        home: "🌷",
        about: "🌼",
        memory: "🌸",
        confession: "🌺"
    };
    const secretNotes = [
        "Mochi saved a little surprise for you ♡",
        "There's something special on this page ✨",
        "A tiny reminder: you are loved 💗",
        "Mochi left paw prints just for you 🐾"
    ];
    const letters = [
        "You make every page a little brighter ♡",
        "I hope something lovely happens for you today 🌷",
        "If you need a reminder: you are so very special 💌",
        "Mochi says you deserve a cozy little break 🐾"
    ];
    let pawTrailTimer;
    let secretMessageTimer;

    function moveTabIndicators(tab) {
        if (!signboard || !tabHeartIndicator || !tabRibbonIndicator || !tab) return;

        const boardRect = signboard.getBoundingClientRect();
        const tabRect = tab.getBoundingClientRect();
        const left = tabRect.left - boardRect.left;
        const top = tabRect.top - boardRect.top;

        tabHeartIndicator.style.left = `${left + tabRect.width / 2}px`;
        tabHeartIndicator.style.top = `${top - 21}px`;
        tabRibbonIndicator.style.left = `${left + 8}px`;
        tabRibbonIndicator.style.top = `${top + tabRect.height + 4}px`;
        tabRibbonIndicator.style.width = `${Math.max(20, tabRect.width - 16)}px`;
    }

    function showPawTrail() {
        if (!pawTrail) return;

        pawTrail.replaceChildren();
        ["🐾", "🐾", "🐾"].forEach((paw, index) => {
            const print = document.createElement("span");
            print.className = "paw-print";
            print.textContent = paw;
            print.style.left = `${28 + index * 22}%`;
            print.style.animationDelay = `${index * 100}ms`;
            pawTrail.appendChild(print);
        });

        window.clearTimeout(pawTrailTimer);
        pawTrailTimer = window.setTimeout(() => pawTrail.replaceChildren(), 1500);
    }

    function updateExploration(tab) {
        const tabName = tab.dataset.tabTarget.slice(1);
        if (visitedTabs.has(tabName)) return;

        visitedTabs.add(tabName);
        if (tabGarden) {
            const flower = document.createElement("span");
            flower.className = "garden-flower";
            flower.textContent = flowerByTab[tabName] || "🌷";
            flower.setAttribute("aria-label", `${tabName} flower`);
            tabGarden.appendChild(flower);
        }

        const count = visitedTabs.size;
        if (loveMeter) loveMeter.setAttribute("aria-valuenow", String(count));
        if (loveMeterFill) loveMeterFill.style.width = `${count * 25}%`;
        if (loveMeterCount) loveMeterCount.textContent = `${count}/4`;
    }

    function showSecretMessage(message) {
        if (!secretMessage) return;

        secretMessage.textContent = message;
        secretMessage.hidden = false;
        window.clearTimeout(secretMessageTimer);
        secretMessageTimer = window.setTimeout(() => {
            secretMessage.hidden = true;
        }, 4200);
    }

    function activateTab(tab, showEffects = true) {
        const target = document.querySelector(tab.dataset.tabTarget);
        if (!target) return;

        const changed = !tab.classList.contains("active");
        tabs.forEach(item => {
            const active = item === tab;
            item.classList.toggle("active", active);
            item.setAttribute("aria-selected", String(active));
            item.tabIndex = active ? 0 : -1;
        });
        tabContents.forEach(item => {
            const active = item === target;
            item.classList.toggle("active", active);
            item.hidden = !active;
        });

        moveTabIndicators(tab);
        if (changed && showEffects) {
            updateExploration(tab);
            showPawTrail();
            if (Math.random() < 0.55) {
                showSecretMessage(secretNotes[Math.floor(Math.random() * secretNotes.length)]);
            }
        }
    }

    tabs.forEach(tab => {
        tab.addEventListener("click", () => activateTab(tab));
        tab.addEventListener("keydown", event => {
            const index = tabs.indexOf(tab);
            let nextIndex;
            if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                nextIndex = (index + 1) % tabs.length;
            } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                nextIndex = (index - 1 + tabs.length) % tabs.length;
            } else if (event.key === "Home") {
                nextIndex = 0;
            } else if (event.key === "End") {
                nextIndex = tabs.length - 1;
            } else {
                return;
            }

            event.preventDefault();
            tabs[nextIndex].focus();
            activateTab(tabs[nextIndex]);
        });
    });

    document.querySelectorAll("[data-heart-tab]").forEach(button => {
        button.addEventListener("click", event => {
            event.stopPropagation();
            const heartTab = button.dataset.heartTab;
            if (collectedHearts.has(heartTab)) return;

            collectedHearts.add(heartTab);
            button.classList.add("is-collected");
            button.setAttribute("aria-pressed", "true");
            button.setAttribute("aria-label", `Collected the ${heartTab} heart`);
            button.textContent = "♥";
            if (heartCollection) heartCollection.textContent = String(collectedHearts.size);
            showSecretMessage("A little heart for your collection! ❤️");
        });
    });

    if (mailboxToggle && mailboxLetters && mailboxMessage) {
        mailboxToggle.addEventListener("click", () => {
            const opening = mailboxLetters.hidden;
            mailboxLetters.hidden = !opening;
            mailboxToggle.setAttribute("aria-expanded", String(opening));
            if (opening) {
                mailboxMessage.textContent =
                    letters[Math.floor(Math.random() * letters.length)];
            }
        });
    }

    if (mailboxClose && mailboxLetters && mailboxToggle) {
        mailboxClose.addEventListener("click", () => {
            mailboxLetters.hidden = true;
            mailboxToggle.setAttribute("aria-expanded", "false");
            mailboxToggle.focus();
        });
    }

    if (memoryCharm) {
        memoryCharm.addEventListener("click", () => {
            const memoriesTab = tabs.find(tab => tab.dataset.tabTarget === "#memory");
            if (memoriesTab) memoriesTab.click();
        });
    }

    function updateTimeOfDay() {
        if (!tabNavigation || !navSkyDecor) return;

        const hour = new Date().getHours();
        if (hour >= 6 && hour < 17) {
            tabNavigation.dataset.timeOfDay = "day";
            navSkyDecor.textContent = "☁️";
        } else if (hour >= 17 && hour < 20) {
            tabNavigation.dataset.timeOfDay = "sunset";
            navSkyDecor.textContent = "🌤️";
        } else {
            tabNavigation.dataset.timeOfDay = "night";
            navSkyDecor.textContent = "🌙";
        }
    }

    if (navWeather) {
        const weatherDecorations = ["✨", "☁️", "🌈", "⭐"];
        window.setInterval(() => {
            navWeather.textContent =
                weatherDecorations[Math.floor(Math.random() * weatherDecorations.length)];
        }, 24000);
    }

    updateTimeOfDay();
    window.setInterval(updateTimeOfDay, 60000);
    window.addEventListener("resize", () => {
        const activeTab = tabs.find(tab => tab.classList.contains("active"));
        if (activeTab) moveTabIndicators(activeTab);
    });

    const initialTab = tabs.find(tab => tab.classList.contains("active")) || tabs[0];
    if (initialTab) {
        updateExploration(initialTab);
        moveTabIndicators(initialTab);
    }


    // ========================================
    // 2. COVER SWITCH
    // ========================================

    const coverToggle = document.querySelector("#coverToggle");
    const switchLabel = document.querySelector("#switchLabel");
    const switchIcon = document.querySelector("#switchIcon");

    function updateCoverSwitch() {
        const isOpen = document.body.classList.contains("cover-open");

        if (switchLabel) {
            switchLabel.textContent = isOpen ? "CLOSE" : "OPEN";
        }

        if (switchIcon) {
            switchIcon.textContent = isOpen ? "♥" : "♡";
        }

        if (coverToggle) {
            coverToggle.setAttribute("aria-expanded", String(isOpen));
        }
    }

    if (coverToggle) {
        coverToggle.addEventListener("click", () => {
            document.body.classList.toggle("cover-open");
            updateCoverSwitch();
        });

        updateCoverSwitch();
    }


    // ========================================
    // 3. MOCHI FOX CHAT
    // ========================================

    const foxToggle = document.querySelector("#foxToggle");
    const foxChat = document.querySelector("#foxChat");
    const foxClose = document.querySelector("#foxClose");
    const chatForm = document.querySelector("#chatForm");
    const chatInput = document.querySelector("#chatInput");
    const chatMessages = document.querySelector("#chatMessages");
    const chatSend = document.querySelector("#chatSend");

    const CHAT_API =
        "https://mochi-fox-api.carljansen2511.workers.dev";

    let chatHistory = [];
    let isChatLoading = false;
    function addChatMessage(message, sender = "assistant") {
    if (!chatMessages) return null;

    const messageElement = document.createElement("div");

    messageElement.classList.add("chat-bubble");

    if (sender === "user") {
        messageElement.classList.add("user-message");
    } else {
        messageElement.classList.add("fox-reply");
    }

    messageElement.textContent = message;
    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageElement;
}


    function openFoxChat() {
    if (!foxChat || !foxToggle) return;

    foxChat.hidden = false;
    foxChat.classList.add("open");


    // Keep the chat at its fixed original position.
    foxChat.style.position = "fixed";
    foxChat.style.left = "auto";
    foxChat.style.right = "100px";
    foxChat.style.top = "auto";
    foxChat.style.bottom = "18px";
    foxChat.style.transform = "none";

    if (chatInput) {
        chatInput.focus();
    }
}

    function closeFoxChat() {
        if (!foxChat) return;

        foxChat.classList.remove("open");
        foxChat.hidden = true;
    }

    if (foxClose) {
        foxClose.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            closeFoxChat();
        });
    }

    if (foxToggle) {
        foxToggle.addEventListener("click", (e) => {
            if (foxToggle.dataset.justDragged === "true") {
                e.preventDefault();
                delete foxToggle.dataset.justDragged;
                return;
            }

            if (!foxChat) return;

            if (foxChat.hidden) {
                openFoxChat();
            } else {
                closeFoxChat();
            }
        });
    }

    async function sendChatMessage(message) {
        if (isChatLoading || !message.trim()) return;

        isChatLoading = true;

        if (chatSend) chatSend.disabled = true;
        if (chatInput) chatInput.disabled = true;

        addChatMessage(message, "user");
        chatHistory.push({
            role: "user",
            content: message
        });

        const loadingMessage = addChatMessage("Mochi is thinking...");

        try {
        const response = await fetch("https://mochi-fox-api.carljansen2511.workers.dev",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    messages: chatHistory
                })
            });

            if (!response.ok) {
                throw new Error(`Chat request failed: ${response.status}`);
            }

            const data = await response.json();

            if (loadingMessage) loadingMessage.remove();

            const reply =
                data.reply || "Ehehe... I don't know what to say! ♡";

            addChatMessage(reply);

            chatHistory.push({
                role: "assistant",
                content: reply
            });

        } catch (error) {
            console.error("Mochi chat error:", error);

            if (loadingMessage) loadingMessage.remove();

            addChatMessage(
                "Nyaa... I can't connect right now. Try again in a little bit! ♡"
            );

            // Remove the failed user message from the conversation history.
            chatHistory.pop();

        } finally {
            isChatLoading = false;

            if (chatSend) chatSend.disabled = false;

            if (chatInput) {
                chatInput.disabled = false;
                chatInput.focus();
            }
        }
    }

    if (chatForm) {
        chatForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!chatInput) return;

            const message = chatInput.value.trim();

            if (!message || isChatLoading) return;

            chatInput.value = "";
            await sendChatMessage(message);
        });
    }


    // ========================================
    // 4. MOCHI RANDOM SPEECH
    // ========================================

    const randomBubble = document.querySelector("#mochiRandomBubble");

    const randomMessages = [
        "Hewwooo! ♡",
        "Don't forget to smile today!",
        "Mochi is here for you! 🎀",
        "Pat pat? 🙂",
        "You're doing great!",
        "Nyaa~ let's spend time together!",
        "Sending you a tiny hug! ♡",
        "Have you eaten yet?",
        "Psst... you're my favorite human!",
        "Boop! You have been blessed by Mochi!"
    ];

    let randomSpeechTimer = null;
    let randomHideTimer = null;

function positionRandomBubble() {
    if (!randomBubble || !foxWidget) return;

    const foxRect = foxWidget.getBoundingClientRect();

    randomBubble.style.position = "fixed";
    randomBubble.style.left = `${
        foxRect.left + foxRect.width / 2
    }px`;
    randomBubble.style.top = `${
        foxRect.top - randomBubble.offsetHeight - 10
    }px`;
    randomBubble.style.right = "auto";
    randomBubble.style.bottom = "auto";
    randomBubble.style.transform = "translateX(-50%)";
    randomBubble.style.zIndex = "10000";
}


    function showRandomSpeech() {
        if (!randomBubble) return;

        randomBubble.textContent =
            randomMessages[
                Math.floor(Math.random() * randomMessages.length)
                
            ];
    

        randomBubble.hidden = false;
        randomBubble.classList.remove("mochi-bubble-out");
        randomBubble.classList.add("show");

        clearTimeout(randomHideTimer);

        randomHideTimer = setTimeout(() => {
            randomBubble.classList.add("mochi-bubble-out");

            setTimeout(() => {
                randomBubble.classList.remove(
                    "show",
                    "mochi-bubble-out"
                );

                randomBubble.hidden = true;
            }, 350);

        }, 3500);
    }

    function scheduleRandomSpeech() {
        randomSpeechTimer = setTimeout(() => {
            showRandomSpeech();
            scheduleRandomSpeech();
        }, 9000 + Math.random() * 7000);
    }

    if (randomBubble) {
        randomSpeechTimer = setTimeout(() => {
            showRandomSpeech();
            scheduleRandomSpeech();
        }, 4000);
    }


    // ========================================
    // 5. MOCHI PET ACTIONS
    // ========================================

    const mochiWidget = document.querySelector(".fox-widget");
    const foxSprite = foxToggle?.querySelector(".pixel-fox");
    const petActionButtons = document.querySelectorAll(".pet-action");

    let mochiActionTimer = null;
    let mochiBubbleTimer = null;
    let mochiBubbleHideTimer = null;
    let savedSpriteStyles = null;

    const actions = {
        feedMochi: {
            animation: "mochi-feeding",
            message: "YAY FOOD!! NOM NOM! 🍗",
            duration: 2800
        },

        barkMochi: {
            animation: "mochi-barking",
            message: "WOOF! ...wait, I'm a fox! KYAA! 🦊",
            duration: 1800
        },

        musicMochi: {
            animation: "mochi-dancing",
            message: "Dance with meee! ♪",
            duration: 3000
        },

        petMochi: {
            animation: "mochi-petted",
            message: "Hehe~ that feels nice! ♡",
            duration: 2000
        }
    };


    // ----------------------------------------
    // Keep Mochi still during feeding
    // ----------------------------------------

    function lockMochiInPlace() {
        if (!foxToggle || !foxSprite || savedSpriteStyles) return;

        savedSpriteStyles = {
            buttonAnimation: foxToggle.style.animation,
            buttonTransform: foxToggle.style.transform,
            spriteAnimation: foxSprite.style.animation,
            spriteTransform: foxSprite.style.transform,
            spriteTranslate: foxSprite.style.translate
        };

        foxToggle.style.setProperty(
            "animation", "none", "important"
        );

        foxToggle.style.setProperty(
            "transform", "none", "important"
        );

        foxSprite.style.setProperty(
            "animation", "none", "important"
        );

        foxSprite.style.setProperty(
            "transform", "none", "important"
        );

        foxSprite.style.setProperty(
            "translate", "none", "important"
        );
    }

    function restoreMochiMovement() {
        if (!foxToggle || !foxSprite || !savedSpriteStyles) return;

        const previous = savedSpriteStyles;

        foxToggle.style.animation = previous.buttonAnimation;
        foxToggle.style.transform = previous.buttonTransform;

        foxSprite.style.animation = previous.spriteAnimation;
        foxSprite.style.transform = previous.spriteTransform;
        foxSprite.style.translate = previous.spriteTranslate;

        savedSpriteStyles = null;
    }


    // ----------------------------------------
    // Flying crumbs
    // ----------------------------------------

    function createFlyingCrumbs(chicken) {
    const rect = chicken.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0) {
        console.warn("Chicken has no visible position.");
        return;
    }

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const symbols = ["✦", "•", "▪", "✧", "·", "•", "✦"];

    symbols.forEach((symbol, i) => {
        const crumb = document.createElement("span");

        crumb.textContent = symbol;
        crumb.style.cssText = `
            position: fixed;
            left: ${centerX}px;
            top: ${centerY}px;
            z-index: 2147483647;
            display: block;
            color: #ff69a6;
            font-size: 18px;
            line-height: 1;
            pointer-events: none;
            opacity: 1;
            transform: translate(-50%, -50%);
        `;

        document.body.appendChild(crumb);

        const angle = (Math.PI * 2 * i) / symbols.length;
        const distance = 35 + Math.random() * 35;
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance - 20;

        const animation = crumb.animate(
            [
                {
                    transform: "translate(-50%, -50%) scale(1.2)",
                    opacity: 1
                },
                {
                    transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(0.2)`,
                    opacity: 0
                }
            ],
            {
                duration: 750,
                easing: "ease-out",
                fill: "forwards"
            }
        );

        animation.onfinish = () => crumb.remove();
    });

    console.log("Mochi crumbs launched!");
}
    // ----------------------------------------
    // Feed Mochi
    // ----------------------------------------

    function feedMochiAnimation() {
        if (!mochiWidget) return;

        const chicken = mochiWidget.querySelector("#mochiChicken");

        if (!chicken) {
            console.warn(
                "Chicken not found. Check that #mochiChicken exists in your HTML."
            );
            return;
        }

        clearTimeout(window.mochiFoodTimer);

        lockMochiInPlace();

        const eatSound = document.querySelector("#eatSound");

        if (eatSound) {
            eatSound.currentTime = 0;

            eatSound.play().catch((error) => {
                console.warn("Eating sound could not play:", error);
            });
        }

        // Use the chicken's CSS position inside Mochi's action layer.
        chicken.style.position = "absolute";
        chicken.style.left = "auto";
        chicken.style.top = "auto";
        chicken.style.right = "78px";
        chicken.style.bottom = "150px";
        chicken.style.transform = "none";
        chicken.style.zIndex = "70";
        chicken.style.visibility = "visible";
        chicken.style.opacity = "1";
        chicken.style.display = "block";

        chicken.classList.remove("mochi-chicken-bite");

        // Allow the browser to reset the bite animation.
        void chicken.offsetWidth;

        // IMPORTANT: create crumbs before the chicken is bitten.
        createFlyingCrumbs(chicken);

        chicken.classList.add("mochi-chicken-bite");

        window.mochiFoodTimer = setTimeout(() => {
            chicken.classList.remove("mochi-chicken-bite");
            chicken.style.display = "none";
        }, 400);
    }


    // ----------------------------------------
    // Action speech bubble
    // ----------------------------------------

    function showActionBubble(message) {
    if (!mochiWidget) return;

    let bubble = mochiWidget.querySelector("#mochiActionBubble");

    if (!bubble) {
        bubble = document.createElement("div");
        bubble.id = "mochiActionBubble";
        bubble.className =
            "mochi-random-bubble mochi-action-bubble";

        mochiWidget.appendChild(bubble);
    }

    clearTimeout(mochiBubbleTimer);
    clearTimeout(mochiBubbleHideTimer);

    bubble.classList.remove("mochi-bubble-out");
    bubble.textContent = message;
    bubble.hidden = false;

    // Position the action bubble above Mochi.
    const foxRect = mochiWidget.getBoundingClientRect();

    bubble.style.position = "fixed";
    bubble.style.left =
        `${foxRect.left + foxRect.width / 2}px`;
    bubble.style.top =
        `${foxRect.top - bubble.offsetHeight - 10}px`;
    bubble.style.right = "auto";
    bubble.style.bottom = "auto";
    bubble.style.transform = "translateX(-50%)";
    bubble.style.zIndex = "10000";
    bubble.style.pointerEvents = "none";

    mochiBubbleTimer = setTimeout(() => {
        bubble.classList.add("mochi-bubble-out");

        mochiBubbleHideTimer = setTimeout(() => {
            bubble.hidden = true;
            bubble.classList.remove("mochi-bubble-out");
        }, 350);
    }, 2200);
}


    // ----------------------------------------
    // Connect all four pet buttons
    // ----------------------------------------

    petActionButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const actionName = button.dataset.action || button.id;
            const action = actions[actionName];

            if (!action) {
                console.warn("Unknown Mochi action:", actionName);
                return;
            }

            clearTimeout(mochiActionTimer);
            clearTimeout(window.mochiFoodTimer);

            // Remove previous actions before starting a new one.
            if (mochiWidget) {
                mochiWidget.classList.remove(
                    "mochi-eating",
                    "mochi-barking",
                    "mochi-dancing",
                    "mochi-petted",
                    "mochi-feeding"
                );
            }

            // Restore movement if the previous action was feeding.
            restoreMochiMovement();

            // Reset the chicken for the next feeding.
            const chicken = mochiWidget?.querySelector("#mochiChicken");

            if (chicken) {
                chicken.classList.remove("mochi-chicken-bite");
                chicken.style.display = "none";
                chicken.style.opacity = "1";
            }

            petActionButtons.forEach((item) => {
                item.classList.remove("clicked");
            });

            button.classList.add("clicked");

            if (mochiWidget) {
                void mochiWidget.offsetWidth;
                mochiWidget.classList.add(action.animation);
            }

            if (actionName === "feedMochi") {
                feedMochiAnimation();
            }

            showActionBubble(action.message);

            mochiActionTimer = setTimeout(() => {
                if (mochiWidget) {
                    mochiWidget.classList.remove(action.animation);
                }

                if (actionName === "feedMochi") {
                    restoreMochiMovement();

                    if (chicken) {
                        chicken.classList.remove("mochi-chicken-bite");
                        chicken.style.display = "none";
                        chicken.style.opacity = "1";
                    }
                }

                button.classList.remove("clicked");

            }, action.duration);
        });
    });


    // ========================================
    // 6. STARTUP CHECK
    // ========================================

    console.log("Mochi website JavaScript loaded! ♡");
    console.log("Tabs found:", tabs.length);
    console.log("Pet action buttons found:", petActionButtons.length);
    console.log("Mochi pet buttons found:", petActionButtons.length);

// 7. DRAG MOCHI — MOVE THE WHOLE WIDGET
const foxWidget = document.querySelector(".fox-widget");
if (foxWidget) {
    foxWidget.style.position = "fixed";
    foxWidget.style.right = "70px";
    foxWidget.style.left = "auto";
    foxWidget.style.bottom = "250px";
    foxWidget.style.top = "auto";
    foxWidget.style.transform = "none";
}

if (foxWidget && foxToggle) {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;

    foxToggle.style.touchAction = "none";

    foxToggle.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;

        const rect = foxWidget.getBoundingClientRect();

        startX = e.clientX;
        startY = e.clientY;
        startLeft = rect.left;
        startTop = rect.top;
        moved = false;
        dragging = true;

        foxToggle.setPointerCapture(e.pointerId);
    });

    foxToggle.addEventListener("pointermove", (e) => {
        if (!dragging) return;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && !moved) return;

        moved = true;

        const rect = foxWidget.getBoundingClientRect();

        foxWidget.style.position = "fixed";
foxWidget.style.right = "auto";
foxWidget.style.bottom = "auto";
foxWidget.style.transform = "none";

const newLeft = Math.max(
    0,
    Math.min(startLeft + dx, window.innerWidth - rect.width)
);

const newTop = Math.max(
    0,
    Math.min(startTop + dy, window.innerHeight - rect.height)
);

foxWidget.style.left = `${newLeft}px`;
foxWidget.style.top = `${newTop}px`;

positionRandomBubble();

const actionBubble = document.querySelector("#mochiActionBubble");

if (actionBubble && !actionBubble.hidden) {
    const rect = foxWidget.getBoundingClientRect();

    actionBubble.style.left =
        `${rect.left + rect.width / 2}px`;

    actionBubble.style.top =
        `${rect.top - actionBubble.offsetHeight - 10}px`;

    actionBubble.style.right = "auto";
    actionBubble.style.bottom = "auto";
    actionBubble.style.transform = "translateX(-50%)";
}

    });

    foxToggle.addEventListener("pointerup", () => {
        dragging = false;

        if (moved) {
            foxToggle.dataset.justDragged = "true";
        }
    });

    foxToggle.addEventListener("pointercancel", () => {
        dragging = false;
    });
}

const barkButton = document.querySelector("#barkMochi");
const barkSound = document.querySelector("#barkSound");

if (barkButton && barkSound) {
    barkButton.addEventListener("click", () => {
        barkSound.currentTime = 0;
        barkSound.play().catch(error => {
            console.error("Bark sound failed:", error);
        });
    });
}

const petButton = document.querySelector("#petMochi");
const petEmoji = document.querySelector("#mochiPatHand");

if (petButton && petEmoji) {
    petButton.addEventListener("click", () => {
        petEmoji.style.display = "inline-block";

        setTimeout(() => {
            petEmoji.style.display = "none";
        }, 2000);
    });
}

/* ===== MOCHI MUSIC ROOM ===== */

(() => {
    const room = document.querySelector("#mochiMusicRoom");
    const closeButton = document.querySelector("#closeMusicRoom");
    const miniActions = document.querySelector("#musicMiniActions");
    const expandButton = document.querySelector("#expandMusicRoom");
    const stopBackgroundButton = document.querySelector("#stopBackgroundMusic");
    const musicButton = document.querySelector("#musicMochi");
    const videoContainer = document.querySelector("#musicVideo");
    const fallbackMessage = document.querySelector("#musicFallback");
    const fallbackLink = document.querySelector("#musicFallbackLink");
    const emptyMessage = document.querySelector("#musicEmpty");
    const offlineMessage = document.querySelector("#musicOffline");
    const playlistElement = document.querySelector("#musicPlaylist");
    const titleElement = document.querySelector("#musicSongTitle");
    const artistElement = document.querySelector("#musicSongArtist");
    const statusElement = document.querySelector("#musicStatus");
    const countElement = document.querySelector("#musicSongCount");
    const playPauseButton = document.querySelector("#musicPlayPause");
    const previousButton = document.querySelector("#musicPrevious");
    const nextButton = document.querySelector("#musicNext");

    if (
        !room || !musicButton || !closeButton ||
        !miniActions || !expandButton || !stopBackgroundButton ||
        !videoContainer || !playlistElement ||
        !fallbackMessage || !fallbackLink
    ) {
        console.warn("Mochi Music Room: missing HTML element.");
        return;
    }

    /*
      ADD YOUR SELECTED YOUTUBE SONGS HERE.

      Use the video ID from a YouTube URL.
      Example URL format: https://www.youtube.com/watch?v=VIDEO_ID

      Add YouTube video IDs here; visitors stream these embeds from YouTube.
    */
    const songs = [
        { title: "Always", artist: "Daniel Caesar", videoId: "pKFd12id5oQ" },
        { title: "Who Knows", artist: "Daniel Caesar", videoId: "glscfhJyZHo" },
        { title: "Best Part", artist: "Daniel Caesar ft. H.E.R.", videoId: "vBy7FaapGRo" },
        { title: "Get You", artist: "Daniel Caesar ft. Kali Uchis", videoId: "uQFVqltOXRg" },
        { title: "Superpowers", artist: "Daniel Caesar", videoId: "rScwLoES2bM" },
        { title: "Japanese Denim", artist: "Daniel Caesar", videoId: "FG2PgVl0Nlc" },
        { title: "Hold Me Down", artist: "Daniel Caesar", videoId: "RVARCSdZ1oE" },
        { title: "Loose", artist: "Daniel Caesar", videoId: "Eakt1tkxIXc" },
        { title: "Who Hurt You? (Lyrics)", artist: "Daniel Caesar — Groove Music", videoId: "b4QWOqJHOBw" },
        { title: "CYANIDE", artist: "Daniel Caesar", videoId: "WkLBy-XDcmc" },
        { title: "We Find Love", artist: "Daniel Caesar", videoId: "vD0IRYHwuY0" },
        { title: "Blessed", artist: "Daniel Caesar", videoId: "RntGmusZkcE" },
        { title: "Valentina", artist: "Daniel Caesar", videoId: "Xc2D5NWzsfc" },
        { title: "Do You Like Me?", artist: "Daniel Caesar", videoId: "I-HnlgUPHtE" },
        { title: "Streetcar", artist: "Daniel Caesar", videoId: "jY0EVBvwimw" },
        { title: "Let Me Go", artist: "Daniel Caesar", videoId: "UMtEAAZhgrM" },
        { title: "Toronto 2014", artist: "Daniel Caesar", videoId: "SHP-xh5NnVs" },
        { title: "Pain Is Inevitable", artist: "Daniel Caesar", videoId: "c_Kfxn-RYwE" },
        { title: "Please Do Not Lean", artist: "Daniel Caesar ft. BADBADNOTGOOD", videoId: "9RyyTNuGQkQ" },
        { title: "Disillusioned", artist: "Daniel Caesar", videoId: "DloZ1xZHCmo" },
    ];

    let currentIndex = -1;
    let player = null;
    let playerReady = false;
    let apiLoading = false;
    let playbackFallbackTimer = null;

    function validSongs() {
        return songs.filter(song =>
            song &&
            typeof song.title === "string" &&
            typeof song.artist === "string" &&
            /^[a-zA-Z0-9_-]{11}$/.test(song.videoId)
        );
    }

    const playlist = validSongs();

    function setStatus(message) {
        statusElement.textContent = message;
    }

    function clearPlaybackFallbackTimer() {
        if (playbackFallbackTimer !== null) {
            window.clearTimeout(playbackFallbackTimer);
            playbackFallbackTimer = null;
        }
    }

    function armPlaybackFallback() {
        clearPlaybackFallbackTimer();
        playbackFallbackTimer = window.setTimeout(() => {
            playbackFallbackTimer = null;
            if (playerReady && player && window.YT) {
                const state = player.getPlayerState();
                if (
                    state === window.YT.PlayerState.PLAYING ||
                    state === window.YT.PlayerState.BUFFERING
                ) {
                    return;
                }
            }

            if (currentIndex < 0 || !playlist[currentIndex]) return;
            fallbackLink.href =
                `https://www.youtube.com/watch?v=${playlist[currentIndex].videoId}`;
            fallbackMessage.hidden = false;
            setStatus("YouTube hasn't started this video. Try watching on YouTube ♡");
        }, 20000);
    }

    function updateControls() {
        const hasSongs = playlist.length > 0;
        previousButton.disabled = !hasSongs;
        nextButton.disabled = !hasSongs;
        playPauseButton.disabled = !hasSongs;
    }

    function renderPlaylist() {
        playlistElement.replaceChildren();
        countElement.textContent =
            `${playlist.length} song${playlist.length === 1 ? "" : "s"}`;

        if (!playlist.length) {
            const message = document.createElement("p");
            message.textContent =
                "Your playlist is empty. Add YouTube songs in script.js ♡";
            message.style.fontSize = "11px";
            message.style.lineHeight = "1.7";
            playlistElement.appendChild(message);
            updateControls();
            return;
        }

        playlist.forEach((song, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "music-song";
            button.setAttribute("aria-pressed", "false");

            const number = document.createElement("span");
            number.className = "music-song-number";
            number.textContent = "♫";

            const text = document.createElement("span");
            text.className = "music-song-text";

            const title = document.createElement("strong");
            title.textContent = song.title;

            const artist = document.createElement("small");
            artist.textContent = song.artist;

            text.append(title, artist);
            button.append(number, text);

            button.addEventListener("click", () => playSong(index));

            playlistElement.appendChild(button);
        });

        updateControls();
    }

    renderPlaylist();

    function updateActiveSong() {
        [...playlistElement.querySelectorAll(".music-song")]
            .forEach((button, index) => {
                const active = index === currentIndex;
                button.classList.toggle("active", active);
                button.setAttribute("aria-pressed", String(active));
                const number = button.querySelector(".music-song-number");
                if (number) number.textContent = active ? "▶" : "♫";
            });
    }

    function updateOnlineState() {
        const online = navigator.onLine;

        offlineMessage.hidden = online;
        videoContainer.hidden = !online ||
            (currentIndex < 0 && (room.hidden || !playlist.length));
        emptyMessage.hidden = !online || playlist.length > 0 ||
            currentIndex >= 0;

        if (!online) {
            setStatus("Internet connection required");
        } else if (currentIndex < 0 && playlist.length) {
            setStatus("Choose a song to begin ♡");
        }
    }

    function openRoom() {
        room.hidden = false;
        room.classList.remove("is-background");
        room.setAttribute("aria-modal", "true");
        miniActions.hidden = true;
        updateOnlineState();

        if (!playlist.length) {
            emptyMessage.hidden = false;
            videoContainer.hidden = true;
            setStatus("Add songs to your playlist ♡");
        } else if (window.location.protocol === "file:") {
            setStatus("Run Open HANA for Music.bat to play songs here ♡");
        } else {
            loadYouTubeAPI();
        }
    }

    function closeRoom() {
        if (currentIndex >= 0) {
            room.classList.add("is-background");
            room.setAttribute("aria-modal", "false");
            miniActions.hidden = false;
            return;
        }

        room.hidden = true;
    }

    function stopBackgroundMusic() {
        if (playerReady && player) {
            player.stopVideo();
        }

        room.classList.remove("is-background");
        room.setAttribute("aria-modal", "true");
        miniActions.hidden = true;
        room.hidden = true;
    }

    function loadYouTubeAPI() {
        if (window.YT && window.YT.Player) {
            if (!room.hidden) createPlayer();
            return;
        }

        if (apiLoading) return;
        apiLoading = true;

        window.onYouTubeIframeAPIReady = () => {
            apiLoading = false;
            if (!room.hidden) createPlayer();
        };

        const existingScript = document.querySelector(
            'script[src="https://www.youtube.com/iframe_api"]'
        );

        if (!existingScript) {
            const script = document.createElement("script");
            script.src = "https://www.youtube.com/iframe_api";
            script.async = true;
            script.onerror = () => {
                apiLoading = false;
                script.remove();
                setStatus("Couldn't load YouTube. Check your connection.");
            };
            document.head.appendChild(script);
        }
    }

    function createPlayer() {
        if (player || !window.YT || !window.YT.Player) return;

        const playerVars = {
            autoplay: 0,
            controls: 1,
            playsinline: 1,
            rel: 0
        };

        if (window.location.protocol === "http:" ||
            window.location.protocol === "https:") {
            playerVars.origin = window.location.origin;
        }

        player = new window.YT.Player("musicVideo", {
            width: "100%",
            height: "100%",
            videoId: playlist[currentIndex]?.videoId || "",
            playerVars,
            events: {
                onReady: () => {
                    playerReady = true;
                    if (currentIndex >= 0) {
                        player.loadVideoById(playlist[currentIndex].videoId);
                    } else {
                        setStatus("Choose a song to begin ♡");
                    }
                },
                onStateChange: event => {
                    if (!window.YT) return;

                    if (event.data === window.YT.PlayerState.PLAYING) {
                        clearPlaybackFallbackTimer();
                        playPauseButton.textContent = "Ⅱ";
                        setStatus("Now playing ♡");
                    } else if (
                        event.data === window.YT.PlayerState.BUFFERING
                    ) {
                        setStatus("Buffering from YouTube…");
                    } else if (
                        event.data === window.YT.PlayerState.PAUSED
                    ) {
                        clearPlaybackFallbackTimer();
                        playPauseButton.textContent = "▶";
                        setStatus("Paused");
                    } else if (
                        event.data === window.YT.PlayerState.ENDED
                    ) {
                        playNext();
                    }
                },
                onError: event => {
                    clearPlaybackFallbackTimer();
                    const errorMessages = {
                        2: "This song has an invalid YouTube video ID.",
                        5: "YouTube couldn't play this video in the browser.",
                        100: "This YouTube video is unavailable.",
                        101: "This upload blocks playback inside other websites.",
                        150: "This upload blocks playback inside other websites.",
                        153: "YouTube couldn't verify this site's address. Try the hosted HTTPS page."
                    };
                    const message = errorMessages[event.data] ||
                        `YouTube couldn't play this video (error ${event.data}).`;
                    console.warn("Mochi Music Room: YouTube player error.", event.data);
                    setStatus(message);
                    if (currentIndex >= 0) {
                        fallbackLink.href =
                            `https://www.youtube.com/watch?v=${playlist[currentIndex].videoId}`;
                        fallbackMessage.hidden = false;
                    }
                }
            }
        });
    }

    function playSong(index) {
        if (!navigator.onLine) {
            updateOnlineState();
            return;
        }

        if (index < 0 || index >= playlist.length) return;

        currentIndex = index;
        clearPlaybackFallbackTimer();

        const song = playlist[index];
        titleElement.textContent = song.title;
        artistElement.textContent = song.artist;
        emptyMessage.hidden = true;
        offlineMessage.hidden = true;
        fallbackMessage.hidden = true;
        videoContainer.hidden = false;

        updateActiveSong();
        setStatus("Loading song…");

        if (window.location.protocol === "file:") {
            fallbackLink.href =
                `https://www.youtube.com/watch?v=${song.videoId}`;
            fallbackMessage.hidden = false;
            setStatus("Run Open HANA for Music.bat to play songs here ♡");
            return;
        }

        if (playerReady && player) {
            player.loadVideoById(song.videoId);
            setStatus("Loading song…");
            armPlaybackFallback();
        } else {
            setStatus("Starting your song…");
            armPlaybackFallback();
            if (window.location.protocol !== "file:") loadYouTubeAPI();
        }
    }

    function playNext() {
        if (!playlist.length) return;
        playSong((currentIndex + 1) % playlist.length);
    }

    function playPrevious() {
        if (!playlist.length) return;
        playSong(
            (currentIndex - 1 + playlist.length) % playlist.length
        );
    }

    musicButton.addEventListener("click", event => {
        event.preventDefault();
        openRoom();
    });

    closeButton.addEventListener("click", closeRoom);
    expandButton.addEventListener("click", openRoom);
    stopBackgroundButton.addEventListener("click", stopBackgroundMusic);

    room.addEventListener("click", event => {
        if (event.target === room) closeRoom();
    });

    previousButton.addEventListener("click", playPrevious);
    nextButton.addEventListener("click", playNext);

    playPauseButton.addEventListener("click", () => {
        if (!navigator.onLine) {
            updateOnlineState();
            return;
        }

        if (!playerReady || !player) {
            if (currentIndex < 0 && playlist.length) {
                playSong(0);
            } else if (currentIndex >= 0) {
                setStatus("Player is still starting—press play again in a moment ♡");
            }
            return;
        }

        const state = player.getPlayerState();

        if (state === window.YT.PlayerState.PLAYING) {
            player.pauseVideo();
        } else if (currentIndex >= 0) {
            player.playVideo();
        } else if (playlist.length) {
            playSong(0);
        }
    });

    window.addEventListener("online", updateOnlineState);
    window.addEventListener("offline", updateOnlineState);

})();






});

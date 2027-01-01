
const chatBox = document.getElementById("chatBox");
const input = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const welcome = document.getElementById("welcome");
const historyList = document.getElementById("historyList");
const chatSearch = document.getElementById("chatSearch");
const emptyHistory = document.getElementById("emptyHistory");

const languageSelect = document.getElementById("languageSelect");
const languageStatus = document.getElementById("languageStatus");

let chats = [];
let currentChat = null;


// API helper
async function api(url, options = {}) {
    const response = await fetch(url, options);

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
    }

    return data;
}


// -------------------------------
// LANGUAGE SETTINGS
// -------------------------------

// Load saved language from database

function updateLanguageUI() {
    const selected = languageSelect.value;

    const names = {
        hinglish: "Hinglish",
        english: "English",
        hindi: "Hindi"
    };

    const icons = {
        hinglish: "अ",
        english: "EN",
        hindi: "हि"
    };

    document.getElementById("languageCurrent").textContent =
        names[selected] || "Hinglish";

    document.querySelector(".language-icon").textContent =
        icons[selected] || "अ";

    document.querySelectorAll(".language-option").forEach(option => {
        const active = option.dataset.language === selected;

        option.classList.toggle("active", active);
    });
}


// Load saved language
async function loadLanguage() {
    try {
        const data = await api("/settings/language");

        const supportedLanguages = [
            "hinglish",
            "english",
            "hindi"
        ];

        if (supportedLanguages.includes(data.language)) {
            languageSelect.value = data.language;
        }

        updateLanguageUI();

        languageStatus.textContent = "Preference loaded";

    } catch (error) {
        console.error("Language loading error:", error);
        languageStatus.textContent = "Could not load preference";
    }
}


// Save selected language
async function saveLanguage() {
    const selectedLanguage = languageSelect.value;

    languageSelect.disabled = true;
    languageStatus.textContent = "Saving...";

    try {
        const data = await api("/settings/language", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                language: selectedLanguage
            })
        });

        languageStatus.textContent = "✓ Preference saved";

    } catch (error) {
        console.error("Language saving error:", error);

        languageStatus.textContent = "Save failed";
        alert("Language setting error: " + error.message);

        await loadLanguage();

    } finally {
        languageSelect.disabled = false;
    }
}


// Custom dropdown events
const languageDropdown = document.getElementById("languageDropdown");
const languageTrigger = document.getElementById("languageTrigger");

languageTrigger.addEventListener("click", () => {
    languageDropdown.classList.toggle("open");
});

document.querySelectorAll(".language-option").forEach(option => {
    option.addEventListener("click", () => {
        const selected = option.dataset.language;

        languageSelect.value = selected;

        updateLanguageUI();

        languageDropdown.classList.remove("open");

        languageSelect.dispatchEvent(new Event("change"));
    });
});

document.addEventListener("click", event => {
    if (!languageDropdown.contains(event.target)) {
        languageDropdown.classList.remove("open");
    }
});

languageSelect.addEventListener("change", saveLanguage);



// Save selected language
async function saveLanguage() {
    const selectedLanguage = languageSelect.value;

    languageSelect.disabled = true;
    languageStatus.textContent = "Saving...";

    try {
        const data = await api("/settings/language", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                language: selectedLanguage
            })
        });

        languageStatus.textContent = "✓ Preference saved";

    } catch (error) {
        console.error("Language saving error:", error);

        languageStatus.textContent = "Save failed";
        alert("Language setting error: " + error.message);

        // Try restoring the saved preference
        await loadLanguage();

    } finally {
        languageSelect.disabled = false;
    }
}


// Language dropdown event
languageSelect.addEventListener("change", saveLanguage);


// -------------------------------
// CHAT MANAGEMENT
// -------------------------------


// Load saved chats
async function loadChats() {
    try {
        chats = await api("/chats");
        renderHistory();
    } catch (error) {
        console.error("Chat loading error:", error);
    }
}


// Create new chat
async function createChat() {
    try {
        const chat = await api("/chats", {
            method: "POST"
        });

        currentChat = {
            id: chat.id,
            title: chat.title,
            messages: []
        };

        chats.unshift(currentChat);

        renderHistory();
        renderChat();
        input.focus();

        return currentChat;

    } catch (error) {
        alert(error.message);
        return null;
    }
}


// Render chat history and search results
function renderHistory() {
    historyList.innerHTML = "";

    const search = chatSearch.value.trim().toLowerCase();

    const filteredChats = chats.filter(chat =>
        chat.title.toLowerCase().includes(search)
    );

    filteredChats.forEach(chat => {
        const item = document.createElement("div");

        item.className = "history-item";

        if (currentChat && currentChat.id === chat.id) {
            item.classList.add("active");
        }

        const title = document.createElement("span");
        title.className = "history-title";
        title.textContent = chat.title;

        const menuButton = document.createElement("button");
        menuButton.className = "chat-menu-btn";
        menuButton.textContent = "⋮";
        menuButton.title = "Chat options";

        item.appendChild(title);
        item.appendChild(menuButton);

        // Open chat
        item.addEventListener("click", () => {
            openChat(chat.id);
        });

        // Three-dot menu
        menuButton.addEventListener("click", event => {
            event.stopPropagation();

            const existingMenu = item.querySelector(".chat-actions");

            document.querySelectorAll(".chat-actions").forEach(menu => {
                menu.remove();
            });

            if (existingMenu) return;

            const menu = document.createElement("div");
            menu.className = "chat-actions";

            const renameButton = document.createElement("button");
            renameButton.textContent = "✏ Rename";

            renameButton.addEventListener("click", event => {
                event.stopPropagation();
                menu.remove();
                renameChat(chat.id);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "🗑 Delete";
            deleteButton.className = "delete-action";

            deleteButton.addEventListener("click", event => {
                event.stopPropagation();
                menu.remove();
                deleteChat(chat.id);
            });

            menu.appendChild(renameButton);
            menu.appendChild(deleteButton);

            item.appendChild(menu);
        });

        historyList.appendChild(item);
    });

    emptyHistory.style.display =
        filteredChats.length === 0 ? "block" : "none";
}


// Rename chat
async function renameChat(chatId) {
    const chat = chats.find(item => item.id === chatId);

    if (!chat) return;

    const newTitle = prompt("Enter new chat name:", chat.title);

    if (newTitle === null) return;

    const title = newTitle.trim();

    if (!title) {
        alert("Chat name cannot be empty.");
        return;
    }

    if (title.length > 100) {
        alert("Chat name must be under 100 characters.");
        return;
    }

    try {
        await api(`/chats/${chatId}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ title })
        });

        chat.title = title;

        if (currentChat && currentChat.id === chatId) {
            currentChat.title = title;
        }

        renderHistory();

    } catch (error) {
        alert("Rename error: " + error.message);
    }
}


// Delete individual chat
async function deleteChat(chatId) {
    const chat = chats.find(item => item.id === chatId);

    if (!chat) return;

    if (!confirm(`Delete "${chat.title}"? This cannot be undone.`)) {
        return;
    }

    try {
        await api(`/chats/${chatId}`, {
            method: "DELETE"
        });

        chats = chats.filter(item => item.id !== chatId);

        if (currentChat && currentChat.id === chatId) {
            currentChat = null;
            renderChat();
        }

        renderHistory();

    } catch (error) {
        alert("Delete error: " + error.message);
    }
}


// Delete all chats
async function deleteAllChats() {
    if (chats.length === 0) {
        alert("There are no chats to delete.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete ALL chats? This cannot be undone."
    );

    if (!confirmed) return;

    try {
        await api("/chats", {
            method: "DELETE"
        });

        chats = [];
        currentChat = null;

        renderHistory();
        renderChat();

        alert("All chats deleted successfully.");

    } catch (error) {
        alert("Delete error: " + error.message);
    }
}


// Open saved chat
async function openChat(chatId) {
    try {
        const data = await api(`/chats/${chatId}`);

        currentChat = {
            id: data.chat.id,
            title: data.chat.title,
            messages: data.messages.map(msg => ({
                role: msg.role === "assistant" ? "bot" : "user",
                text: msg.content
            }))
        };

        renderHistory();
        renderChat();

    } catch (error) {
        alert("Could not open chat: " + error.message);
    }
}


// Display selected chat
function renderChat() {
    chatBox.innerHTML = "";

    if (!currentChat || currentChat.messages.length === 0) {
        welcome.style.display = "block";
        chatBox.appendChild(welcome);
        return;
    }

    currentChat.messages.forEach(msg => {
        addMessage(msg.text, msg.role);
    });
}


// Display message
function addMessage(text, role) {
    const message = document.createElement("div");

    message.className = `message ${role}`;
    message.textContent = text;

    chatBox.appendChild(message);
    chatBox.scrollTop = chatBox.scrollHeight;
}


// -------------------------------
// GLOBAL MEMORY
// -------------------------------


// Save global memory
async function saveMemory(content) {
    const data = await api("/memory", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ content })
    });

    alert(data.message + ": " + content);
}


// Forget global memory
async function forgetMemory(content) {
    const data = await api("/memory", {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ content })
    });

    alert(data.message);
}


// -------------------------------
// SEND MESSAGE TO AI
// -------------------------------

async function sendMessage() {
    const message = input.value.trim();

    if (!message || sendBtn.disabled) return;


    // Remember command
    if (message.toLowerCase().startsWith("remember:")) {
        const content = message.slice(9).trim();

        if (!content) {
            alert("Please write something after Remember:");
            return;
        }

        sendBtn.disabled = true;

        try {
            await saveMemory(content);
            input.value = "";
        } catch (error) {
            alert("Memory error: " + error.message);
        } finally {
            sendBtn.disabled = false;
            input.focus();
        }

        return;
    }


    // Forget command
    if (message.toLowerCase().startsWith("forget:")) {
        const content = message.slice(7).trim();

        if (!content) {
            alert("Please write the exact memory after Forget:");
            return;
        }

        sendBtn.disabled = true;

        try {
            await forgetMemory(content);
            input.value = "";
        } catch (error) {
            alert("Memory error: " + error.message);
        } finally {
            sendBtn.disabled = false;
            input.focus();
        }

        return;
    }


    // Create chat if needed
    if (!currentChat) {
        const created = await createChat();
        if (!created) return;
    }

    const activeChat = currentChat;

    if (activeChat.messages.length === 0) {
        activeChat.title = message.slice(0, 35);
        renderHistory();
    }

    activeChat.messages.push({
        role: "user",
        text: message
    });

    addMessage(message, "user");

    input.value = "";
    sendBtn.disabled = true;

    const loading = document.createElement("div");
    loading.className = "message bot";
    loading.textContent = "Vishu AI is thinking...";

    chatBox.appendChild(loading);

    try {
        const data = await api("/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                chat_id: activeChat.id,
                message: message
            })
        });

        loading.remove();

        activeChat.messages.push({
            role: "bot",
            text: data.reply
        });

        addMessage(data.reply, "bot");

        const savedChat = chats.find(
            chat => chat.id === activeChat.id
        );

        if (savedChat) {
            savedChat.title = activeChat.title;
        }

        await loadChats();
        renderHistory();

    } catch (error) {
        loading.textContent = "Error: " + error.message;

        activeChat.messages.pop();

    } finally {
        sendBtn.disabled = false;
        input.focus();
    }
}


// -------------------------------
// EVENT LISTENERS
// -------------------------------


// Send button
sendBtn.addEventListener("click", sendMessage);


// Enter to send, Shift + Enter for new line
input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});


// New chat
document.getElementById("newChat").addEventListener(
    "click",
    createChat
);


// Search history
chatSearch.addEventListener("input", renderHistory);


// Clear all chats
document.getElementById("clearChats").addEventListener(
    "click",
    deleteAllChats
);


// Dark / Light mode
document.getElementById("themeBtn").addEventListener("click", () => {
    document.body.classList.toggle("light");
});


// Close menus when clicking outside
document.addEventListener("click", () => {
    document.querySelectorAll(".chat-actions").forEach(menu => {
        menu.remove();
    });
});


// -------------------------------
// INITIAL LOAD
// -------------------------------

loadChats();
loadLanguage();

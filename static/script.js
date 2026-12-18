const API_URL = window.location.origin;

let chatConversation = [];
let isChatSending = false;

// Store demo activity in browser storage
let incidents = JSON.parse(
    localStorage.getItem("incidentmind_incidents") || "[]"
);

// NAVIGATION

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");

    const selectedButton = document.querySelector(
        `.nav-item[data-page="${pageId}"]`
    );

    if (selectedButton) {
        selectedButton.classList.add("active");
    }

    const titles = {
        dashboard: "Dashboard",
        memory: "Incident Memory",
        chat: "Incident Chat"
    };

    document.getElementById("page-title").textContent =
        titles[pageId] || "IncidentMind";

    if (pageId === "dashboard") {
        updateDashboard();
    }

    if (pageId === "memory") {
        updateMemoryPage();
    }
}

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// SAVE LOCAL ACTIVITY

function saveLocalActivity() {
    localStorage.setItem(
        "incidentmind_incidents",
        JSON.stringify(incidents)
    );
}

// DASHBOARD STATISTICS

function updateDashboard() {
    document.getElementById("total-incidents").textContent =
        incidents.length;

    document.getElementById("resolved-incidents").textContent =
        incidents.filter(item => item.resolved).length;

    document.getElementById("critical-incidents").textContent =
        incidents.filter(item =>
            item.severity === "critical" ||
            item.severity === "high"
        ).length;

    document.getElementById("memory-records").textContent =
        incidents.filter(item => item.resolved).length;

    const table = document.getElementById("incident-table");

    if (incidents.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="4" class="empty">
                    No incidents analysed yet.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = incidents.slice(0, 10).map(item => `
        <tr>
            <td>${escapeHTML(item.error.substring(0, 55))}...</td>
            <td>${escapeHTML(item.severity.toUpperCase())}</td>
            <td>${item.resolved ? "Resolved" : "Under Investigation"}</td>
            <td>${escapeHTML(item.date)}</td>
        </tr>
    `).join("");
}

// MEMORY PAGE

function updateMemoryPage() {
    const memoryList = document.getElementById("memory-list");

    const savedIncidents = incidents.filter(item => item.resolved);

    if (savedIncidents.length === 0) {
        memoryList.innerHTML = `
            <p class="empty">
                No resolved incidents recorded in this browser yet.
            </p>
        `;
        return;
    }

    memoryList.innerHTML = savedIncidents.map((item, index) => `
        <details class="memory-entry">
            <summary>
                <div class="memory-summary">
                    <strong>Incident #${index + 1}</strong>
                    <span class="memory-status">Resolved</span>
                </div>
                <small>
                    ${escapeHTML(item.resolutionDate || item.date || "Date unavailable")}
                </small>
            </summary>

            <div class="memory-details">
                <h4>Original Incident</h4>
                <p>${escapeHTML(item.error)}</p>

                <h4>AI Diagnosis</h4>
                <p>${escapeHTML(item.diagnosis || "Not recorded")}</p>

                <h4>Actual Resolution</h4>
                <p>${escapeHTML(item.resolution || "Not recorded")}</p>

                <h4>Resolution Date</h4>
                <p>${escapeHTML(item.resolutionDate || item.date || "Not available")}</p>

                <h4>Status</h4>
                <p>Successfully Resolved</p>
            </div>
        </details>
    `).join("");
}

async function loadIncidentHistory() {
    const memoryList = document.getElementById("memory-list");

    memoryList.innerHTML = "<p>Loading incident history...</p>";

    try {
        const response = await fetch(`${API_URL}/incidents`);

        if (!response.ok) {
            throw new Error("Unable to load incident history.");
        }

        const data = await response.json();

        if (!data.incidents || data.incidents.length === 0) {
            memoryList.innerHTML = `
                <p class="empty">No incidents recorded yet.</p>
            `;
            return;
        }

        memoryList.innerHTML = data.incidents.map((item) => `
            <details class="memory-entry">
                <summary>
                    <div class="memory-summary">
                        <strong>Incident #${item.id}</strong>
                        <span class="memory-status">
                            ${item.successful === 1 ? "Resolved" :
                              item.resolution ? "Unsuccessful" : "Pending"}
                        </span>
                    </div>
                    <small>${escapeHTML(item.created_at || "Date unavailable")}</small>
                </summary>

                <div class="memory-details">
                    <h4>Original Incident</h4>
                    <p>${escapeHTML(item.error_log)}</p>

                    <h4>AI Diagnosis</h4>
                    <p>${escapeHTML(item.diagnosis)}</p>

                    <h4>Actual Resolution</h4>
                    <p>${escapeHTML(item.resolution || "Not recorded")}</p>

                    <h4>Status</h4>
                    <p>${item.successful === 1 ? "Successfully Resolved" :
                         item.resolution ? "Not Successfully Resolved" : "Pending"}</p>

                    <h4>Resolved At</h4>
                    <p>${escapeHTML(item.resolved_at || "Not resolved yet")}</p>
                </div>
            </details>
        `).join("");

    } catch (error) {
        memoryList.innerHTML = `
            <p class="empty">Error: ${escapeHTML(error.message)}</p>
        `;
    }
}

// BASIC HTML ESCAPING

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// INITIALIZE

updateDashboard();
updateMemoryPage();

// ======================================
// INCIDENTMIND TROUBLESHOOTING CHAT
// ======================================

function appendChatMessage(role, content) {
    const chatMessages = document.getElementById("chat-messages");

    const message = document.createElement("div");
    message.className = `chat-message ${role}`;

    const heading = document.createElement("strong");
    heading.textContent = role === "user" ? "You" : "IncidentMind";

    const paragraph = document.createElement("p");
    paragraph.textContent = content;

    message.appendChild(heading);
    message.appendChild(paragraph);

    chatMessages.appendChild(message);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}


async function sendChatMessage() {
    if (isChatSending) return;

    const input = document.getElementById("chat-input");
    const button = document.getElementById("send-chat-btn");

    const message = input.value.trim();

    if (!message) return;

    // Add user message
    chatConversation.push({
        role: "user",
        content: message
    });

    appendChatMessage("user", message);

    input.value = "";
    isChatSending = true;
    button.disabled = true;
    button.textContent = "Thinking...";

    const loadingMessage = document.createElement("div");
    loadingMessage.className = "chat-message assistant";
    loadingMessage.textContent = "IncidentMind is analysing your message...";
    loadingMessage.id = "chat-loading";

    document.getElementById("chat-messages").appendChild(loadingMessage);

    try {
        const response = await fetch(`${API_URL}/chat`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                conversation: chatConversation
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Unable to process your request.");
        }

        chatConversation.push({
            role: "assistant",
            content: data.reply
        });

        appendChatMessage("assistant", data.reply);

    } catch (error) {
        appendChatMessage(
            "assistant",
            `Sorry, something went wrong: ${error.message}`
        );

        // Remove the failed user message from conversation
        chatConversation.pop();

    } finally {
        document.getElementById("chat-loading")?.remove();

        isChatSending = false;
        button.disabled = false;
        button.textContent = "Send";
        input.focus();
    }
}


// Start a fresh conversation
function startNewChat() {
    chatConversation = [];

    const chatMessages = document.getElementById("chat-messages");

    chatMessages.innerHTML = "";

    appendChatMessage(
        "assistant",
        "Hello! I'm IncidentMind. Describe your software issue, and I'll help you troubleshoot it step by step."
    );
}
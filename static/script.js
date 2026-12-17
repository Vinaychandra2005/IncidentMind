const API_URL = window.location.origin;

;

let currentIncident = null;
let currentDiagnosis = null;
let currentIncidentId = null;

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
        "new-incident": "New Incident",
        memory: "Incident Memory"
    };

    document.getElementById("page-title").textContent =
        titles[pageId];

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

// ANALYSE INCIDENT

async function analyseIncident() {
    const errorLog = document.getElementById("error-log").value.trim();

    const loading = document.getElementById("loading");
    const errorMessage = document.getElementById("error-message");
    const analysisSection = document.getElementById("analysis-section");
    const analyseButton = document.getElementById("analyse-btn");

    if (!errorLog) {
        alert("Please enter an incident error log.");
        return;
    }

    loading.classList.remove("hidden");
    errorMessage.classList.add("hidden");
    analysisSection.classList.add("hidden");
    analyseButton.disabled = true;

    currentIncident = errorLog;
    currentDiagnosis = null;

    try {
        const response = await fetch(`${API_URL}/analyse`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                error_log: errorLog
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Incident analysis failed.");
        }

        currentDiagnosis = data.diagnosis;
        currentIncidentId = data.incident_id;
        document.getElementById("diagnosis").textContent =
            data.diagnosis;

        document.getElementById("previous-memories").textContent =
            data.previous_memories || "No previous incidents found.";

        // Determine severity from AI diagnosis
        const severityMatch = data.diagnosis.match(
            /severity[\s\S]{0,100}?(critical|high|medium|low)/i
        );

        const severity = severityMatch
            ? severityMatch[1].toLowerCase()
            : "unknown";

        incidents.unshift({
            error: errorLog,
            diagnosis: data.diagnosis,
            severity: severity,
            resolved: false,
            date: new Date().toLocaleDateString()
        });

        // Keep latest 50 browser records
        incidents = incidents.slice(0, 50);

        saveLocalActivity();
        updateDashboard();

        analysisSection.classList.remove("hidden");

        document.getElementById("resolution").value = "";
        document.getElementById("successful").checked = false;

        document.getElementById("save-message").classList.add("hidden");

    } catch (error) {
        errorMessage.textContent =
            "Error: " + error.message +
            ". Check whether your FastAPI backend is running.";

        errorMessage.classList.remove("hidden");

    } finally {
        loading.classList.add("hidden");
        analyseButton.disabled = false;
    }
}

// SAVE RESOLUTION TO HINDSIGHT

async function saveResolution() {
    const resolution = document.getElementById("resolution")
        .value.trim();

    const successful = document.getElementById("successful").checked;

    const saveButton = document.getElementById("save-btn");
    const message = document.getElementById("save-message");

    if (!currentIncident || !currentDiagnosis) {
        alert("Please analyse an incident first.");
        return;
    }

    if (!resolution) {
        alert("Please enter the actual resolution details.");
        return;
    }

    saveButton.disabled = true;
    message.classList.add("hidden");

    try {
        const response = await fetch(`${API_URL}/resolve`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                incident_id: currentIncidentId,
                error_log: currentIncident,
                diagnosis: currentDiagnosis,
                resolution: resolution,
                successful: successful
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Could not save incident.");
        }

        // Update browser activity
        const incident = incidents.find(
            item => item.error === currentIncident &&
                    !item.resolved
        );

        if (incident) {
            incident.resolved = successful;
            incident.resolution = resolution;
            incident.resolutionDate = new Date().toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short"
            });
        }

        saveLocalActivity();
        updateDashboard();
        updateMemoryPage();

        message.textContent = data.message ||
            "Incident saved successfully.";

        message.classList.remove("hidden");

        // Reset incident form after successful save
        setTimeout(() => {
            document.querySelectorAll("textarea").forEach(field => {
                field.value = "";
            });

            document.getElementById("successful").checked = true;

            currentIncident = null;
            currentDiagnosis = null;

            message.classList.add("hidden");

            // Refresh the page to prepare for a new incident
            window.location.reload();

        }, 1500);

    } catch (error) {
        message.textContent = "Error: " + error.message;
        message.classList.remove("hidden");

    } finally {
        saveButton.disabled = false;
    }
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
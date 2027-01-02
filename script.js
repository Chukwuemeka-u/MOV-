/* =====================================================
   TASKFLOW 2.0
   COMPLETE JAVASCRIPT
   Personal Productivity Application
===================================================== */


/* =====================================================
   1. APPLICATION DATA & LOCAL STORAGE
===================================================== */

const STORAGE_KEYS = {
    tasks: "taskflow_tasks",
    reminders: "taskflow_reminders",
    notes: "taskflow_notes",
    goals: "taskflow_goals",
    projects: "taskflow_projects",
    theme: "taskflow_theme",
    notified: "taskflow_notified"
};

function loadData(key) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error("Storage error:", error);
        return [];
    }
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

let tasks = loadData(STORAGE_KEYS.tasks);
let reminders = loadData(STORAGE_KEYS.reminders);
let notes = loadData(STORAGE_KEYS.notes);
let goals = loadData(STORAGE_KEYS.goals);
let projects = loadData(STORAGE_KEYS.projects);
let notified = loadData(STORAGE_KEYS.notified);

let selectedPeriod = "morning";
let selectedDate = new Date();

let currentMonth = new Date();
let fullCalendarMonth = new Date();

let editingTaskId = null;
let editingNoteId = null;
let editingReminderId = null;


/* =====================================================
   2. HELPER FUNCTIONS
===================================================== */

function generateId() {
    return Date.now().toString(36) +
        Math.random().toString(36).substring(2, 9);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function getLocalDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(date) {
    if (!date) return "No date";

    const parsed = new Date(date + "T12:00:00");

    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function formatTime(time) {
    if (!time) return "";

    const [hours, minutes] = time.split(":");

    const date = new Date();
    date.setHours(Number(hours), Number(minutes));

    return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit"
    });
}

function isOverdue(item) {
    if (!item.date || item.completed) return false;

    const today = getLocalDate();

    if (item.date < today) return true;

    if (item.date === today && item.time) {
        const now = new Date();

        const [hours, minutes] = item.time.split(":");

        const due = new Date();
        due.setHours(Number(hours), Number(minutes), 0, 0);

        return now > due;
    }

    return false;
}

function showMessage(message) {
    let toast = document.getElementById("taskflow-toast");

    if (!toast) {
        toast = document.createElement("div");

        toast.id = "taskflow-toast";

        toast.style.cssText = `
            position: fixed;
            bottom: 90px;
            left: 50%;
            transform: translateX(-50%);
            background: #665E39;
            color: white;
            padding: 13px 20px;
            border-radius: 10px;
            font-size: 13px;
            z-index: 5000;
            box-shadow: 0 5px 20px rgba(0,0,0,.15);
            max-width: calc(100% - 30px);
            text-align: center;
        `;

        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.display = "block";

    clearTimeout(toast.hideTimer);

    toast.hideTimer = setTimeout(() => {
        toast.style.display = "none";
    }, 3000);
}


/* =====================================================
   3. PAGE NAVIGATION
===================================================== */

const navigationLinks = document.querySelectorAll(
    ".nav-link, .mobile-nav-link"
);

function navigateToPage(page) {

    const target = document.getElementById(page);

    if (!target || !target.classList.contains("page-section")) {
        return;
    }

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    target.classList.add("active");

    document.querySelectorAll(
        ".nav-link, .mobile-nav-link"
    ).forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === page
        );
    });

    const pageTitle = document.getElementById("page-title");

    if (pageTitle) {
        pageTitle.textContent =
            page.charAt(0).toUpperCase() + page.slice(1).replace("-", " ");
    }

    document.getElementById("sidebar").classList.remove("open");

    window.location.hash = page;

    refreshAll();
}

navigationLinks.forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        navigateToPage(link.dataset.page);

    });

});

document.addEventListener("click", event => {

    const workspaceLink = event.target.closest(
        '[data-page="workspace"]'
    );

    if (!workspaceLink) return;

    event.preventDefault();

    navigateToPage("workspace");

});


/* =====================================================
   4. MOBILE SIDEBAR
===================================================== */

const menuToggle = document.getElementById("menu-toggle");

menuToggle.addEventListener("click", () => {

    document.getElementById("sidebar").classList.toggle("open");

});

document.addEventListener("click", event => {

    const sidebar = document.getElementById("sidebar");

    if (
        window.innerWidth <= 768 &&
        sidebar.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !menuToggle.contains(event.target)
    ) {
        sidebar.classList.remove("open");
    }

});


/* =====================================================
   5. MODAL MANAGEMENT
===================================================== */

function openModal(id) {

    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.add("active");
    }

}

function closeModal(id) {

    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.remove("active");
    }

}

document.querySelectorAll("[data-close]").forEach(button => {

    button.addEventListener("click", () => {

        closeModal(button.dataset.close);

    });

});

document.querySelectorAll(".modal-overlay").forEach(modal => {

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closeModal(modal.id);
        }

    });

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        document.querySelectorAll(".modal-overlay.active").forEach(modal => {
            closeModal(modal.id);
        });

    }

});


/* =====================================================
   6. TASK MANAGEMENT
===================================================== */

function openTaskModal(task = null) {

    const form = document.getElementById("task-form");

    form.reset();

    editingTaskId = task ? task.id : null;

    document.getElementById("task-modal-title").textContent =
        task ? "Edit Task" : "Create New Task";

    if (task) {

        document.getElementById("task-id").value = task.id;
        document.getElementById("task-name").value = task.title;
        document.getElementById("task-description").value = task.description || "";
        document.getElementById("task-category").value = task.category;
        document.getElementById("task-priority").value = task.priority;
        document.getElementById("task-date").value = task.date || "";
        document.getElementById("task-time").value = task.time || "";

    } else {

        document.getElementById("task-id").value = "";

    }

    openModal("task-modal");

}

document.getElementById("add-task-button").addEventListener("click", () => {
    openTaskModal();
});

document.getElementById("tasks-add-button").addEventListener("click", () => {
    openTaskModal();
});

document.getElementById("my-day-add-button").addEventListener("click", () => {
    openTaskModal();
});

document.getElementById("calendar-add-button").addEventListener("click", () => {
    openTaskModal();
});


document.getElementById("task-form").addEventListener("submit", event => {

    event.preventDefault();

    const task = {

        id: editingTaskId || generateId(),

        title: document.getElementById("task-name").value.trim(),

        description: document.getElementById("task-description").value.trim(),

        category: document.getElementById("task-category").value,

        priority: document.getElementById("task-priority").value,

        date: document.getElementById("task-date").value,

        time: document.getElementById("task-time").value,

        completed: editingTaskId
            ? Boolean(tasks.find(item => item.id === editingTaskId)?.completed)
            : false,

        createdAt: new Date().toISOString()

    };

    if (!task.title) return;

    if (editingTaskId) {

        const index = tasks.findIndex(item => item.id === editingTaskId);

        if (index !== -1) {
            tasks[index] = {
                ...tasks[index],
                ...task
            };
        }

        showMessage("Task updated successfully!");

    } else {

        tasks.push(task);

        showMessage("New task created!");

    }

    saveData(STORAGE_KEYS.tasks, tasks);

    closeModal("task-modal");

    editingTaskId = null;

    refreshAll();

});


function toggleTask(id) {

    const task = tasks.find(item => item.id === id);

    if (!task) return;

    task.completed = !task.completed;

    saveData(STORAGE_KEYS.tasks, tasks);

    refreshAll();

    showMessage(
        task.completed
            ? "Task completed!"
            : "Task marked as pending."
    );

}


function editTask(id) {

    const task = tasks.find(item => item.id === id);

    if (task) {
        openTaskModal(task);
    }

}


function deleteTask(id) {

    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    tasks = tasks.filter(task => task.id !== id);

    saveData(STORAGE_KEYS.tasks, tasks);

    refreshAll();

    showMessage("Task deleted.");

}


function archiveTask(id) {

    const task = tasks.find(item => item.id === id);

    if (!task) return;

    task.archived = true;

    saveData(STORAGE_KEYS.tasks, tasks);

    refreshAll();

    showMessage("Task moved to archive.");

}


/* TASK RENDERING */

function renderTasks() {

    const list = document.getElementById("task-list");

    const search = document.getElementById("task-search").value.toLowerCase();

    const filter = document.getElementById("task-filter").value;

    const priority = document.getElementById("priority-filter").value;

    let filtered = tasks.filter(task => !task.archived);

    filtered = filtered.filter(task => {

        return (
            task.title.toLowerCase().includes(search) ||
            (task.description || "").toLowerCase().includes(search)
        );

    });

    if (filter === "pending") {
        filtered = filtered.filter(task => !task.completed);
    }

    if (filter === "completed") {
        filtered = filtered.filter(task => task.completed);
    }

    if (filter === "overdue") {
        filtered = filtered.filter(isOverdue);
    }

    if (priority !== "all") {
        filtered = filtered.filter(task => task.priority === priority);
    }

    if (filtered.length === 0) {

        list.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-list-check"></i>
                <h3>No tasks found</h3>
                <p>Create a task or change your filters.</p>
            </div>
        `;

        return;

    }

    list.innerHTML = filtered.map(task => `

        <div class="task-item ${task.completed ? "completed" : ""}">

            <input
                type="checkbox"
                ${task.completed ? "checked" : ""}
                onchange="toggleTask('${task.id}')"
                aria-label="Complete task"
            >

            <div class="task-content">

                <h4>${escapeHTML(task.title)}</h4>

                <p>
                    ${escapeHTML(task.category)}
                    ${task.date ? " • " + formatDate(task.date) : ""}
                    ${task.time ? " • " + formatTime(task.time) : ""}
                </p>

            </div>

            <span class="priority-badge priority-${task.priority}">
                ${escapeHTML(task.priority)}
            </span>

            <div class="task-actions">

                <button onclick="editTask('${task.id}')" aria-label="Edit task">
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button onclick="archiveTask('${task.id}')" aria-label="Archive task">
                    <i class="fa-solid fa-box-archive"></i>
                </button>

                <button onclick="deleteTask('${task.id}')" aria-label="Delete task">
                    <i class="fa-solid fa-trash"></i>
                </button>

            </div>

        </div>

    `).join("");

}


/* =====================================================
   7. DASHBOARD STATISTICS
===================================================== */

function updateStatistics() {

    const activeTasks = tasks.filter(task => !task.archived);

    const total = activeTasks.length;

    const completed = activeTasks.filter(task => task.completed).length;

    const pending = total - completed;

    const overdue = activeTasks.filter(isOverdue).length;

    document.getElementById("total-tasks").textContent = total;

    document.getElementById("completed-tasks").textContent = completed;

    document.getElementById("pending-tasks").textContent = pending;

    document.getElementById("overdue-tasks").textContent = overdue;

}


/* =====================================================
   8. MY DAY
===================================================== */

function getPeriod(time) {

    if (!time) return "morning";

    const hour = Number(time.split(":")[0]);

    if (hour < 12) return "morning";

    if (hour < 17) return "afternoon";

    return "evening";

}


document.querySelectorAll(".day-tab").forEach(tab => {

    tab.addEventListener("click", () => {

        document.querySelectorAll(".day-tab").forEach(item => {
            item.classList.remove("active");
        });

        tab.classList.add("active");

        selectedPeriod = tab.dataset.period;

        renderDailyTasks();

    });

});


function renderDailyTasks() {

    const today = getLocalDate();

    const todayTasks = tasks.filter(task =>
        !task.archived &&
        task.date === today &&
        getPeriod(task.time) === selectedPeriod
    );

    const completed = todayTasks.filter(task => task.completed).length;

    const percentage = todayTasks.length
        ? Math.round((completed / todayTasks.length) * 100)
        : 0;

    document.getElementById("daily-progress").style.width =
        percentage + "%";

    document.getElementById("progress-text").textContent =
        `${completed} of ${todayTasks.length} tasks completed`;

    const list = document.getElementById("daily-task-list");

    if (todayTasks.length === 0) {

        list.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-calendar-check"></i>
                <p>No tasks scheduled for this period.</p>
            </div>
        `;

        return;

    }

    list.innerHTML = todayTasks.map(task => `

        <label class="daily-task-item ${task.completed ? "completed" : ""}">

            <input
                type="checkbox"
                ${task.completed ? "checked" : ""}
                onchange="toggleTask('${task.id}')"
            >

            <span>${escapeHTML(task.title)}</span>

        </label>

    `).join("");

}


function renderFullDay() {

    const today = getLocalDate();

    document.getElementById("today-date").textContent = formatDate(today);

    const todayTasks = tasks.filter(task =>
        !task.archived && task.date === today
    );

    const container = document.getElementById("full-day-task-list");

    if (todayTasks.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                <p>No activities scheduled for today.</p>
            </div>
        `;

        return;

    }

    container.innerHTML = todayTasks.map(task => `

        <div class="task-item ${task.completed ? "completed" : ""}">

            <input
                type="checkbox"
                ${task.completed ? "checked" : ""}
                onchange="toggleTask('${task.id}')"
            >

            <div class="task-content">

                <h4>${escapeHTML(task.title)}</h4>

                <p>
                    ${task.time ? formatTime(task.time) : "No time set"}
                    • ${escapeHTML(task.category)}
                </p>

            </div>

        </div>

    `).join("");

}


/* =====================================================
   9. UPCOMING TASKS
===================================================== */

function renderUpcomingTasks() {

    const container = document.getElementById("upcoming-task-list");

    const upcoming = tasks
        .filter(task =>
            !task.archived &&
            !task.completed &&
            task.date &&
            task.date >= getLocalDate()
        )
        .sort((a, b) => {

            const first = `${a.date} ${a.time || "23:59"}`;
            const second = `${b.date} ${b.time || "23:59"}`;

            return first.localeCompare(second);

        })
        .slice(0, 6);

    if (!upcoming.length) {

        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-inbox"></i>
                <p>No upcoming tasks.</p>
            </div>
        `;

        return;

    }

    container.innerHTML = upcoming.map(task => `

        <label class="upcoming-task-item">

            <input
                type="checkbox"
                onchange="toggleTask('${task.id}')"
            >

            <span>${escapeHTML(task.title)}</span>

        </label>

    `).join("");

}


/* =====================================================
   10. CALENDAR
===================================================== */

function generateCalendar(containerId, date, monthLabelId) {

    const container = document.getElementById(containerId);

    const year = date.getFullYear();

    const month = date.getMonth();

    const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const today = getLocalDate();

    const label = document.getElementById(monthLabelId);

    if (label) {

        label.textContent = date.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric"
        });

    }

    let html = "";

    for (let i = 0; i < firstDay; i++) {

        html += `<span></span>`;

    }

    for (let day = 1; day <= daysInMonth; day++) {

        const dateString =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const isToday = dateString === today;

        const isSelected =
            dateString === getLocalDate(selectedDate);

        const hasEvent = tasks.some(task =>
            !task.archived && task.date === dateString
        ) || reminders.some(reminder =>
            reminder.date === dateString
        );

        html += `
            <button
                class="
                    ${isToday ? "today" : ""}
                    ${isSelected && !isToday ? "selected" : ""}
                    ${hasEvent ? "has-event" : ""}
                "
                data-date="${dateString}"
                onclick="selectCalendarDate('${dateString}')"
            >
                ${day}
            </button>
        `;

    }

    container.innerHTML = html;

}


function renderCalendar() {

    generateCalendar(
        "calendar-days",
        currentMonth,
        "calendar-month"
    );

    generateCalendar(
        "full-calendar",
        fullCalendarMonth,
        "full-calendar-month"
    );

}


function selectCalendarDate(date) {

    selectedDate = new Date(date + "T12:00:00");

    renderCalendar();

    const dateTasks = tasks.filter(task =>
        !task.archived && task.date === date
    );

    const events = document.getElementById("calendar-events");

    if (!dateTasks.length) {

        events.innerHTML = `
            <div class="empty-state">
                <p>No tasks scheduled for ${formatDate(date)}.</p>
            </div>
        `;

    } else {

        events.innerHTML = dateTasks.map(task => `

            <div class="task-item">

                <div class="task-content">
                    <h4>${escapeHTML(task.title)}</h4>

                    <p>
                        ${task.time ? formatTime(task.time) : "No time set"}
                    </p>
                </div>

            </div>

        `).join("");

    }

}


document.getElementById("prev-month").addEventListener("click", () => {

    currentMonth.setMonth(currentMonth.getMonth() - 1);

    renderCalendar();

});

document.getElementById("next-month").addEventListener("click", () => {

    currentMonth.setMonth(currentMonth.getMonth() + 1);

    renderCalendar();

});

document.getElementById("full-prev-month").addEventListener("click", () => {

    fullCalendarMonth.setMonth(fullCalendarMonth.getMonth() - 1);

    renderCalendar();

});

document.getElementById("full-next-month").addEventListener("click", () => {

    fullCalendarMonth.setMonth(fullCalendarMonth.getMonth() + 1);

    renderCalendar();

});


/* =====================================================
   11. REMINDERS
===================================================== */

const reminderForm = document.getElementById("reminder-form");

const reminderIdInput = document.createElement("input");

reminderIdInput.type = "hidden";
reminderIdInput.id = "reminder-id";

reminderForm.appendChild(reminderIdInput);


function openReminderModal(reminder = null) {

    reminderForm.reset();

    editingReminderId = reminder ? reminder.id : null;

    reminderIdInput.value = reminder ? reminder.id : "";

    if (reminder) {

        document.getElementById("reminder-title").value = reminder.title;

        document.getElementById("reminder-date").value = reminder.date;

        document.getElementById("reminder-time").value = reminder.time;

        document.getElementById("reminder-repeat").value =
            reminder.repeat || "none";

    }

    openModal("reminder-modal");

}


document.getElementById("add-reminder-button").addEventListener("click", () => {
    openReminderModal();
});

document.getElementById("reminders-add-button").addEventListener("click", () => {
    openReminderModal();
});


reminderForm.addEventListener("submit", event => {

    event.preventDefault();

    const reminder = {

        id: editingReminderId || generateId(),

        title: document.getElementById("reminder-title").value.trim(),

        date: document.getElementById("reminder-date").value,

        time: document.getElementById("reminder-time").value,

        repeat: document.getElementById("reminder-repeat").value,

        completed: false

    };

    if (!reminder.title || !reminder.date || !reminder.time) {
        return;
    }

    if (editingReminderId) {

        const index = reminders.findIndex(item =>
            item.id === editingReminderId
        );

        if (index !== -1) {
            reminders[index] = reminder;
        }

        showMessage("Reminder updated!");

    } else {

        reminders.push(reminder);

        showMessage("Reminder saved!");

    }

    saveData(STORAGE_KEYS.reminders, reminders);

    closeModal("reminder-modal");

    editingReminderId = null;

    refreshAll();

});


function deleteReminder(id) {

    if (!confirm("Delete this reminder?")) return;

    reminders = reminders.filter(item => item.id !== id);

    saveData(STORAGE_KEYS.reminders, reminders);

    refreshAll();

    showMessage("Reminder deleted.");

}


function editReminder(id) {

    const reminder = reminders.find(item => item.id === id);

    if (reminder) {
        openReminderModal(reminder);
    }

}


function renderReminders() {

    const containers = [
        document.getElementById("reminders-list"),
        document.getElementById("dashboard-reminders")
    ];

    containers.forEach((container, index) => {

        const data = reminders.filter(item => !item.completed);

        if (!data.length) {

            container.innerHTML = `
                <div class="empty-state">
                    <i class="fa-regular fa-bell"></i>
                    <p>No reminders scheduled.</p>
                </div>
            `;

            return;

        }

        container.innerHTML = data.map(reminder => `

            <div class="reminder-item">

                <div class="reminder-icon">
                    <i class="fa-regular fa-bell"></i>
                </div>

                <div class="reminder-details">

                    <h4>${escapeHTML(reminder.title)}</h4>

                    <p>
                        ${formatDate(reminder.date)}
                        • ${formatTime(reminder.time)}
                    </p>

                </div>

                ${index === 0 ? `

                    <button class="icon-button"
                        onclick="editReminder('${reminder.id}')"
                        aria-label="Edit reminder">
                        <i class="fa-solid fa-pen"></i>
                    </button>

                    <button class="icon-button"
                        onclick="deleteReminder('${reminder.id}')"
                        aria-label="Delete reminder">
                        <i class="fa-solid fa-trash"></i>
                    </button>

                ` : ""}

            </div>

        `).join("");

    });

}


// ==========================================
// BROWSER NOTIFICATIONS
// ==========================================
let taskFlowRegistration = null;
let notificationsEnabled =
    localStorage.getItem("taskflow_notifications_enabled") === "true";

// Register service worker
async function registerTaskFlowServiceWorker() {
    if (!("serviceWorker" in navigator)) {
        console.warn("Service Workers are not supported.");
        return null;
    }
    try {
        taskFlowRegistration = await navigator.serviceWorker.register(
            "./service-worker.js"
        );
        await navigator.serviceWorker.ready;
        console.log("TaskFlow Service Worker registered.");
        return taskFlowRegistration;
    } catch (error) {
        console.error("Service Worker registration failed:", error);
        return null;
    }
}
// Enable notifications
async function toggleNotifications() {
    if (notificationsEnabled) {
        notificationsEnabled = false;

        localStorage.setItem(
            "taskflow_notifications_enabled",
            "false"
        );

        updateNotificationButtons();
        showMessage("Notifications disabled.");
        return;
    }

    if (!("Notification" in window)) {
        showMessage("Your browser does not support notifications.");
        return;
    }

    if (!window.isSecureContext) {
        showMessage("Notifications require a secure connection.");
        return;
    }

    const registration = await registerTaskFlowServiceWorker();

    if (!registration) {
        showMessage("Unable to set up notifications.");
        return;
    }

    let permission = Notification.permission;

    if (permission === "default") {
        permission = await Notification.requestPermission();
    }

    if (permission !== "granted") {
        showMessage("Notification permission was not granted.");
        return;
    }

    notificationsEnabled = true;

    localStorage.setItem(
        "taskflow_notifications_enabled",
        "true"
    );

    await registration.showNotification("TaskFlow 2.0", {
        body: "Your notifications are enabled.",
        tag: "taskflow-welcome",
        icon: "./taskflow-app-icon.png"
    });

    updateNotificationButtons();
    showMessage("Notifications enabled!");
}
function updateNotificationButtons() {
    const buttonText = notificationsEnabled
        ? "Disable Notifications"
        : "Enable Notifications";

    document.getElementById("enable-notifications").textContent = buttonText;
    document.getElementById("settings-notifications").textContent = buttonText;
}

// Notification buttons
document.getElementById("enable-notifications")
    ?.addEventListener("click", toggleNotifications);

document.getElementById("settings-notifications")
    ?.addEventListener("click", toggleNotifications);

// Check task deadlines and reminders
async function checkReminders() {
    if (
    !notificationsEnabled ||
    !("Notification" in window) ||
    Notification.permission !== "granted"
) {
    return;
}

    if (!taskFlowRegistration) {
        taskFlowRegistration = await registerTaskFlowServiceWorker();
    }

    if (!taskFlowRegistration) return;

    const now = new Date();

    // TASK NOTIFICATIONS
    tasks.forEach(async task => {
        if (
            task.completed ||
            task.archived ||
            !task.date ||
            !task.time
        ) {
            return;
        }

        const dueDate = new Date(`${task.date}T${task.time}:00`);
        const reminderTime = new Date(dueDate.getTime() - 15 * 60 * 1000);

        const earlyKey = `task_${task.id}_15min`;
        const dueKey = `task_${task.id}_due`;

        // 15-minute warning
        if (
            now >= reminderTime &&
            now < dueDate &&
            !notified.includes(earlyKey)
        ) {
            await taskFlowRegistration.showNotification(
                "Task Due in 15 Minutes",
                {
                    body: task.title,
                    tag: earlyKey,
                    icon: "./taskflow-app-icon.png"
                }
            );

            notified.push(earlyKey);
            saveData(STORAGE_KEYS.notified, notified);
        }

        // Due-time notification
        if (
            now >= dueDate &&
            !notified.includes(dueKey)
        ) {
            await taskFlowRegistration.showNotification(
                "Task Due Now",
                {
                    body: task.title,
                    tag: dueKey,
                    icon: "./taskflow-app-icon.png"
                }
            );

            notified.push(dueKey);
            saveData(STORAGE_KEYS.notified, notified);
        }
    });

    // EXISTING REMINDER NOTIFICATIONS
    reminders.forEach(async reminder => {
        if (reminder.completed) return;

        const [hours, minutes] = reminder.time.split(":");
        const reminderDate = new Date(reminder.date + "T00:00:00");

        reminderDate.setHours(Number(hours), Number(minutes), 0, 0);

        const key = `${reminder.id}_${getLocalDate(reminderDate)}`;

        if (now >= reminderDate && !notified.includes(key)) {
            await taskFlowRegistration.showNotification(
                "TaskFlow Reminder",
                {
                    body: reminder.title,
                    tag: key,
                    icon: "./taskflow-app-icon.png"
                }
            );

            notified.push(key);
            saveData(STORAGE_KEYS.notified, notified);

            if (reminder.repeat === "daily") {
                reminderDate.setDate(reminderDate.getDate() + 1);
                reminder.date = getLocalDate(reminderDate);
            } else if (reminder.repeat === "weekly") {
                reminderDate.setDate(reminderDate.getDate() + 7);
                reminder.date = getLocalDate(reminderDate);
            } else if (reminder.repeat === "monthly") {
                reminderDate.setMonth(reminderDate.getMonth() + 1);
                reminder.date = getLocalDate(reminderDate);
            }
        }
    });

    saveData(STORAGE_KEYS.reminders, reminders);
}

// Register when the page loads
registerTaskFlowServiceWorker();
if ("Notification" in window && Notification.permission === "granted") {
    document.getElementById("enable-notifications").textContent = "Disable Notifications";
    document.getElementById("settings-notifications").textContent = "Disable Notifications";
}


/* =====================================================
   12. NOTES
===================================================== */

function openNoteModal(note = null) {

    document.getElementById("note-form").reset();

    editingNoteId = note ? note.id : null;

    if (note) {

        document.getElementById("note-title").value = note.title;

        document.getElementById("note-content").value = note.content;

    }

    openModal("note-modal");

}


document.getElementById("add-note-button").addEventListener("click", () => {
    openNoteModal();
});


document.getElementById("note-form").addEventListener("submit", event => {

    event.preventDefault();

    const note = {

        id: editingNoteId || generateId(),

        title: document.getElementById("note-title").value.trim(),

        content: document.getElementById("note-content").value.trim(),

        updatedAt: new Date().toISOString()

    };

    if (!note.title || !note.content) return;

    if (editingNoteId) {

        const index = notes.findIndex(item => item.id === editingNoteId);

        if (index !== -1) {
            notes[index] = note;
        }

        showMessage("Note updated!");

    } else {

        notes.push(note);

        showMessage("Note saved!");

    }

    saveData(STORAGE_KEYS.notes, notes);

    closeModal("note-modal");

    editingNoteId = null;

    renderNotes();

});


function renderNotes() {

    const container = document.getElementById("notes-grid");
   const workspaceContainer = document.getElementById("workspace-notes");
                                             

    const search = document.getElementById("note-search").value.toLowerCase();

    const filtered = notes.filter(note =>
        note.title.toLowerCase().includes(search) ||
        note.content.toLowerCase().includes(search)
    );

    if (!filtered.length) {

        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-note-sticky"></i>
                <h3>No notes found</h3>
                <p>Create a note to get started.</p>
            </div>
        `;

       if (workspaceContainer) {
    workspaceContainer.innerHTML = `
        <div class="empty-state">
            <p>No notes yet.</p>
            <button onclick="navigateToPage('notes')">
                Create a note
            </button>
        </div>
    `;
}

        return;

    }

    container.innerHTML = filtered.map(note => `

        <div class="note-card">

            <h3>${escapeHTML(note.title)}</h3>

            <p>${escapeHTML(note.content)}</p>

            <div class="note-actions">

                <button onclick="editNote('${note.id}')">
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button onclick="deleteNote('${note.id}')">
                    <i class="fa-solid fa-trash"></i>
                </button>

            </div>

        </div>

    `).join("");

   if (workspaceContainer) {
    workspaceContainer.innerHTML = notes.slice(0, 3).map(note => `
        <div class="note-card"
             onclick="navigateToPage('notes')"
             style="cursor:pointer;">

            <h3>${escapeHTML(note.title)}</h3>

            <p>${escapeHTML(note.content.substring(0, 100))}</p>

        </div>
    `).join("");
}

}


function editNote(id) {

    const note = notes.find(item => item.id === id);

    if (note) {
        openNoteModal(note);
    }

}


function deleteNote(id) {

    if (!confirm("Delete this note?")) return;

    notes = notes.filter(note => note.id !== id);

    saveData(STORAGE_KEYS.notes, notes);

    renderNotes();

    showMessage("Note deleted.");

}


document.getElementById("note-search").addEventListener("input", renderNotes);


/* =====================================================
   13. GOALS
===================================================== */

function openGoalModal(type = "monthly") {

    document.getElementById("goal-form").reset();

    document.getElementById("goal-type").value = type;

    openModal("goal-modal");

}


document.getElementById("add-goal-button").addEventListener("click", () => {
    openGoalModal("monthly");
});

document.getElementById("add-weekly-goal-button").addEventListener("click", () => {
    openGoalModal("weekly");
});

document.getElementById("add-goal-page-button").addEventListener("click", () => {
    openGoalModal("monthly");
});


document.getElementById("goal-form").addEventListener("submit", event => {

    event.preventDefault();

    const goal = {

        id: generateId(),

        title: document.getElementById("goal-title").value.trim(),

        type: document.getElementById("goal-type").value,

        target: Number(document.getElementById("goal-target").value),

        progress: 0

    };

    if (!goal.title || goal.target < 1) return;

    goals.push(goal);

    saveData(STORAGE_KEYS.goals, goals);

    closeModal("goal-modal");

    renderGoals();

    showMessage("Goal created successfully!");

});


function updateGoal(id, amount) {

    const goal = goals.find(item => item.id === id);

    if (!goal) return;

    goal.progress = Math.max(
        0,
        Math.min(goal.target, goal.progress + amount)
    );

    saveData(STORAGE_KEYS.goals, goals);

    renderGoals();

}


function deleteGoal(id) {

    if (!confirm("Delete this goal?")) return;

    goals = goals.filter(goal => goal.id !== id);

    saveData(STORAGE_KEYS.goals, goals);

    renderGoals();

}


function renderGoalCards(type) {

    const filtered = goals.filter(goal => goal.type === type);

    if (!filtered.length) {

        return `
            <div class="empty-state">
                <p>No ${type} goals yet.</p>
            </div>
        `;

    }

    return filtered.map(goal => {

        const percentage = Math.round(
            (goal.progress / goal.target) * 100
        );

        return `

            <div class="goal-item">

                <div class="goal-item-header">

                    <span>${escapeHTML(goal.title)}</span>

                    <span>${goal.progress}/${goal.target}</span>

                </div>

                <div class="goal-progress">
                    <div style="width:${percentage}%"></div>
                </div>

                <div class="goal-actions" style="margin-top:10px;">

                    <button
                        class="secondary-button"
                        onclick="updateGoal('${goal.id}', 1)">
                        + Progress
                    </button>

                    <button
                        class="secondary-button"
                        onclick="deleteGoal('${goal.id}')">
                        Delete
                    </button>

                </div>

            </div>

        `;

    }).join("");

}


function renderGoals() {

    document.getElementById("monthly-goals-list").innerHTML =
        renderGoalCards("monthly");

    document.getElementById("weekly-goals-list").innerHTML =
        renderGoalCards("weekly");

    const container = document.getElementById("goals-grid");
   const workspaceContainer = document.getElementById("workspace-goals");

    if (!goals.length) {

        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-bullseye"></i>
                <h3>No goals created</h3>
                <p>Start setting goals for yourself.</p>
            </div>
        `;

       if (workspaceContainer) {
    workspaceContainer.innerHTML = `
        <div class="empty-state">
            <p>No goals created yet.</p>
            <button onclick="navigateToPage('goals')">
                Create a goal
            </button>
        </div>
    `;
}

        return;

    }

    container.innerHTML = goals.map(goal => {

        const percentage = Math.round(
            (goal.progress / goal.target) * 100
        );

        return `

            <div class="goal-card">

                <h3>${escapeHTML(goal.title)}</h3>

                <p>${escapeHTML(goal.type)} goal</p>

                <div class="goal-progress" style="margin-top:15px;">
                    <div style="width:${percentage}%"></div>
                </div>

                <p style="margin-top:10px;">
                    ${goal.progress} of ${goal.target} completed
                </p>

                <div class="goal-actions">

                    <button onclick="updateGoal('${goal.id}', 1)">
                        + Progress
                    </button>

                    <button onclick="deleteGoal('${goal.id}')">
                        Delete
                    </button>

                </div>

            </div>

        `;

    }).join("");

   if (workspaceContainer) {
    workspaceContainer.innerHTML = goals.map(goal => {

        const percentage = Math.round(
            (goal.progress / goal.target) * 100
        );

        return `
            <div class="goal-card"
                 onclick="navigateToPage('goals')"
                 style="cursor:pointer;">

                <h3>${escapeHTML(goal.title)}</h3>

                <p>${escapeHTML(goal.type)} goal</p>

                <div class="goal-progress">
                    <div style="width:${percentage}%"></div>
                </div>

                <p>${goal.progress} of ${goal.target} completed</p>

            </div>
        `;

    }).join("");
}

}


/* =====================================================
   14. PROJECT MANAGEMENT
===================================================== */

document.getElementById("add-project-button").addEventListener("click", () => {

    document.getElementById("project-form").reset();

    openModal("project-modal");

});


document.getElementById("project-form").addEventListener("submit", event => {

    event.preventDefault();

    const project = {

        id: generateId(),

        name: document.getElementById("project-name").value.trim(),

        description: document.getElementById("project-description").value.trim(),

        deadline: document.getElementById("project-date").value,

        createdAt: new Date().toISOString()

    };

    if (!project.name) return;

    projects.push(project);

    saveData(STORAGE_KEYS.projects, projects);

    closeModal("project-modal");

    renderProjects();

    showMessage("Project created!");

});


function deleteProject(id) {

    if (!confirm("Delete this project?")) return;

    projects = projects.filter(project => project.id !== id);

    saveData(STORAGE_KEYS.projects, projects);

    renderProjects();

}


function renderProjects() {

    const container = document.getElementById("projects-grid");
   const workspaceContainer = document.getElementById("workspace-projects");

    if (!projects.length) {

       
    container.innerHTML = `
      <div class="empty-state">
                <i class="fa-solid fa-folder-open"></i>
                <h3>No projects yet</h3>
                <p>Create your first personal project.</p>
            </div>
        `;
       if (workspaceContainer) {
    workspaceContainer.innerHTML = `
        <div class="empty-state">
            <p>No projects yet.</p>
            <button onclick="navigateToPage('projects')">
                Create a project
            </button>
        </div>
    `;
}
        return;

    }

    container.innerHTML = projects.map(project => `

        <div class="project-card">

            <i class="fa-solid fa-folder" style="color:#665E39;font-size:22px;"></i>

            <h3 style="margin-top:15px;">
                ${escapeHTML(project.name)}
            </h3>

            <p>${escapeHTML(project.description)}</p>

            <p style="margin-top:10px;">
                ${project.deadline ? "Deadline: " + formatDate(project.deadline) : "No deadline"}
            </p>

            <div class="project-actions">

                <button onclick="deleteProject('${project.id}')">
                    <i class="fa-solid fa-trash"></i>
                    Delete
                </button>

            </div>

        </div>

    `).join("");

       if (workspaceContainer) {
        workspaceContainer.innerHTML = projects.map(project => `
            <div class="project-card"
                 onclick="navigateToPage('projects')"
                 style="cursor:pointer;">

                <h3>${escapeHTML(project.name)}</h3>
                <p>${escapeHTML(project.description)}</p>

            </div>
        `).join("");
    }

}


/* =====================================================
   15. ARCHIVE
===================================================== */

function renderArchive() {

    const container = document.getElementById("archive-list");

    const archived = tasks.filter(task => task.archived);

    if (!archived.length) {

        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-box-archive"></i>
                <p>Your archive is empty.</p>
            </div>
        `;

        return;

    }

    container.innerHTML = archived.map(task => `

        <div class="task-item">

            <div class="task-content">

                <h4>${escapeHTML(task.title)}</h4>

                <p>${escapeHTML(task.category)}</p>

            </div>

            <button
                class="secondary-button"
                onclick="restoreTask('${task.id}')">
                Restore
            </button>

            <button
                class="secondary-button"
                onclick="deleteTask('${task.id}')">
                Delete
            </button>

        </div>

    `).join("");

}


function restoreTask(id) {

    const task = tasks.find(item => item.id === id);

    if (!task) return;

    task.archived = false;

    saveData(STORAGE_KEYS.tasks, tasks);

    refreshAll();

    showMessage("Task restored!");

}


/* =====================================================
   16. POMODORO TIMER
===================================================== */

let timerDuration = 25 * 60;

let timerRemaining = timerDuration;

let timerInterval = null;

let timerRunning = false;


function updateTimerDisplay() {

    const minutes = Math.floor(timerRemaining / 60);

    const seconds = timerRemaining % 60;

    const formatted =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    document.getElementById("timer-display").textContent = formatted;

    document.getElementById("full-timer-display").textContent = formatted;

}


function startTimer() {

    if (timerRunning) return;

    timerRunning = true;

    document.getElementById("timer-status").textContent =
        "Stay focused. You've got this!";

    timerInterval = setInterval(() => {

        if (timerRemaining > 0) {

            timerRemaining--;

            updateTimerDisplay();

        } else {

            clearInterval(timerInterval);

            timerRunning = false;

            document.getElementById("timer-status").textContent =
                "Focus session completed! Take a break.";

            showMessage("Congratulations! Focus session completed.");

            if (
                "Notification" in window &&
                Notification.permission === "granted"
            ) {

                new Notification("TaskFlow 2.0", {
                    body: "Your Pomodoro session is complete!"
                });

            }

        }

    }, 1000);

}


function pauseTimer() {

    clearInterval(timerInterval);

    timerRunning = false;

    document.getElementById("timer-status").textContent =
        "Timer paused.";

}


function resetTimer() {

    clearInterval(timerInterval);

    timerRunning = false;

    timerRemaining = timerDuration;

    updateTimerDisplay();

    document.getElementById("timer-status").textContent =
        "Ready for a focused session?";

}


document.getElementById("start-timer").addEventListener("click", startTimer);

document.getElementById("full-start-timer").addEventListener("click", startTimer);

document.getElementById("pause-timer").addEventListener("click", pauseTimer);

document.getElementById("full-pause-timer").addEventListener("click", pauseTimer);

document.getElementById("reset-timer").addEventListener("click", resetTimer);

document.getElementById("full-reset-timer").addEventListener("click", resetTimer);


/* =====================================================
   17. DARK MODE
===================================================== */

function setTheme(theme) {

    document.body.classList.toggle("dark-mode", theme === "dark");

    localStorage.setItem(STORAGE_KEYS.theme, theme);

    const icon = document.querySelector("#theme-toggle i");

    const text = document.querySelector("#theme-toggle span");

    if (icon) {

        icon.className = theme === "dark"
            ? "fa-solid fa-sun"
            : "fa-solid fa-moon";

    }

    if (text) {

        text.textContent = theme === "dark"
            ? "Light Mode"
            : "Dark Mode";

    }

}


function toggleTheme() {

    const dark = document.body.classList.contains("dark-mode");

    setTheme(dark ? "light" : "dark");

}


document.getElementById("theme-toggle").addEventListener("click", toggleTheme);

document.getElementById("settings-theme-toggle").addEventListener("click", toggleTheme);


/* =====================================================
   18. DAILY AFFIRMATIONS
===================================================== */

const affirmations = [

    "Small steps every day lead to remarkable results.",

    "You are capable of achieving great things.",

    "Progress is better than perfection.",

    "Your consistency today builds your success tomorrow.",

    "Focus on what you can control.",

    "Every new day is another opportunity to improve.",

    "Believe in your ability to grow.",

    "Stay patient. Stay focused. Keep moving forward.",

    "Your future is built by the actions you take today.",

    "You don't have to be perfect. You just have to keep going."

];


document.getElementById("new-affirmation").addEventListener("click", () => {

    const random = Math.floor(Math.random() * affirmations.length);

    document.getElementById("daily-affirmation").textContent =
        affirmations[random];

});


/* =====================================================
   19. SEARCH AND FILTERS
===================================================== */

document.getElementById("task-search").addEventListener("input", renderTasks);

document.getElementById("task-filter").addEventListener("change", renderTasks);

document.getElementById("priority-filter").addEventListener("change", renderTasks);


/* =====================================================
   20. NOTIFICATION BUTTON
===================================================== */

document.getElementById("notification-button").addEventListener("click", () => {

    navigateToPage("reminders");

});


/* =====================================================
   21. CURRENT DATE
===================================================== */

function displayCurrentDate() {

    const now = new Date();

    document.getElementById("current-date").textContent =
        now.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        });

}


/* =====================================================
   22. REFRESH APPLICATION
===================================================== */

function refreshAll() {

    updateStatistics();

    renderTasks();

    renderDailyTasks();

    renderFullDay();

    renderUpcomingTasks();

    renderCalendar();

    renderReminders();

    renderNotes();

    renderGoals();

    renderProjects();

   renderWorkspaceOverview();

    renderArchive();

}


/* =====================================================
   23. APPLICATION INITIALISATION
===================================================== */

function initialiseTaskFlow() {
   updateNotificationButtons();

    // Restore theme

    const savedTheme =
        localStorage.getItem(STORAGE_KEYS.theme) || "light";

    setTheme(savedTheme);


    // Display current date

    displayCurrentDate();


    // Display calendar

    renderCalendar();


    // Display all application data

    refreshAll();


    // Update reminders periodically

    checkReminders();

    setInterval(checkReminders, 30000);


    // Update date every minute

    setInterval(displayCurrentDate, 60000);


    // Restore selected page

    const page = window.location.hash.replace("#", "");

    if (
        page &&
        document.getElementById(page)?.classList.contains("page-section")
    ) {

        navigateToPage(page);

    } else {

        navigateToPage("dashboard");

    }


    // Initialise timer

    updateTimerDisplay();


    console.log("TaskFlow 2.0 successfully initialised.");

}


/* START APPLICATION */

document.addEventListener("DOMContentLoaded", initialiseTaskFlow);

// ==========================================
// WORKSPACE PRODUCTIVITY OVERVIEW
// ==========================================

function renderWorkspaceOverview() {

    const container = document.getElementById("workspace-overview");

    if (!container) return;

    const activeTasks = tasks.filter(task => !task.archived);

    const total = activeTasks.length;

    const completed = activeTasks.filter(task => task.completed).length;

    const pending = total - completed;

    const percentage = total
        ? Math.round((completed / total) * 100)
        : 0;

    container.innerHTML = `
        <div class="workspace-stat">
            <h3>${total}</h3>
            <p>Total Tasks</p>
        </div>

        <div class="workspace-stat">
            <h3>${completed}</h3>
            <p>Completed Tasks</p>
        </div>

        <div class="workspace-stat">
            <h3>${pending}</h3>
            <p>Pending Tasks</p>
        </div>

        <div class="workspace-stat">
            <h3>${percentage}%</h3>
            <p>Completion Rate</p>
        </div>

        <div class="goal-progress">
            <div style="width: ${percentage}%"></div>
        </div>
    `;
}

// ==========================================
// TASKFLOW LOADING SCREEN
// ==========================================

window.addEventListener("load", () => {

    setTimeout(() => {

        const loadingScreen = document.getElementById("loading-screen");

        if (loadingScreen) {
            loadingScreen.classList.add("hidden");
        }

    }, 500);

});

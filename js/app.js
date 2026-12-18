// ======================================
// MOCO - MAIN APPLICATION
// Browser storage is local to this device/browser.
// ======================================
"use strict";

// STORAGE HELPERS
function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error("MOCO could not save data:", error);
        return false;
    }
}

function getData(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
    } catch (error) {
        console.error("MOCO could not read data:", error);
        return fallback;
    }
}

function todayKey() {
    const date = new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

// WELCOME + NAVIGATION
const pageNames = {
    home: "Home",
    mindspace: "Mindspace",
    flowboard: "Flowboard",
    planner: "Planner",
    focus: "Focus",
    creative: "Creative Space",
    unplug: "Unplug"
};

function showPage(name) {
    if (!pageNames[name]) return;
    const page = document.getElementById(`page-${name}`);
    if (!page) return;

    document.querySelectorAll(".page").forEach(p => p.classList.remove("active-page"));
    page.classList.add("active-page");

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle("active", button.dataset.page === name);
    });

    setText("current-section", pageNames[name]);
    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("enter-button")?.addEventListener("click", () => {
    document.getElementById("welcome-screen")?.classList.add("hidden");
    document.getElementById("app-screen")?.classList.remove("hidden");
    showPage("home");
});

document.addEventListener("click", event => {
    const control = event.target.closest("[data-page]");
    if (!control) return;
    event.preventDefault();
    showPage(control.dataset.page);
});

const dateNode = document.getElementById("today-date");
if (dateNode) {
    dateNode.textContent = new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long"
    });
}

// MOOD CHECK-IN
function chooseMood(mood) {
    const history = getData("moco-mood-history", []);
    const today = todayKey();
    const index = history.findIndex(entry => entry.date === today);
    const entry = {
        mood,
        date: today,
        updatedAt: new Date().toISOString()
    };

    if (index >= 0) history[index] = entry;
    else history.unshift(entry);

    const saved = saveData("moco-mood-history", history) &&
                  saveData("moco-mood", mood);

    document.querySelectorAll(".mood-button").forEach(button => {
        button.classList.toggle("selected", button.dataset.mood === mood);
    });

    const messages = {
        Happy: "It's lovely that you're feeling happy. Enjoy this moment. ♡",
        Calm: "Give yourself permission to enjoy this peaceful moment. 🌿",
        Okay: "An ordinary day is still a day worth living. You're doing fine. ♡",
        Tired: "It's okay to slow down. Rest is part of growing. ☁️",
        Stressed: "Take a breath. You don't need to solve everything at once. 🌱"
    };

    setText("home-mood-result", messages[mood] || `Today's check-in: ${mood}.`);
    setText("mindspace-mood-result", messages[mood] || `You selected ${mood}.`);

    if (!saved) {
        setText("home-mood-result", "Could not save this check-in. Check browser storage settings.");
    }
}

document.querySelectorAll(".mood-button").forEach(button => {
    button.addEventListener("click", () => chooseMood(button.dataset.mood));
});

const oldMood = getData("moco-mood", null);
if (oldMood) {
    document.querySelectorAll(".mood-button").forEach(button => {
        button.classList.toggle("selected", button.dataset.mood === oldMood);
    });
    setText("home-mood-result", `Today's check-in: ${oldMood}. Thank you for checking in. ♡`);
    setText("mindspace-mood-result", `You selected ${oldMood}. Give yourself a little kindness today. ♡`);
}

// REUSABLE HISTORY DISPLAY + SAVE
function renderTextHistory(containerId, entries, emptyMessage, limit = 5) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.replaceChildren();

    if (!entries.length) {
        container.textContent = emptyMessage;
        return;
    }

    entries.slice(0, limit).forEach(entry => {
        const paragraph = document.createElement("p");
        paragraph.textContent = `${entry.date || ""} — ${entry.text}`;
        container.appendChild(paragraph);
    });
}

function saveTextEntry(key, inputId, statusId, historyId, emptyMessage, successMessage) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const text = input.value.trim();

    if (!text) {
        setText(statusId, emptyMessage);
        return;
    }

    const entries = getData(key, []);
    entries.unshift({
        text,
        date: todayKey(),
        createdAt: new Date().toISOString()
    });

    if (!saveData(key, entries)) {
        setText(statusId, "Could not save. Check your browser storage settings.");
        return;
    }

    input.value = "";
    setText(statusId, successMessage);

    if (historyId) {
        renderTextHistory(historyId, entries, "Nothing saved here yet.");
    }
}

// REFLECTIONS + SMALL WINS
document.getElementById("save-reflection")?.addEventListener("click", () => {
    saveTextEntry(
        "moco-reflection-history",
        "reflection-input",
        "reflection-status",
        "reflection-history",
        "Write something first.",
        "Your reflection is saved on this device. ♡"
    );
});

document.getElementById("save-win")?.addEventListener("click", () => {
    saveTextEntry(
        "moco-win-history",
        "win-input",
        "win-status",
        "win-history",
        "Add one little thing you're proud of.",
        "Your little win is saved. ♡"
    );
});

renderTextHistory(
    "reflection-history",
    getData("moco-reflection-history", []),
    "Your reflections will appear here."
);

renderTextHistory(
    "win-history",
    getData("moco-win-history", []),
    "Your small wins will appear here."
);

// DAILY WELLBEING
let wellbeingHistory = getData("moco-wellbeing-history", []);
if (!Array.isArray(wellbeingHistory)) wellbeingHistory = [];

function renderWellbeing() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const recent = wellbeingHistory.filter(entry => {
        const entryDate = new Date(`${entry.date}T00:00:00`);
        const age = Math.floor((midnight - entryDate) / 86400000);
        return Number.isFinite(age) && age >= 0 && age < 7;
    });

    const history = document.getElementById("wellbeing-history");
    if (history) {
        history.replaceChildren();

        if (!recent.length) {
            history.textContent = "No check-ins yet. Start whenever you're ready.";
        } else {
            recent.slice(0, 7).forEach(entry => {
                const p = document.createElement("p");
                p.textContent =
                    `${entry.date} — Energy: ${entry.energy}/5 | ` +
                    `Stress: ${entry.stress}/5 | Sleep: ${entry.sleep} hours`;
                history.appendChild(p);
            });
        }

        const gratitude = getData("moco-gratitude-history", []);

        if (gratitude.length) {
            const heading = document.createElement("h3");
            heading.textContent = "Recent gratitude entries";
            history.appendChild(heading);

            gratitude.slice(0, 5).forEach(entry => {
                const p = document.createElement("p");
                p.textContent = `${entry.date}: ${entry.text}`;
                history.appendChild(p);
            });
        }
    }
}

document.getElementById("save-wellbeing")?.addEventListener("click", () => {
    const energy = Number(document.getElementById("energy-level").value);
    const stress = Number(document.getElementById("stress-level").value);
    const sleepField = document.getElementById("sleep-hours");
    const sleep = Number(sleepField.value);

    if (
        sleepField.value.trim() === "" ||
        !Number.isFinite(sleep) ||
        sleep < 0 ||
        sleep > 24
    ) {
        setText("wellbeing-status", "Please enter sleep between 0 and 24 hours.");
        return;
    }

    const today = todayKey();
    const index = wellbeingHistory.findIndex(entry => entry.date === today);

    const entry = {
        date: today,
        energy,
        stress,
        sleep,
        updatedAt: new Date().toISOString()
    };

    if (index >= 0) wellbeingHistory[index] = entry;
    else wellbeingHistory.unshift(entry);

    if (saveData("moco-wellbeing-history", wellbeingHistory)) {
        setText("wellbeing-status", "Your wellbeing check-in is saved on this device. ♡");
        renderWellbeing();
    } else {
        setText("wellbeing-status", "Could not save. Check your browser storage settings.");
    }
});

document.getElementById("save-gratitude")?.addEventListener("click", () => {
    saveTextEntry(
        "moco-gratitude-history",
        "gratitude-input",
        "gratitude-status",
        null,
        "Write one little thing first.",
        "Your gratitude entry is saved. ♡"
    );

    renderWellbeing();
});

const todayWellbeing = wellbeingHistory.find(entry => entry.date === todayKey());

if (todayWellbeing) {
    document.getElementById("energy-level").value = todayWellbeing.energy;
    document.getElementById("stress-level").value = todayWellbeing.stress;
    document.getElementById("sleep-hours").value = todayWellbeing.sleep;
}

renderWellbeing();

// FLOWBOARD
let notes = getData("moco-notes", []);
if (!Array.isArray(notes)) notes = [];

notes = notes.map(note => {
    if (typeof note === "string") {
        return {
            text: note,
            category: "Ideas",
            pinned: false,
            createdAt: new Date().toISOString()
        };
    }

    return {
        ...note,
        text: String(note.text || ""),
        category: note.category || "Ideas",
        pinned: Boolean(note.pinned)
    };
});

function renderNotes() {
    const board = document.getElementById("notes-board");
    if (!board) return;

    board.replaceChildren();

    const query = (document.getElementById("note-search")?.value || "")
        .trim()
        .toLowerCase();

    const visibleNotes = notes
        .map((note, index) => ({ note, index }))
        .filter(({ note }) =>
            !query ||
            note.text.toLowerCase().includes(query) ||
            String(note.category || "").toLowerCase().includes(query)
        )
        .sort((a, b) => Number(b.note.pinned) - Number(a.note.pinned));

    if (!visibleNotes.length) {
        const empty = document.createElement("p");
        empty.className = "muted-text";
        empty.textContent = query
            ? "No notes match your search."
            : "Your board is waiting for its first idea. ♡";
        board.appendChild(empty);
        return;
    }

    visibleNotes.forEach(({ note, index }) => {
        const card = document.createElement("article");
        card.className = "sticky-note";

        const top = document.createElement("div");
        top.className = "note-topline";

        const category = document.createElement("span");
        category.className = "note-category";
        category.textContent = note.category || "Ideas";

        const pinLabel = document.createElement("span");
        pinLabel.className = "note-pin-label";
        pinLabel.textContent = note.pinned ? "📌 Pinned" : "";

        top.append(category, pinLabel);

        const content = document.createElement("p");
        content.className = "note-content";
        content.textContent = note.text;

        const actions = document.createElement("div");
        actions.className = "note-actions";

        const edit = document.createElement("button");
        edit.type = "button";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => {
            const updated = window.prompt("Edit your note:", note.text);
            if (updated === null) return;
            if (!updated.trim()) {
                window.alert("A note cannot be empty.");
                return;
            }
            notes[index].text = updated.trim();
            saveData("moco-notes", notes);
            renderNotes();
        });

        const pin = document.createElement("button");
        pin.type = "button";
        pin.textContent = note.pinned ? "Unpin" : "Pin";
        pin.addEventListener("click", () => {
            notes[index].pinned = !notes[index].pinned;
            saveData("moco-notes", notes);
            renderNotes();
        });

        const convert = document.createElement("button");
        convert.type = "button";
        convert.textContent = "Make a task";
        convert.addEventListener("click", () => {
            const categoryForTask = ["Study", "Career", "Personal"].includes(note.category)
                ? note.category
                : "Other";

            tasks.push({
                text: note.text,
                done: false,
                category: categoryForTask,
                priority: "Medium",
                deadline: "",
                createdAt: new Date().toISOString()
            });

            if (saveData("moco-tasks", tasks)) {
                setText("note-status", "Added to your Planner. ♡");
                renderTasks();
                window.refreshMocoMyDay?.();
            }
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Delete";
        remove.addEventListener("click", () => {
            if (!window.confirm("Delete this note?")) return;
            notes.splice(index, 1);
            saveData("moco-notes", notes);
            renderNotes();
        });

        actions.append(edit, pin, convert, remove);
        card.append(top, content, actions);
        board.appendChild(card);
    });
}

document.getElementById("add-note")?.addEventListener("click", () => {
    const input = document.getElementById("note-input");
    const text = input?.value.trim() || "";

    if (!text) {
        setText("note-status", "Write an idea first.");
        return;
    }

    notes.unshift({
        text,
        category: document.getElementById("note-category")?.value || "Ideas",
        pinned: false,
        createdAt: new Date().toISOString()
    });

    if (saveData("moco-notes", notes)) {
        input.value = "";
        setText("note-status", "Your note has been added. ♡");
        renderNotes();
    } else {
        setText("note-status", "Could not save your note. Check browser storage.");
    }
});

document.getElementById("note-search")?.addEventListener("input", renderNotes);
saveData("moco-notes", notes);
renderNotes();

// PLANNER
let tasks = getData("moco-tasks", []);
if (!Array.isArray(tasks)) tasks = [];

tasks = tasks.map(task => {
    if (typeof task === "string") {
        return {
            text: task,
            done: false,
            category: "Other",
            priority: "Medium",
            deadline: ""
        };
    }

    return {
        ...task,
        text: String(task.text || ""),
        done: Boolean(task.done),
        category: task.category || "Other",
        priority: task.priority || "Medium",
        deadline: task.deadline || ""
    };
});

let activeTaskFilter = "all";

function renderTasks() {
    const list = document.getElementById("task-list");
    if (!list) return;

    list.replaceChildren();

    const visibleTasks = tasks
        .map((task, index) => ({ task, index }))
        .filter(({ task }) => {
            if (activeTaskFilter === "pending") return !task.done;
            if (activeTaskFilter === "completed") return task.done;
            return true;
        });

    if (!visibleTasks.length) {
        const empty = document.createElement("li");
        empty.className = "muted-text";
        empty.textContent = tasks.length
            ? "Nothing in this filter yet."
            : "No tasks yet. Start with one small step.";
        list.appendChild(empty);
    }

    visibleTasks.forEach(({ task, index }) => {
        const item = document.createElement("li");
        item.className = "task-item";

        if (task.done) item.classList.add("done");

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.done;
        checkbox.setAttribute("aria-label", `Mark ${task.text} as complete`);

        checkbox.addEventListener("change", () => {
            tasks[index].done = checkbox.checked;
            saveData("moco-tasks", tasks);
            renderTasks();
            window.refreshMocoMyDay?.();
        });

        const details = document.createElement("div");
        details.className = "task-details";

        const title = document.createElement("strong");
        title.textContent = task.text;

        const meta = document.createElement("small");
        const metaParts = [
            task.category || "Other",
            `${task.priority || "Medium"} priority`
        ];

        if (task.deadline) metaParts.push(`Due ${task.deadline}`);
        meta.textContent = metaParts.join(" · ");

        details.append(title, meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const edit = document.createElement("button");
        edit.type = "button";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => {
            const updated = window.prompt("Edit your task:", task.text);
            if (updated === null) return;
            if (!updated.trim()) {
                window.alert("A task cannot be empty.");
                return;
            }
            tasks[index].text = updated.trim();
            saveData("moco-tasks", tasks);
            renderTasks();
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Delete";
        remove.addEventListener("click", () => {
            if (!window.confirm("Delete this task?")) return;
            tasks.splice(index, 1);
            saveData("moco-tasks", tasks);
            renderTasks();
            window.refreshMocoMyDay?.();
        });

        actions.append(edit, remove);
        item.append(checkbox, details, actions);
        list.appendChild(item);
    });

    const completed = tasks.filter(task => task.done).length;

    setText(
        "task-count",
        tasks.length
            ? `${completed} of ${tasks.length} tasks completed · ${tasks.length - completed} remaining`
            : "No tasks yet. Start with one small step."
    );

    document.querySelectorAll("[data-task-filter]").forEach(button => {
        button.classList.toggle("active", button.dataset.taskFilter === activeTaskFilter);
    });
}

function addTask() {
    const input = document.getElementById("task-input");
    const text = input?.value.trim() || "";

    if (!text) {
        setText("task-status", "Write a task first.");
        return;
    }

    tasks.unshift({
        text,
        done: false,
        category: document.getElementById("task-category")?.value || "Other",
        priority: document.getElementById("task-priority")?.value || "Medium",
        deadline: document.getElementById("task-deadline")?.value || "",
        createdAt: new Date().toISOString()
    });

    if (saveData("moco-tasks", tasks)) {
        input.value = "";

        const deadline = document.getElementById("task-deadline");
        if (deadline) deadline.value = "";

        const priority = document.getElementById("task-priority");
        if (priority) priority.value = "Medium";

        activeTaskFilter = "all";
        setText("task-status", "Your task has been added. ♡");
        renderTasks();
        window.refreshMocoMyDay?.();
    } else {
        setText("task-status", "Could not save your task. Check browser storage.");
    }
}

document.getElementById("add-task")?.addEventListener("click", addTask);

document.getElementById("task-input")?.addEventListener("keydown", event => {
    if (event.key === "Enter") addTask();
});

document.querySelectorAll("[data-task-filter]").forEach(button => {
    button.addEventListener("click", () => {
        activeTaskFilter = button.dataset.taskFilter;
        renderTasks();
    });
});

saveData("moco-tasks", tasks);
renderTasks();

// FOCUS TIMER — base controls are enhanced in Part 2.
const FOCUS_SECONDS = 25 * 60;
let remainingSeconds = FOCUS_SECONDS;
let timerInterval = null;

function updateTimer() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    setText(
        "timer-display",
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    );
}

document.getElementById("start-timer")?.addEventListener("click", () => {
    if (timerInterval !== null) return;

    if (remainingSeconds <= 0) remainingSeconds = FOCUS_SECONDS;

    setText("timer-message", "You're doing great. Stay with one thing.");

    timerInterval = setInterval(() => {
        remainingSeconds--;
        updateTimer();

        if (remainingSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            setText("timer-message", "Session complete! Time for a little break. ♡");
        }
    }, 1000);
});

document.getElementById("pause-timer")?.addEventListener("click", () => {
    if (timerInterval !== null) clearInterval(timerInterval);

    timerInterval = null;
    setText("timer-message", "Paused. Take your time.");
});

document.getElementById("reset-timer")?.addEventListener("click", () => {
    if (timerInterval !== null) clearInterval(timerInterval);

    timerInterval = null;
    remainingSeconds = FOCUS_SECONDS;

    updateTimer();
    setText("timer-message", "One thing at a time.");
});

updateTimer();

// CREATIVE SPACE
const prompts = [
    "Write about a place where you feel completely at peace.",
    "If you could learn any skill without worrying about time, what would it be?",
    "Describe a small moment that made you smile recently.",
    "Imagine your ideal ordinary day. What would it look like?",
    "Write a letter to your future self.",
    "Create a story beginning with: 'One morning, everything felt different...'",
    "Draw or describe something that represents who you are."
];

let promptIndex = 0;

document.getElementById("new-prompt")?.addEventListener("click", () => {
    promptIndex = (promptIndex + 1) % prompts.length;
    setText("creative-prompt-text", prompts[promptIndex]);
});

let journalEntries = getData("moco-journal-history", []);
if (!Array.isArray(journalEntries)) journalEntries = [];

const previousJournal = getData("moco-journal", "");

if (previousJournal && journalEntries.length === 0) {
    journalEntries.push({
        text: previousJournal,
        date: "Previously saved"
    });
}

document.getElementById("save-journal")?.addEventListener("click", () => {
    const input = document.getElementById("journal-input");
    const text = input.value.trim();

    if (!text) {
        setText("journal-status", "Write a little something first.");
        return;
    }

    journalEntries.unshift({
        text,
        date: todayKey(),
        createdAt: new Date().toISOString()
    });

    if (
        saveData("moco-journal-history", journalEntries) &&
        saveData("moco-journal", text)
    ) {
        input.value = "";
        setText("journal-status", "Your creative thoughts have been saved. ♡");

        renderTextHistory(
            "journal-history",
            journalEntries,
            "Your journal entries will appear here."
        );
    } else {
        setText("journal-status", "Could not save. Check your browser storage settings.");
    }
});

renderTextHistory(
    "journal-history",
    journalEntries,
    "Your journal entries will appear here."
);

console.log("MOCO is ready. Welcome to your little world! ♡");

// MY DAY DASHBOARD
(() => {
    const energyKey = "moco-daily-energy";
    const prioritiesKey = "moco-daily-priorities";

    const today = () => {
        const date = new Date();
        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
    };

    const energyMessages = {
        low: {
            message: "Take it gently. You don't have to do everything today.",
            suggestion: "Choose one small task, organise your thoughts, and give yourself time to rest."
        },
        medium: {
            message: "A balanced day is a good day.",
            suggestion: "Try one focused study session, make progress on an assignment, and take a proper break."
        },
        high: {
            message: "You've got energy. Use it wisely!",
            suggestion: "Start with your most challenging task, complete a focus session, and make progress on a bigger goal."
        }
    };

    const getTasks = () => {
        try {
            const tasks = JSON.parse(localStorage.getItem("moco-tasks")) || [];
            return Array.isArray(tasks) ? tasks : [];
        } catch {
            return [];
        }
    };

    function renderDate() {
        const element = document.getElementById("myday-date");
        if (element) {
            element.textContent = new Date().toLocaleDateString(
                undefined,
                { weekday: "long", month: "long", day: "numeric" }
            );
        }
    }

    function renderEnergy() {
        let saved = {};

        try {
            saved = JSON.parse(localStorage.getItem(energyKey)) || {};
        } catch {}

        const selected = saved.date === today() ? saved.energy : "";

        document.querySelectorAll("[data-energy]").forEach(button => {
            button.classList.toggle(
                "selected-energy",
                button.dataset.energy === selected
            );
        });

        const message = document.getElementById("energy-message");
        const suggestion = document.getElementById("myday-suggestion");

        if (selected && energyMessages[selected]) {
            message.textContent = energyMessages[selected].message;
            suggestion.textContent = energyMessages[selected].suggestion;
        } else {
            message.textContent = "Choose your energy level.";
            suggestion.textContent = "Choose your energy level to receive a suggestion.";
        }
    }

    function renderPriorities() {
        let saved = {};

        try {
            saved = JSON.parse(localStorage.getItem(prioritiesKey)) || {};
        } catch {}

        const priorities = saved.date === today() ? saved.items || [] : [];

        ["priority-one", "priority-two", "priority-three"].forEach((id, index) => {
            const input = document.getElementById(id);
            if (input) input.value = priorities[index] || "";
        });
    }

    function renderProgress() {
        const tasks = getTasks();
        const total = tasks.length;
        const completed = tasks.filter(task => task.done === true).length;
        const percentage = total ? Math.round((completed / total) * 100) : 0;

        const number = document.getElementById("myday-progress");
        const bar = document.getElementById("myday-progress-bar");
        const count = document.getElementById("myday-task-count");

        if (number) number.textContent = percentage + "%";
        if (bar) bar.style.width = percentage + "%";
        if (count) {
            count.textContent = `${completed} of ${total} tasks completed`;
        }
    }

    document.querySelectorAll("[data-energy]").forEach(button => {
        button.addEventListener("click", () => {
            const energy = button.dataset.energy;

            localStorage.setItem(energyKey, JSON.stringify({
                date: today(),
                energy
            }));

            renderEnergy();
        });
    });

    const saveButton = document.getElementById("save-priorities");

    if (saveButton) {
        saveButton.addEventListener("click", () => {
            const items = [
                document.getElementById("priority-one").value.trim(),
                document.getElementById("priority-two").value.trim(),
                document.getElementById("priority-three").value.trim()
            ];

            localStorage.setItem(prioritiesKey, JSON.stringify({
                date: today(),
                items
            }));

            document.getElementById("priority-message").textContent =
                "Your priorities are saved for today. 🌿";
        });
    }

    function refreshDashboard() {
        renderDate();
        renderEnergy();
        renderPriorities();
        renderProgress();
    }

    refreshDashboard();

    window.addEventListener("storage", renderProgress);

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) refreshDashboard();
    });

    window.refreshMocoMyDay = refreshDashboard;
})();

// NAVIGATION + CIRCLE
pageNames.circle = "MOCO Circle";

const mocoOriginalShowPage = showPage;
let mocoPageHistory = ["home"];

showPage = function (name, fromBrowserBack = false) {
    if (!pageNames[name]) return;

    if (!fromBrowserBack) {
        if (mocoPageHistory[mocoPageHistory.length - 1] !== name) {
            mocoPageHistory.push(name);
            window.history.pushState({ mocoPage: name }, "", "#" + name);
        }
    }

    mocoOriginalShowPage(name);

    document.querySelectorAll(".bottom-nav button").forEach(button => {
        button.classList.toggle("active", button.dataset.page === name);
    });

    const backButton = document.getElementById("back-button");
    if (backButton) {
        backButton.style.visibility = name === "home" ? "hidden" : "visible";
    }
};

document.getElementById("back-button")?.addEventListener("click", () => {
    if (mocoPageHistory.length > 1) {
        window.history.back();
    } else {
        showPage("home");
    }
});

window.addEventListener("popstate", () => {
    if (mocoPageHistory.length > 1) {
        mocoPageHistory.pop();
    }

    const previousPage =
        mocoPageHistory[mocoPageHistory.length - 1] || "home";

    showPage(previousPage, true);
});

document.addEventListener("keydown", event => {
    if (event.altKey && event.key === "ArrowLeft") {
        event.preventDefault();

        if (mocoPageHistory.length > 1) {
            window.history.back();
        } else {
            showPage("home");
        }
    }
});

document.querySelectorAll(".bottom-nav button").forEach(button => {
    button.classList.toggle(
        "active",
        button.dataset.page === "home"
    );
});

// CIRCLE - ORIGINAL LOCAL DATA
const circleKey = "moco-circle-posts";

let circlePosts = getData(circleKey, []);
if (!Array.isArray(circlePosts)) circlePosts = [];

function saveCirclePosts() {
    saveData(circleKey, circlePosts);
}

function renderCirclePosts() {
    const container = document.getElementById("circle-posts");
    if (!container) return;

    container.replaceChildren();

    if (!circlePosts.length) {
        container.textContent =
            "No conversations yet. Be the first to share something! ♡";
        return;
    }

    circlePosts.forEach(post => {
        const card = document.createElement("article");
        card.className = "circle-post";

        const category = document.createElement("span");
        category.className = "circle-category";
        category.textContent = post.category;

        const content = document.createElement("p");
        content.textContent = post.text;

        const date = document.createElement("small");
        date.textContent = post.date;

        const actions = document.createElement("div");
        actions.className = "circle-actions";

        const like = document.createElement("button");
        like.type = "button";
        like.textContent = `♡ Like (${post.likes || 0})`;

        like.addEventListener("click", () => {
            post.likes = (post.likes || 0) + 1;
            saveCirclePosts();
            renderCirclePosts();
        });

        const commentInput = document.createElement("input");
        commentInput.placeholder = "Write a comment...";
        commentInput.setAttribute("aria-label", "Write a comment");

        const commentButton = document.createElement("button");
        commentButton.type = "button";
        commentButton.textContent = "Comment";

        commentButton.addEventListener("click", () => {
            const text = commentInput.value.trim();
            if (!text) return;

            if (!Array.isArray(post.comments)) post.comments = [];

            post.comments.push({
                text,
                date: new Date().toLocaleDateString()
            });

            saveCirclePosts();
            renderCirclePosts();
        });

        const comments = document.createElement("div");
        comments.className = "circle-comments";

        (post.comments || []).forEach(comment => {
            const paragraph = document.createElement("p");
            paragraph.textContent = "↳ " + comment.text;
            comments.appendChild(paragraph);
        });

        actions.append(like, commentInput, commentButton);
        card.append(category, content, date, actions, comments);
        container.appendChild(card);
    });
}

document.getElementById("circle-post-form")?.addEventListener("submit", event => {
    event.preventDefault();

    const input = document.getElementById("circle-post-input");
    const category = document.getElementById("circle-category");
    const text = input.value.trim();

    if (!text) {
        setText("circle-status", "Write something before sharing.");
        return;
    }

    circlePosts.unshift({
        id: Date.now(),
        text,
        category: category.value,
        date: new Date().toLocaleDateString(),
        likes: 0,
        comments: []
    });

    if (saveData(circleKey, circlePosts)) {
        input.value = "";
        setText("circle-status", "Your post has been added to Circle. ♡");
        renderCirclePosts();
    } else {
        setText("circle-status", "Could not save your post.");
    }
});

renderCirclePosts();

console.log("MOCO navigation and Circle are ready! ♡");
/* =========================================================
   MOCO POLISH LAYER
   New interactions, charts, calendar, media and timer.
========================================================= */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const safeGet = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  };

  const safeSet = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };

  const say = (id, message) => {
    const element = document.getElementById(id);
    if (element) element.textContent = message;
  };

  // WELCOME SCREEN
  const enter = () => {
    $("#welcome-screen")?.classList.add("welcome-leaving");

    window.setTimeout(() => {
      $("#welcome-screen")?.classList.add("hidden");
      $("#app-screen")?.classList.remove("hidden");

      if (typeof showPage === "function") {
        showPage("home");
      }
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450);
  };

  $("#enter-button")?.addEventListener("click", enter);
  $("#skip-intro")?.addEventListener("click", enter);

  // HEART — a complete solid heart that stays loved
  $("#moco-heart")?.addEventListener("click", () => {
    const heart = $(".brand-heart");
    if (heart) {
      heart.textContent = "♥";
      heart.classList.add("heart-loved");
      heart.setAttribute("aria-label", "MOCO loved");
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const context = new AudioCtx();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(660, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(880, context.currentTime + 0.12);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.28);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.3);
      oscillator.onended = () => context.close();
    } catch (error) {}
  });

  // DAILY PROGRESS
  function getTasks() {
    const tasks = safeGet("moco-tasks", []);
    return Array.isArray(tasks) ? tasks : [];
  }

  function refreshTodayProgress() {
    const tasks = getTasks();
    const date = today();

    const todaysTasks = tasks.filter(task =>
      (task.createdAt || "").slice(0, 10) === date || task.deadline === date
    );

    const completed = todaysTasks.filter(task => task.done).length;
    const percentage = todaysTasks.length
      ? Math.round(completed / todaysTasks.length * 100)
      : 0;

    say("myday-progress", `${percentage}%`);

    const bar = $("#myday-progress-bar");
    if (bar) bar.style.width = `${percentage}%`;

    say(
      "myday-task-count",
      `${completed} of ${todaysTasks.length} tasks for today`
    );

    const allCompleted = tasks.filter(task => task.done).length;

    say(
      "task-history-summary",
      `All-time: ${allCompleted} completed · ${tasks.length - allCompleted} still open`
    );
  }

  window.refreshMocoMyDay = refreshTodayProgress;
  refreshTodayProgress();

  // Keep a separate completion history.
  function logTaskEvent(task, done) {
    const history = safeGet("moco-task-history", []);

    history.unshift({
      text: task.text || "Task",
      done,
      date: today(),
      at: new Date().toISOString()
    });

    safeSet("moco-task-history", history.slice(0, 300));
  }

  const taskList = $("#task-list");

  if (taskList) {
    taskList.addEventListener("change", event => {
      if (event.target.matches('input[type="checkbox"]')) {
        const label =
          event.target.closest(".task-item")
            ?.querySelector("strong")?.textContent || "Task";

        logTaskEvent({ text: label }, event.target.checked);
        window.setTimeout(refreshTodayProgress, 0);
      }
    });
  }

  // CALENDAR
  let calendarMode = "week";
  let calendarCursor = new Date();
  let selectedDay = today();

  const dateKey = date =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  function renderCalendar() {
    const grid = $("#calendar-grid");
    if (!grid) return;

    grid.replaceChildren();

    const tasks = getTasks();
    const year = calendarCursor.getFullYear();
    const month = calendarCursor.getMonth();

    let start;
    let count;

    if (calendarMode === "month") {
      start = new Date(year, month, 1);

      const offset = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - offset);

      count = 42;

      say(
        "calendar-label",
        calendarCursor.toLocaleDateString(undefined, {
          month: "long",
          year: "numeric"
        })
      );
    } else {
      const date = new Date(calendarCursor);
      const offset = (date.getDay() + 6) % 7;

      date.setDate(date.getDate() - offset);
      start = date;
      count = 7;

      const end = new Date(date);
      end.setDate(end.getDate() + 6);

      say(
        "calendar-label",
        `${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${end.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
      );
    }

    ["M", "T", "W", "T", "F", "S", "S"].forEach(day => {
      const label = document.createElement("span");
      label.className = "calendar-weekday";
      label.textContent = day;
      grid.append(label);
    });

    for (let i = 0; i < count; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);

      const key = dateKey(date);
      const due = tasks.filter(task => task.deadline === key);
      const created = tasks.filter(
        task => (task.createdAt || "").slice(0, 10) === key
      );

      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "calendar-day";

      if (key === today()) cell.classList.add("is-today");
      if (key === selectedDay) cell.classList.add("is-selected");

      if (calendarMode === "month" && date.getMonth() !== month) {
        cell.classList.add("outside-month");
      }

      const number = document.createElement("span");
      number.textContent = date.getDate();

      const dot = document.createElement("i");
      dot.className = "calendar-dot";

      if (due.length || created.length) {
        dot.textContent = `${due.length + created.length}`;
      }

      cell.append(number, dot);

      cell.addEventListener("click", () => {
        selectedDay = key;
        renderCalendar();
        renderCalendarDay();
      });

      grid.append(cell);
    }

    renderCalendarDay();
  }

  function renderCalendarDay() {
    const target = $("#calendar-day-tasks");
    if (!target) return;

    target.replaceChildren();

    const tasks = getTasks().filter(task =>
      task.deadline === selectedDay ||
      (task.createdAt || "").slice(0, 10) === selectedDay
    );

    const heading = document.createElement("strong");
    const date = new Date(`${selectedDay}T00:00:00`);

    heading.textContent = date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric"
    });

    target.append(heading);

    if (!tasks.length) {
      const paragraph = document.createElement("p");
      paragraph.textContent = "A clear day. You can leave it that way, too.";
      target.append(paragraph);
      return;
    }

    tasks.forEach(task => {
      const paragraph = document.createElement("p");
      paragraph.className = task.done ? "calendar-task done" : "calendar-task";
      paragraph.textContent = `${task.done ? "✓" : "○"} ${task.text}`;
      target.append(paragraph);
    });
  }

  $$("[data-calendar-view]").forEach(button => {
    button.addEventListener("click", () => {
      calendarMode = button.dataset.calendarView;

      $$("[data-calendar-view]").forEach(item => {
        item.classList.toggle("active", item === button);
      });

      renderCalendar();
    });
  });

  $("#calendar-prev")?.addEventListener("click", () => {
    calendarCursor.setDate(
      calendarCursor.getDate() - (calendarMode === "week" ? 7 : 30)
    );
    renderCalendar();
  });

  $("#calendar-next")?.addEventListener("click", () => {
    calendarCursor.setDate(
      calendarCursor.getDate() + (calendarMode === "week" ? 7 : 30)
    );
    renderCalendar();
  });

  renderCalendar();

  // MINDS PACE CHARTS
  function drawMiniChart(id, key, max, suffix = "") {
    const host = document.getElementById(id);
    if (!host) return;

    host.replaceChildren();

    const cutoff = (() => {
      const date = new Date();
      date.setDate(date.getDate() - 6);
      return dateKey(date);
    })();

    const entries = safeGet("moco-wellbeing-history", [])
      .filter(entry => entry.date >= cutoff)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (!entries.length) {
      const paragraph = document.createElement("p");
      paragraph.className = "chart-empty";
      paragraph.textContent = "Your check-ins will build this little picture.";
      host.append(paragraph);
      return;
    }

    entries.forEach(entry => {
      const value = Number(entry[key] || 0);

      const column = document.createElement("div");
      column.className = "chart-column";

      const bar = document.createElement("div");
      bar.className = `chart-bar ${key}-bar`;
      bar.style.height = `${Math.max(5, value / max * 100)}%`;

      const label = document.createElement("small");
      label.textContent = `${value}${suffix}`;

      const day = document.createElement("span");
      day.textContent = new Date(`${entry.date}T00:00:00`)
        .toLocaleDateString(undefined, { weekday: "short" })
        .slice(0, 2);

      column.append(label, bar, day);
      host.append(column);
    });
  }

  function refreshWellbeingCharts() {
    const data = safeGet("moco-wellbeing-history", [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);

    const summary = $("#weekly-summary");

    if (summary && data.length) {
      summary.replaceChildren();

      const average = key => (
        data.reduce((sum, entry) => sum + Number(entry[key] || 0), 0) /
        data.length
      ).toFixed(1);

      const stats = [
        ["Check-ins", `${data.length} / 7`],
        ["Energy average", `${average("energy")} / 5`],
        ["Stress average", `${average("stress")} / 5`],
        ["Sleep average", `${average("sleep")} hrs`]
      ];

      stats.forEach(([label, value]) => {
        const box = document.createElement("div");
        box.className = "wellbeing-stat";

        const strong = document.createElement("strong");
        strong.textContent = value;

        const small = document.createElement("span");
        small.textContent = label;

        box.append(strong, small);
        summary.append(box);
      });
    }

    drawMiniChart("energy-chart", "energy", 5);
    drawMiniChart("stress-chart", "stress", 5);
    drawMiniChart("sleep-chart", "sleep", 12, "h");
  }

  $("#save-wellbeing")?.addEventListener("click", () => {
    window.setTimeout(refreshWellbeingCharts, 30);
  });

  refreshWellbeingCharts();

  // CUSTOM FOCUS AND BREAK TIMER
  let focusMinutes = Number(safeGet("moco-focus-minutes", 25)) || 25;
  let breakMinutes = Number(safeGet("moco-break-minutes", 5)) || 5;

  let timerMode = "focus";
  let timerRemaining = focusMinutes * 60;
  let timerRunning = false;
  let timerHandle = null;

  const timerDisplay = $("#timer-display");

  const updateTimerDisplay = () => {
    if (!timerDisplay) return;

    timerDisplay.textContent =
      `${String(Math.floor(timerRemaining / 60)).padStart(2, "0")}:${String(timerRemaining % 60).padStart(2, "0")}`;
  };

  const stopTimer = () => {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = null;
    timerRunning = false;
  };

  function switchTimerMode(mode) {
    stopTimer();

    timerMode = mode;
    timerRemaining = (mode === "focus" ? focusMinutes : breakMinutes) * 60;

    $$("[data-timer-mode]").forEach(button => {
      button.classList.toggle("active", button.dataset.timerMode === mode);
    });

    say(
      "timer-message",
      mode === "focus"
        ? "A little focus, at your pace."
        : "Step away. Let your mind rest."
    );

    updateTimerDisplay();
  }

  $$("[data-timer-mode]").forEach(button => {
    button.addEventListener("click", () => {
      switchTimerMode(button.dataset.timerMode);
    });
  });

  $("#apply-timer-settings")?.addEventListener("click", () => {
    const focus = Math.max(
      1,
      Math.min(180, Number($("#focus-minutes")?.value) || 25)
    );

    const rest = Math.max(
      1,
      Math.min(60, Number($("#break-minutes")?.value) || 5)
    );

    focusMinutes = focus;
    breakMinutes = rest;

    safeSet("moco-focus-minutes", focus);
    safeSet("moco-break-minutes", rest);

    switchTimerMode(timerMode);
    say("timer-message", "Your timer settings are ready.");
  });

  if ($("#focus-minutes")) $("#focus-minutes").value = focusMinutes;
  if ($("#break-minutes")) $("#break-minutes").value = breakMinutes;

  // Remove old timer event handlers before attaching the new ones.
  ["start-timer", "pause-timer", "reset-timer"].forEach(id => {
    const element = document.getElementById(id);

    if (element) {
      const clone = element.cloneNode(true);
      element.replaceWith(clone);
    }
  });

  $("#start-timer")?.addEventListener("click", () => {
    if (timerRunning) return;

    if (timerRemaining <= 0) {
      timerRemaining = (timerMode === "focus" ? focusMinutes : breakMinutes) * 60;
    }

    timerRunning = true;
    say("timer-message", "One thing at a time. You are here.");

    timerHandle = setInterval(() => {
      timerRemaining--;
      updateTimerDisplay();

      if (timerRemaining <= 0) {
        stopTimer();

        if (timerMode === "focus") {
          const count = (Number(safeGet("moco-focus-sessions", 0)) || 0) + 1;
          safeSet("moco-focus-sessions", count);

          say(
            "timer-message",
            `Session complete. You've completed ${count} focus sessions. Take a proper break. ♡`
          );
        } else {
          say("timer-message", "Break finished. Return only when you're ready.");
        }
      }
    }, 1000);
  });

  $("#pause-timer")?.addEventListener("click", () => {
    stopTimer();
    say("timer-message", "Paused. Take your time.");
  });

  $("#reset-timer")?.addEventListener("click", () => {
    switchTimerMode(timerMode);
  });

  updateTimerDisplay();

  const sessionCount = document.createElement("p");
  sessionCount.className = "muted-text";
  sessionCount.textContent =
    `Focus sessions completed: ${Number(safeGet("moco-focus-sessions", 0)) || 0}`;

  $(".timer-panel")?.append(sessionCount);

  // CREATIVE ACTIVITIES
  const creativeInstructions = {
    sketch: "Take a pen and draw one object near you for 60 seconds. Keep the imperfect lines.",
    story: "Write exactly six words that describe a moment, a memory or an imaginary scene.",
    playlist: "Choose three songs: one for how you feel, one for how you want to feel, and one just because you love it.",
    memory: "Make a tiny memory postcard: write where you were, who was there, one detail you remember, and why you want to keep this moment.",
    mindmap: "Write one thought in the middle of a page. Draw five branches: what, why, who, where and what next. Let each branch grow without judging it.",
    colour: "Choose three colours for today: one for your mood, one for something you need, and one for something you are looking forward to. Give each colour a name."
  };

  $$("[data-creative]").forEach(button => {
    button.addEventListener("click", () => {
      say(
        "creative-activity-result",
        creativeInstructions[button.dataset.creative] ||
        "Try something small and enjoy it."
      );

      $$(".creative-activity").forEach(item => {
        item.classList.toggle("chosen", item === button);
      });
    });
  });

  // UNPLUG ACTIVITIES
  const unplugGuides = {
    walk: [
      "A slow, noticing walk",
      "1. Put your phone on silent for 5–10 minutes. 2. Walk at a comfortable pace. 3. Notice five things you can see, four sounds, and one thing you appreciate. 4. Sit for a moment before returning."
    ],
    music: [
      "Listen without multitasking",
      "1. Choose one song you love. 2. Sit somewhere comfortable. 3. Put other screens aside. 4. Notice the instruments, words or memories it brings up. 5. Let the song finish before doing the next thing."
    ],
    read: [
      "Ten quiet minutes with a book",
      "1. Pick something you actually enjoy. 2. Read just two pages or ten minutes. 3. Keep a line you liked in mind. 4. Stop when you want; this is not a target."
    ],
    move: [
      "Gentle movement at home",
      "1. Roll your shoulders slowly five times. 2. Stretch both arms overhead. 3. March gently in place for one minute. 4. Try five comfortable sit-to-stands. 5. Stop if anything hurts; adapt to your body."
    ],
    rest: [
      "A proper slow break",
      "1. Make water, tea or another drink. 2. Sit near a window if possible. 3. Take five slow, comfortable breaths. 4. Relax your jaw and shoulders. 5. Give yourself five minutes without a task."
    ],
    create: [
      "Make something with your hands",
      "1. Find paper, a pen or any simple material. 2. Make a tiny drawing, fold a paper shape or write a few lines. 3. Do not judge the result. 4. Keep it or recycle it — the making is enough."
    ]
  };

  const unplugHost = $("#page-unplug");

  if (unplugHost) {
    const detail = document.createElement("section");
    detail.className = "panel unplug-detail";
    detail.id = "unplug-detail";
    detail.innerHTML =
      '<p class="eyebrow">YOUR OFF-SCREEN MOMENT</p><h2>Pick an activity above</h2><p>Small, practical ideas for a little reset.</p>';

    unplugHost.append(detail);

    $$("[data-unplug]").forEach(button => {
      button.addEventListener("click", () => {
        const guide = unplugGuides[button.dataset.unplug];
        if (!guide) return;

        detail.replaceChildren();

        const eyebrow = document.createElement("p");
        eyebrow.className = "eyebrow";
        eyebrow.textContent = "YOUR OFF-SCREEN MOMENT";

        const heading = document.createElement("h2");
        heading.textContent = guide[0];

        const steps = document.createElement("ol");
        steps.className = "unplug-steps";
        guide[1].split(/\s(?=\d+\.)/).forEach(stepText => {
          const item = document.createElement("li");
          item.textContent = stepText.replace(/^\d+\.\s*/, "");
          steps.append(item);
        });

        const close = document.createElement("button");
        close.className = "secondary-button";
        close.type = "button";
        close.textContent = "Choose another";

        close.addEventListener("click", () => {
          detail.replaceChildren(eyebrow, heading);

          const message = document.createElement("p");
          message.textContent = "Pick another activity above whenever you're ready.";
          detail.append(message);
        });

        detail.append(eyebrow, heading, steps, close);
        detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  // CIRCLE MEDIA STORAGE USING INDEXEDDB
  const DB_NAME = "moco-media-db";
  const STORE = "media";

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }

      const request = indexedDB.open(DB_NAME, 1);

      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE, { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveMedia(file) {
    const db = await openMediaDB();

    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, "readwrite");

      transaction.objectStore(STORE).put({
        id,
        file,
        name: file.name,
        type: file.type
      });

      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });

    db.close();
    return id;
  }

  async function getMedia(id) {
    const db = await openMediaDB();

    const result = await new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    db.close();
    return result;
  }

  async function deleteMedia(id) {
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readwrite").objectStore(STORE).delete(id);
      request.onsuccess = resolve;
      request.onerror = () => reject(request.error);
    });
    db.close();
  }

  let selectedMedia = [];

  const mediaInput = $("#circle-media-input");
  const preview = $("#circle-media-preview");

  // MEDIA PICKER — bind to the live form after it has been cloned below.
  // The earlier version attached this listener to the old, detached input,
  // which is why selecting a photo appeared to do nothing.
  let liveMediaInput = mediaInput;
  let livePreview = preview;

  function bindCircleMediaPicker(input, previewHost) {
    if (!input) return;
    liveMediaInput = input;
    livePreview = previewHost;

    input.addEventListener("change", () => {
      selectedMedia = [];
      previewHost?.replaceChildren();

      const files = [...(input.files || [])].slice(0, 3);
      files.forEach(file => {
        if (file.size > 12 * 1024 * 1024) {
          say("circle-status", `${file.name} is over 12 MB. Choose a smaller file.`);
          return;
        }
        if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) return;

        selectedMedia.push(file);
        const url = URL.createObjectURL(file);
        const item = document.createElement("div");
        item.className = "media-preview-item";

        if (file.type.startsWith("video/")) {
          const video = document.createElement("video");
          video.src = url;
          video.muted = true;
          video.controls = true;
          item.append(video);
        } else {
          const image = document.createElement("img");
          image.src = url;
          image.alt = "Selected post media preview";
          item.append(image);
        }
        const name = document.createElement("small");
        name.textContent = file.name;
        item.append(name);
        previewHost?.append(item);
      });

      if ((input.files || []).length > 3) {
        say("circle-status", "Only the first three files were selected.");
      } else if (selectedMedia.length) {
        say("circle-status", `${selectedMedia.length} file(s) ready to share.`);
      }
    });
  }

  // CIRCLE FEED — clear author/time, safe media, reactions, comments and delete.
  async function renderCircleWithReactions() {
    const posts = safeGet("moco-circle-posts", []);
    const host = $("#circle-posts");
    if (!host || !Array.isArray(posts)) return;

    host.replaceChildren();
    if (!posts.length) {
      host.textContent = "No conversations yet. Be the first to share something. ♡";
      return;
    }

    for (const post of posts) {
      const postIndex = posts.indexOf(post);
      const card = document.createElement("article");
      card.className = "circle-post";
      card.dataset.postId = String(post.id || "");

      const header = document.createElement("div");
      header.className = "circle-post-header";
      const avatar = document.createElement("span");
      avatar.className = "circle-avatar";
      avatar.textContent = "Y";
      const authorWrap = document.createElement("div");
      const author = document.createElement("span");
      author.className = "circle-author";
      author.textContent = post.author || "You";
      const time = document.createElement("small");
      time.className = "circle-time";
      const dateValue = post.createdAt ? new Date(post.createdAt) : null;
      time.textContent = dateValue && !Number.isNaN(dateValue.getTime())
        ? dateValue.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
        : (post.date || "Recently");
      authorWrap.append(author, time);
      header.append(avatar, authorWrap);

      const category = document.createElement("span");
      category.className = "circle-category";
      category.textContent = post.category || "Conversation";

      const content = document.createElement("p");
      content.className = "circle-post-content";
      content.textContent = post.text || "";

      card.append(header, category);
      if (post.text) card.append(content);

      if (Array.isArray(post.mediaIds) && post.mediaIds.length) {
        const mediaGrid = document.createElement("div");
        mediaGrid.className = "circle-post-media";
        for (const id of post.mediaIds) {
          try {
            const item = await getMedia(id);
            if (!item || !item.file) continue;
            const url = URL.createObjectURL(item.file);
            if ((item.type || item.file.type).startsWith("video/")) {
              const video = document.createElement("video");
              video.src = url;
              video.controls = true;
              video.preload = "metadata";
              mediaGrid.append(video);
            } else {
              const image = document.createElement("img");
              image.src = url;
              image.alt = "Photo shared in MOCO Circle";
              mediaGrid.append(image);
            }
          } catch (error) {
            const missing = document.createElement("small");
            missing.textContent = "This attachment is no longer available in this browser.";
            mediaGrid.append(missing);
          }
        }
        if (mediaGrid.childNodes.length) card.append(mediaGrid);
      }

      const reactions = post.reactions || { like: Number(post.likes) || 0, dislike: 0 };
      post.reactions = {
        like: Number(reactions.like) || 0,
        dislike: Number(reactions.dislike) || 0
      };
      const myReaction = post.myReaction || "";
      const actions = document.createElement("div");
      actions.className = "circle-actions";

      [["like", "♥ Like"], ["dislike", "♡ Not for me"]].forEach(([kind, label]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = myReaction === kind ? "reaction-active" : "";
        button.textContent = `${label} (${post.reactions[kind]})`;
        button.addEventListener("click", () => {
          const current = post.myReaction || "";
          if (current === kind) {
            post.reactions[kind] = Math.max(0, post.reactions[kind] - 1);
            post.myReaction = "";
          } else {
            if (current) post.reactions[current] = Math.max(0, post.reactions[current] - 1);
            post.reactions[kind] += 1;
            post.myReaction = kind;
          }
          safeSet("moco-circle-posts", posts);
          renderCircleWithReactions();
        });
        actions.append(button);
      });

      const commentInput = document.createElement("input");
      commentInput.placeholder = "Add a kind comment…";
      commentInput.setAttribute("aria-label", "Add a comment");
      const commentButton = document.createElement("button");
      commentButton.type = "button";
      commentButton.textContent = "Comment";
      commentButton.addEventListener("click", () => {
        const text = commentInput.value.trim();
        if (!text) return;
        post.comments = Array.isArray(post.comments) ? post.comments : [];
        post.comments.push({ text, date: new Date().toISOString(), author: "You" });
        safeSet("moco-circle-posts", posts);
        renderCircleWithReactions();
      });
      actions.append(commentInput, commentButton);

      const tools = document.createElement("div");
      tools.className = "circle-post-tools";
      const count = document.createElement("small");
      count.textContent = `${(post.comments || []).length} comments`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "circle-delete";
      remove.textContent = "Delete post";
      remove.addEventListener("click", async () => {
        if (!window.confirm("Delete this post and its attached media?")) return;
        for (const id of (post.mediaIds || [])) {
          try { await deleteMedia(id); } catch (error) {}
        }
        const latest = safeGet("moco-circle-posts", []);
        latest.splice(postIndex, 1);
        safeSet("moco-circle-posts", latest);
        renderCircleWithReactions();
      });
      tools.append(count, remove);

      const comments = document.createElement("div");
      comments.className = "circle-comments";
      (post.comments || []).forEach(comment => {
        const paragraph = document.createElement("p");
        paragraph.className = "circle-comment";
        paragraph.textContent = `↳ ${comment.text}`;
        comments.append(paragraph);
      });

      card.append(actions, tools);
      if ((post.comments || []).length) card.append(comments);
      host.append(card);
    }
  }

  // Replace the old form handler so new posts support media.
  const oldForm = $("#circle-post-form");

  if (oldForm) {
    const freshForm = oldForm.cloneNode(true);
    oldForm.replaceWith(freshForm);
    bindCircleMediaPicker(
      freshForm.querySelector("#circle-media-input"),
      freshForm.querySelector("#circle-media-preview")
    );

    freshForm.addEventListener("submit", async event => {
      event.preventDefault();

      const text = $("#circle-post-input")?.value.trim() || "";

      if (!text && !selectedMedia.length) {
        say("circle-status", "Write something or attach a photo/video first.");
        return;
      }

      const submit = freshForm.querySelector('[type="submit"]');
      if (submit) submit.disabled = true;

      try {
        const mediaIds = [];

        for (const file of selectedMedia) {
          mediaIds.push(await saveMedia(file));
        }

        const posts = safeGet("moco-circle-posts", []);

        posts.unshift({
          id: Date.now(),
          text,
          category: $("#circle-category")?.value || "Ideas",
          date: new Date().toLocaleDateString(),
          createdAt: new Date().toISOString(),
          author: "You",
          likes: 0,
          reactions: {
            like: 0,
            dislike: 0
          },
          myReaction: "",
          comments: [],
          mediaIds
        });

        if (!safeSet("moco-circle-posts", posts)) {
          throw new Error("Storage could not save this post.");
        }

        $("#circle-post-input").value = "";

        if (liveMediaInput) liveMediaInput.value = "";
        selectedMedia = [];

        if (livePreview) livePreview.replaceChildren();

        say("circle-status", "Your post is saved in this browser. ♡");
        renderCircleWithReactions();
      } catch (error) {
        say(
          "circle-status",
          error.message || "Could not save media. Try a smaller file."
        );
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

  renderCircleWithReactions();

  // REFRESH DASHBOARD AND CHARTS AFTER CHANGES
  document.addEventListener("click", event => {
    if (
      event.target.closest("#add-task") ||
      event.target.closest("#save-wellbeing")
    ) {
      window.setTimeout(() => {
        refreshTodayProgress();
        renderCalendar();
        refreshWellbeingCharts();
      }, 80);
    }
  });

  // DYNAMIC DATE
  const dateElement = $("#today-date");

  if (dateElement) {
    dateElement.textContent = new Date().toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long"
    });
  }
})();

// ======================================
// MOCO APPEARANCE SETTINGS
// Theme and accent preferences are saved separately from app data.
// ======================================
(() => {
  const root = document.documentElement;
  const toggle = document.getElementById("appearance-toggle");
  const panel = document.getElementById("appearance-panel");
  const close = document.getElementById("close-appearance");
  const themeButtons = [...document.querySelectorAll("[data-theme-choice]")];
  const accentButtons = [...document.querySelectorAll("[data-accent-choice]")];
  const validThemes = ["light", "dark", "system"];
  const validAccents = ["sage", "rose", "ocean", "lavender", "amber"];
  const read = (key, fallback) => {
    try { return localStorage.getItem(key) || fallback; }
    catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, value); } catch (error) { console.warn("MOCO appearance preference could not be saved.", error); }
  };
  let chosenTheme = read("moco-theme", "system");
  let chosenAccent = read("moco-accent", "sage");
  if (!validThemes.includes(chosenTheme)) chosenTheme = "system";
  if (!validAccents.includes(chosenAccent)) chosenAccent = "sage";

  const applyTheme = () => {
    const dark = chosenTheme === "dark" || (chosenTheme === "system" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.accent = chosenAccent;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#171b1a" : "#f6f4ec");
    themeButtons.forEach(button => button.classList.toggle("selected", button.dataset.themeChoice === chosenTheme));
    accentButtons.forEach(button => button.classList.toggle("selected", button.dataset.accentChoice === chosenAccent));
    if (toggle) toggle.innerHTML = `${dark ? "☾" : "☀"} <span>Appearance</span>`;
  };
  applyTheme();
  themeButtons.forEach(button => button.addEventListener("click", () => {
    chosenTheme = button.dataset.themeChoice;
    write("moco-theme", chosenTheme);
    applyTheme();
  }));
  accentButtons.forEach(button => button.addEventListener("click", () => {
    chosenAccent = button.dataset.accentChoice;
    write("moco-accent", chosenAccent);
    applyTheme();
  }));
  const setPanel = open => {
    if (!panel || !toggle) return;
    panel.classList.toggle("hidden", !open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle?.addEventListener("click", () => setPanel(panel.classList.contains("hidden")));
  close?.addEventListener("click", () => setPanel(false));
  document.addEventListener("click", event => {
    if (panel && toggle && !panel.contains(event.target) && !toggle.contains(event.target)) setPanel(false);
  });
  window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
    if (chosenTheme === "system") applyTheme();
  });
})();

/* =====================================================
   MOCO — SUPABASE PLANNER INTEGRATION
   Connects existing Planner to authenticated cloud data.
   Keeps local storage as a backup.
===================================================== */

(() => {
    "use strict";

    const cloud = () => window.MocoCloud;

    function saveLocalTasks() {
        return saveData("moco-tasks", tasks);
    }

    function cloudTaskToLocal(row) {
        return {
            cloudId: row.id,
            text: row.title || "",
            done: row.status === "completed",
            category: row.category || "Other",
            priority: row.priority || "Medium",
            deadline: row.due_date || "",
            createdAt: row.created_at || new Date().toISOString()
        };
    }

    function refreshDashboard() {
        window.refreshMocoMyDay?.();
        document.dispatchEvent(new Event("moco-tasks-updated"));
    }

    // LOAD CLOUD TASKS AFTER LOGIN
    window.MocoRefreshTasks = async function () {
        if (!cloud()) return;

        try {
            const localTasks = getData("moco-tasks", []);
            const safeTasks = Array.isArray(localTasks) ? localTasks : [];

            // Upload local tasks that have not been uploaded before.
            const cloudRows = await cloud().syncTasks(safeTasks);

            // Save cloud IDs onto local tasks where possible.
            const cloudByTitle = new Map();

            cloudRows.forEach(row => {
                const key = `${row.title || ""}|${row.created_at || ""}`;
                cloudByTitle.set(key, row);
            });

            // Build the current cloud-backed Planner list.
            const merged = cloudRows.map(cloudTaskToLocal);

            // Keep any local task that could not be matched/uploaded.
            safeTasks.forEach(task => {
                if (task.cloudId) return;

                const exists = merged.some(item =>
                    item.text === task.text &&
                    item.deadline === task.deadline
                );

                if (!exists) merged.push(task);
            });

            tasks = merged;
            saveLocalTasks();
            renderTasks();
            refreshDashboard();

            setText("task-status", "Your Planner is synced. ♡");
        } catch (error) {
            console.error("MOCO task sync failed:", error);
            setText(
                "task-status",
                "Cloud sync failed. Your locally saved tasks are still available."
            );
        }
    };

    // REPLACE TASK RENDERING WITH CLOUD-AWARE VERSION
    renderTasks = function () {
        const list = document.getElementById("task-list");
        if (!list) return;

        list.replaceChildren();

        const visibleTasks = tasks
            .map((task, index) => ({ task, index }))
            .filter(({ task }) => {
                if (activeTaskFilter === "pending") return !task.done;
                if (activeTaskFilter === "completed") return task.done;
                return true;
            });

        if (!visibleTasks.length) {
            const empty = document.createElement("li");
            empty.className = "muted-text";
            empty.textContent = tasks.length
                ? "Nothing in this filter yet."
                : "No tasks yet. Start with one small step.";
            list.appendChild(empty);
        }

        visibleTasks.forEach(({ task, index }) => {
            const item = document.createElement("li");
            item.className = "task-item";

            if (task.done) item.classList.add("done");

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = task.done;
            checkbox.setAttribute("aria-label", `Mark ${task.text} as complete`);

            checkbox.addEventListener("change", async () => {
                task.done = checkbox.checked;
                saveLocalTasks();
                renderTasks();
                refreshDashboard();

                if (task.cloudId) {
                    try {
                        await cloud().updateTask(task.cloudId, task);
                    } catch (error) {
                        console.error("Could not update cloud task:", error);
                        setText("task-status", "Saved locally; cloud update failed.");
                    }
                }
            });

            const details = document.createElement("div");
            details.className = "task-details";

            const title = document.createElement("strong");
            title.textContent = task.text;

            const meta = document.createElement("small");
            const parts = [
                task.category || "Other",
                `${task.priority || "Medium"} priority`
            ];

            if (task.deadline) parts.push(`Due ${task.deadline}`);
            meta.textContent = parts.join(" · ");

            details.append(title, meta);

            const actions = document.createElement("div");
            actions.className = "task-actions";

            const edit = document.createElement("button");
            edit.type = "button";
            edit.textContent = "Edit";

            edit.addEventListener("click", async () => {
                const updated = window.prompt("Edit your task:", task.text);

                if (updated === null) return;

                if (!updated.trim()) {
                    window.alert("A task cannot be empty.");
                    return;
                }

                task.text = updated.trim();
                saveLocalTasks();
                renderTasks();

                if (task.cloudId) {
                    try {
                        await cloud().updateTask(task.cloudId, task);
                        setText("task-status", "Task updated. ♡");
                    } catch (error) {
                        console.error("Cloud task update failed:", error);
                        setText("task-status", "Updated locally; cloud update failed.");
                    }
                }
            });

            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "Delete";

            remove.addEventListener("click", async () => {
                if (!window.confirm("Delete this task?")) return;

                const cloudId = task.cloudId;
                tasks.splice(index, 1);

                saveLocalTasks();
                renderTasks();
                refreshDashboard();

                if (cloudId) {
                    try {
                        await cloud().deleteTask(cloudId);
                    } catch (error) {
                        console.error("Cloud task deletion failed:", error);
                        setText("task-status", "Deleted locally; cloud deletion failed.");
                    }
                }
            });

            actions.append(edit, remove);
            item.append(checkbox, details, actions);
            list.appendChild(item);
        });

        const completed = tasks.filter(task => task.done).length;

        setText(
            "task-count",
            tasks.length
                ? `${completed} of ${tasks.length} tasks completed · ${tasks.length - completed} remaining`
                : "No tasks yet. Start with one small step."
        );

        document.querySelectorAll("[data-task-filter]").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.taskFilter === activeTaskFilter
            );
        });
    };

    // REPLACE ADD TASK BUTTON HANDLERS
    const oldAddButton = document.getElementById("add-task");

    if (oldAddButton) {
        const newAddButton = oldAddButton.cloneNode(true);
        oldAddButton.replaceWith(newAddButton);

        newAddButton.addEventListener("click", addCloudTask);
    }

    const oldTaskInput = document.getElementById("task-input");

    if (oldTaskInput) {
        const newTaskInput = oldTaskInput.cloneNode(true);
        oldTaskInput.replaceWith(newTaskInput);

        newTaskInput.addEventListener("keydown", event => {
            if (event.key === "Enter") addCloudTask();
        });
    }

    async function addCloudTask() {
        const input = document.getElementById("task-input");
        const text = input?.value.trim() || "";

        if (!text) {
            setText("task-status", "Write a task first.");
            return;
        }

        const task = {
            text,
            done: false,
            category: document.getElementById("task-category")?.value || "Other",
            priority: document.getElementById("task-priority")?.value || "Medium",
            deadline: document.getElementById("task-deadline")?.value || "",
            createdAt: new Date().toISOString()
        };

        tasks.unshift(task);
        saveLocalTasks();

        input.value = "";

        const deadline = document.getElementById("task-deadline");
        if (deadline) deadline.value = "";

        const priority = document.getElementById("task-priority");
        if (priority) priority.value = "Medium";

        activeTaskFilter = "all";
        renderTasks();
        refreshDashboard();

        setText("task-status", "Task saved. Syncing to your account...");

        try {
            const saved = await cloud().saveTask(task);
            task.cloudId = saved.id;
            saveLocalTasks();

            setText("task-status", "Task saved and synced to your account. ♡");
        } catch (error) {
            console.error("Could not save cloud task:", error);
            setText(
                "task-status",
                "Task saved on this device, but cloud sync failed."
            );
        }
    }

    // Refresh Planner when the user returns to the tab.
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && window.MocoRefreshTasks) {
            window.MocoRefreshTasks();
        }
    });

    // Initial render and authenticated cloud refresh.
    renderTasks();

    if (window.mocoSupabase?.auth) {
        window.MocoRefreshTasks();
    }

    console.log("MOCO cloud Planner integration loaded. ♡");
})();

// ---- Starter polls ----
const defaultPolls = [
    { id: 1, category: "Movies", question: "Which movie franchise is the best?",
      options: [["Marvel", 820], ["Harry Potter", 760], ["Lord of the Rings", 540], ["Star Wars", 330]] },
    { id: 2, category: "Sports", question: "Which sport is the most exciting to watch?",
      options: [["Cricket", 910], ["Football", 870], ["Basketball", 310], ["Tennis", 190]] },
    { id: 3, category: "Technology", question: "Which phone brand would you buy next?",
      options: [["Apple", 640], ["Samsung", 520], ["OnePlus", 280], ["Google Pixel", 150]] },
    { id: 4, category: "Automobiles", question: "Petrol, diesel or electric for your next car?",
      options: [["Petrol", 430], ["Diesel", 210], ["Electric", 590], ["Hybrid", 340]] }
];

const STORAGE_KEY = "pollerDaddyV2";
const HOLD_MS = 1000;
let state = load();
let activeCategory = "All";
const picks = {}; // chosen but not yet locked in

function load() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved) return saved;
    } catch (e) {}
    return {
        polls: defaultPolls.map(p => ({ ...p, options: p.options.map(([label, votes]) => ({ label, votes })) })),
        voted: {}
    };
}
function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const total = poll => poll.options.reduce((sum, o) => sum + o.votes, 0);

// ---- Render ----
function render() {
    const grid = document.getElementById("poll-grid");
    const list = state.polls.filter(p => activeCategory === "All" || p.category === activeCategory);

    const cards = list.map(poll => {
        const hasVoted = state.voted[poll.id] !== undefined;
        const sum = total(poll);

        const options = poll.options.map((o, i) => {
            const pct = sum ? Math.round((o.votes / sum) * 100) : 0;
            const isPick = hasVoted ? state.voted[poll.id] === i : picks[poll.id] === i;
            return `
                <button class="poll-option ${isPick ? "selected" : ""}" data-poll="${poll.id}" data-index="${i}" ${hasVoted ? "disabled" : ""}>
                    <div class="bar" data-w="${hasVoted ? pct : 0}"></div>
                    <span class="dot"></span>
                    <span class="label">${esc(o.label)}</span>
                    ${hasVoted ? `<span class="pct">${pct}%</span>` : ""}
                </button>`;
        }).join("");

        const footer = hasVoted
            ? `<p class="votes locked-note">Your vote is locked in.</p>`
            : `<button class="hold-btn" data-poll="${poll.id}" ${picks[poll.id] === undefined ? "disabled" : ""}>
                   <span class="fill"></span><span class="txt">Hold to lock in your vote</span>
               </button>`;

        return `
            <article class="poll-card ${hasVoted ? "locked" : ""}">
                <p class="poll-category">${esc(poll.category)}</p>
                <h3>${esc(poll.question)}</h3>
                ${options}
                <div class="poll-footer">
                    <p class="votes">${sum.toLocaleString()} votes</p>
                    ${footer}
                </div>
            </article>`;
    }).join("");

    const newCard = `
        <button class="new-card" data-open-create>
            <span class="plus">+</span>
            <strong>Create your own poll</strong>
            <span>Ask the question you want answered.</span>
        </button>`;

    grid.innerHTML = cards + newCard;

    // animate result bars
    requestAnimationFrame(() => requestAnimationFrame(() => {
        grid.querySelectorAll(".bar").forEach(b => b.style.width = b.dataset.w + "%");
    }));
}

// ---- Pick an option ----
document.getElementById("poll-grid").addEventListener("click", e => {
    const option = e.target.closest(".poll-option");
    if (option && !option.disabled) {
        picks[option.dataset.poll] = Number(option.dataset.index);
        render();
    }
});

// ---- Hold to lock in vote ----
let holdTimer = null, holdBtn = null;

function startHold(btn) {
    if (btn.disabled || holdTimer) return;
    holdBtn = btn;
    btn.classList.add("holding");
    holdTimer = setTimeout(() => {
        const id = Number(btn.dataset.poll);
        const poll = state.polls.find(p => p.id === id);
        poll.options[picks[id]].votes++;
        state.voted[id] = picks[id];
        delete picks[id];
        holdTimer = null; holdBtn = null;
        save();
        render();
    }, HOLD_MS);
}
function cancelHold() {
    if (!holdTimer) return;
    clearTimeout(holdTimer);
    holdTimer = null;
    if (holdBtn) holdBtn.classList.remove("holding");
    holdBtn = null;
}

const grid = document.getElementById("poll-grid");
grid.addEventListener("pointerdown", e => {
    const btn = e.target.closest(".hold-btn");
    if (btn) startHold(btn);
});
["pointerup", "pointerleave", "pointercancel"].forEach(ev => grid.addEventListener(ev, cancelHold, true));
grid.addEventListener("keydown", e => {
    const btn = e.target.closest(".hold-btn");
    if (btn && (e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); startHold(btn); }
});
grid.addEventListener("keyup", cancelHold);

// ---- Category filter ----
document.querySelector(".category-list").addEventListener("click", e => {
    const btn = e.target.closest(".category");
    if (!btn) return;
    document.querySelectorAll(".category").forEach(c => c.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.category;
    render();
    document.getElementById("polls").scrollIntoView({ behavior: "smooth" });
});

document.querySelector(".explore-btn").addEventListener("click", () => {
    document.getElementById("polls").scrollIntoView({ behavior: "smooth" });
});

// ---- Create poll dialog ----
const dialog = document.getElementById("create-dialog");
const form = document.getElementById("create-form");
const optionBox = document.getElementById("option-inputs");
const errorBox = document.getElementById("form-error");

function addOptionInput(value = "") {
    if (optionBox.children.length >= 6) return;
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 60;
    input.placeholder = "Option " + (optionBox.children.length + 1);
    input.value = value;
    optionBox.appendChild(input);
}
function resetForm() {
    form.reset();
    optionBox.innerHTML = "";
    addOptionInput(); addOptionInput();
    errorBox.textContent = "";
}
function openCreate() {
    resetForm();
    dialog.showModal();
    document.getElementById("q-input").focus();
}

document.addEventListener("click", e => {
    if (e.target.closest("[data-open-create]")) openCreate();
    if (e.target.closest("[data-close-create]")) dialog.close();
});
dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); }); // click backdrop
document.getElementById("add-option").addEventListener("click", () => addOptionInput());

form.addEventListener("submit", e => {
    e.preventDefault();
    const question = document.getElementById("q-input").value.trim();
    const category = document.getElementById("cat-select").value;
    const labels = [...optionBox.querySelectorAll("input")].map(i => i.value.trim()).filter(Boolean);

    if (!question) { errorBox.textContent = "Add a question first."; return; }
    if (labels.length < 2) { errorBox.textContent = "Add at least 2 options."; return; }
    if (new Set(labels.map(l => l.toLowerCase())).size !== labels.length) { errorBox.textContent = "Each option must be different."; return; }

    state.polls.unshift({
        id: Date.now(),
        category,
        question,
        options: labels.map(label => ({ label, votes: 0 }))
    });
    save();
    dialog.close();
    activeCategory = "All";
    document.querySelectorAll(".category").forEach(c => c.classList.toggle("active", c.dataset.category === "All"));
    render();
    document.getElementById("polls").scrollIntoView({ behavior: "smooth" });
});

render();

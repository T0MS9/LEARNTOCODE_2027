(() => {
  const $ = (id) => document.getElementById(id);
  const KEY = "ltc-xp";
  const DAY = 24 * 60 * 60 * 1000;
  const empty = () => ({
    total: 0,
    wallet: 0,
    lastDone: 0,
    streakStart: 0,
    tasks: [],
    rewards: [],
    history: [],
  });
  const isValid = (data) =>
    data &&
    ["total", "wallet", "lastDone", "streakStart"].every((k) =>
      Number.isFinite(data[k]),
    ) &&
    ["tasks", "rewards", "history"].every(
      (k) =>
        Array.isArray(data[k]) &&
        data[k].every((i) => i && typeof i.title === "string" && i.xp > 0),
    );
  let state = empty(),
    canSave = true,
    editing = null;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!isValid(data)) throw new Error("invalid data");
      state = data;
    } catch {
      // Never overwrite data we could not read
      canSave = false;
      $("warning").textContent =
        "Saved data could not be read, so nothing will be saved. Restore a backup to continue.";
    }
  }

  function commit() {
    claimRewards();
    if (canSave) {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        $("warning").textContent = "Could not save. Download a backup now.";
      }
    }
    render();
  }

  // XP counted by a reward: earned since its last reset, limited by what is in the wallet
  const progressOf = (reward) =>
    Math.min(state.wallet, state.total - (reward.base || 0));

  // Oldest rewards are paid first, and each one spends its XP from the wallet
  function claimRewards() {
    for (const reward of state.rewards) {
      if (!reward.done && progressOf(reward) >= reward.xp) {
        state.wallet -= reward.xp;
        reward.done = Date.now();
      }
    }
  }

  // Each level needs 250 XP more than the one before
  function levelInfo(total) {
    let level = 1,
      need = 500;
    while (total >= need) {
      total -= need;
      level++;
      need += 250;
    }
    return { level, xp: total, need };
  }

  const streakAlive = () => Date.now() - state.lastDone < DAY;

  function complete(task) {
    const now = Date.now(),
      alive = streakAlive();
    const gained = task.xp * (alive ? 2 : 1);
    if (!alive) state.streakStart = now;
    state.lastDone = now;
    state.total += gained;
    state.wallet += gained;
    state.tasks = state.tasks.filter((t) => t.id !== task.id);
    state.history.unshift({ ...task, at: now, gained });
    commit();
  }

  const el = (tag, text, className = "") =>
    Object.assign(document.createElement(tag), {
      textContent: text,
      className,
    });
  const button = (text, onclick) =>
    Object.assign(el("button", text), { type: "button", onclick });
  const actions = (...buttons) => {
    const div = el("div", "", "row");
    div.append(...buttons);
    return div;
  };
  const date = (time) => new Date(time).toLocaleDateString("en-GB");

  function remove(list, item) {
    if (!confirm(`Remove "${item.title}"?`)) return;
    state[list] = state[list].filter((i) => i.id !== item.id);
    commit();
  }

  function taskCard(task) {
    const li = el("li", "", task.important ? "important" : ""),
      label = el("label", ""),
      box = el("input", "");
    box.type = "checkbox";
    box.onchange = () => complete(task);
    label.append(box, task.title);
    const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD, local time
    const due = task.due
      ? ` · ${task.due < today ? "Overdue" : "Due"} ${date(task.due + "T12:00")}`
      : "";
    li.append(
      label,
      el("p", task.desc),
      el("small", `+${task.xp} XP${due}`),
      actions(
        Object.assign(
          button(task.important ? "❗ Important" : "Important?", () => {
            task.important = !task.important;
            commit();
          }),
          { ariaPressed: String(!!task.important) },
        ),
        button("Edit", () => openEditor("tasks", task)),
        button("Remove", () => remove("tasks", task)),
      ),
    );
    return li;
  }

  function rewardCard(reward) {
    const li = el("li", "", reward.done ? "done" : "");
    li.append(el("strong", reward.title), el("p", reward.desc));
    if (reward.why) li.append(el("p", `Why: ${reward.why}`, "muted"));
    if (reward.done) {
      li.append(
        el("small", `Unlocked ${date(reward.done)} · ${reward.xp} XP`),
        actions(
          button("Revive", () => {
            reward.done = 0;
            commit();
          }),
          button("Remove", () => remove("rewards", reward)),
        ),
      );
    } else {
      const bar = Object.assign(el("progress", ""), {
        max: reward.xp,
        value: progressOf(reward),
      });
      bar.setAttribute("aria-label", `Progress to ${reward.title}`);
      li.append(
        bar,
        el("small", `${progressOf(reward)} / ${reward.xp} XP`),
        actions(
          button("Reset XP", () => {
            if (!confirm(`Set the progress of "${reward.title}" back to zero?`))
              return;
            reward.base = state.total;
            commit();
          }),
          button("Edit", () => openEditor("rewards", reward)),
          button("Remove", () => remove("rewards", reward)),
        ),
      );
    }
    return li;
  }

  function historyCard(entry) {
    const li = el("li", "");
    li.append(
      el("strong", entry.title),
      el("p", `${date(entry.at)} · +${entry.gained} XP`, "muted"),
      button("Revive", () => {
        const { at, gained, ...task } = entry;
        state.tasks.push({ ...task, id: Date.now(), due: "" });
        commit();
      }),
    );
    return li;
  }

  function renderStatus() {
    const { level, xp, need } = levelInfo(state.total);
    const percent = Math.floor((xp / need) * 100);
    $("level").textContent = `Level ${level}`;
    $("xpText").textContent = `${xp} / ${need} XP`;
    $("wallet").textContent = `${state.wallet} XP`;
    $("ooze").setAttribute("style", `width: ${percent}%`);
    $("bar").setAttribute("aria-valuenow", percent);

    const left = state.lastDone + DAY - Date.now();
    const days =
      left > 0 ? Math.floor((state.lastDone - state.streakStart) / DAY) + 1 : 0;
    document.querySelector(".status").classList.toggle("streaking", left > 0);
    $("timer").style.setProperty("--left", `${Math.max(0, left / DAY) * 100}%`);
    $("timer").classList.toggle("urgent", left > 0 && left < DAY / 8); // last 3 hours
    // Seven pips show the current week of the streak
    const lit = days ? ((days - 1) % 7) + 1 : 0;
    $("pips").textContent = "◆".repeat(lit) + "◇".repeat(7 - lit);
    if (left > 0) {
      const clock = [3600, 60, 1]
        .map((s, i) =>
          String(Math.floor(left / 1000 / s) % (i ? 60 : 24)).padStart(2, "0"),
        )
        .join(":");
      $("streak").textContent = `🔥 Day ${days} streak · 2x XP`;
      $("timer").textContent = `⏳ ${clock} left to keep it`;
    } else {
      $("streak").textContent = "No streak";
      $("timer").textContent = "💤 Complete a task to start one";
    }
    const reward = state.rewards
      .filter((r) => r.done)
      .sort((a, b) => b.done - a.done)[0];
    $("lastTask").textContent =
      `Last task: ${state.history[0]?.title ?? "none yet"}`;
    $("lastReward").textContent = `Last reward: ${reward?.title ?? "none yet"}`;
  }

  function fill(id, items, card, emptyText) {
    $(id).replaceChildren(
      ...(items.length ? items.map(card) : [el("li", emptyText, "muted")]),
    );
  }

  // Sorting works on a copy, so the saved order (date added) never changes
  const sorters = {
    added: () => 0,
    due: (a, b) => (a.due || "9999").localeCompare(b.due || "9999"), // no deadline goes last
    xp: (a, b) => b.xp - a.xp,
  };

  const rewardSorters = {
    added: () => 0,
    xp: (a, b) => b.xp - a.xp,
    progress: (a, b) => progressOf(b) / b.xp - progressOf(a) / a.xp,
  };

  function render() {
    renderStatus();
    const order = sorters[$("sort").value] ?? sorters.added;
    // Important tasks stay on top, whatever the sort
    fill(
      "tasks",
      [...state.tasks].sort(
        (a, b) => !!b.important - !!a.important || order(a, b),
      ),
      taskCard,
      "No tasks. Add your first one.",
    );
    const rewardOrder =
      rewardSorters[$("rewardSort").value] ?? rewardSorters.added;
    // Unlocked rewards go to the bottom
    fill(
      "rewards",
      [...state.rewards].sort(
        (a, b) => !!a.done - !!b.done || rewardOrder(a, b),
      ),
      rewardCard,
      "No rewards. What are you working for?",
    );
    fill(
      "history",
      state.history,
      historyCard,
      "Completed tasks show up here.",
    );
  }

  const form = $("form");
  function openEditor(list, item) {
    editing = { list, item };
    form.reset();
    const isTask = list === "tasks";
    $("editorTitle").textContent =
      `${item ? "Edit" : "New"} ${isTask ? "task" : "reward"}`;
    for (const node of form.querySelectorAll(".for-task"))
      node.hidden = !isTask;
    for (const node of form.querySelectorAll(".for-reward"))
      node.hidden = isTask;
    if (item)
      for (const key of ["title", "desc", "why", "xp", "due"])
        form.elements[key].value = item[key] ?? "";
    $("editor").showModal();
  }

  form.onsubmit = () => {
    const values = Object.fromEntries(new FormData(form));
    values.title = values.title.trim() || "Untitled";
    values.xp = Math.round(+values.xp);
    if (editing.item) Object.assign(editing.item, values);
    else state[editing.list].push({ ...values, id: Date.now(), done: 0 });
    commit();
  };
  $("preset").onchange = $("rewardPreset").onchange = (event) => {
    if (event.target.value) form.elements.xp.value = event.target.value;
  };
  $("cancel").onclick = () => $("editor").close();
  $("addTask").onclick = () => openEditor("tasks");
  $("addReward").onclick = () => openEditor("rewards");

  $("backup").onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    );
    Object.assign(document.createElement("a"), {
      href: url,
      download: "LTC_xp_backup.json",
    }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  $("restore").onchange = async (event) => {
    try {
      const data = JSON.parse(await event.target.files[0].text());
      if (!isValid(data)) throw new Error("invalid backup");
      if (!confirm("Replace all current data with this backup?")) return;
      state = data;
      canSave = true;
      $("warning").textContent = "";
      commit();
    } catch {
      $("warning").textContent = "That file is not a valid XP Manager backup.";
    } finally {
      event.target.value = "";
    }
  };

  // Keep two open tabs from overwriting each other
  addEventListener("storage", (event) => {
    if (event.key === KEY) {
      load();
      render();
    }
  });

  for (const id of ["sort", "rewardSort"]) {
    try {
      $(id).value = localStorage.getItem(`${KEY}-${id}`) || "added";
    } catch {}
    $(id).onchange = () => {
      try {
        localStorage.setItem(`${KEY}-${id}`, $(id).value);
      } catch {}
      render();
    };
  }

  load();
  render();
  setInterval(renderStatus, 1000);
})();

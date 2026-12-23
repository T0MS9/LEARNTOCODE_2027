(() => {
  const $ = (id) => document.getElementById(id);
  // To use another AI, change MODEL and askAI: the rest of the page only needs the idea object
  const MODEL = "gemini-3.5-flash-lite";
  const KEY = "ltc-gemini-key";
  const SAVED = "ltc-ideas";

  const read = (name, fallback) => { try { return localStorage.getItem(name) ?? fallback; } catch { return fallback; } };
  const write = (name, value) => { try { localStorage.setItem(name, value); return true; } catch { return false; } };
  const text = (value) => (["string", "number"].includes(typeof value) ? String(value) : "");
  const list = (value) => (Array.isArray(value) ? value : []);

  // Never trust the shape of an AI answer
  function clean(data) {
    const idea = {
      names: list(data?.names).map(text).filter(Boolean),
      description: text(data?.description),
      stats: list(data?.stats).map((s) => ({ label: text(s?.label), value: text(s?.value) })),
      abilities: list(data?.abilities).map((a) => ({ name: text(a?.name), effect: text(a?.effect) })),
      weaknesses: list(data?.weaknesses).map(text).filter(Boolean),
      twist: text(data?.twist),
    };
    if (!idea.names.length || !idea.description) throw new Error("The AI answer was incomplete. Try again.");
    return idea;
  }

  async function askAI(apiKey, idea, type, previous) {
    const prompt = `You are a game design brainstorming partner. Create a ${type} concept from the idea below.
Answer in the same language as the idea. Reply only with JSON in this shape:
{"names":[5 strings],"description":string,"stats":[{"label":string,"value":string}],"abilities":[3 or 4 {"name":string,"effect":string}],"weaknesses":[strings],"twist":string}
Stats should fit the type, for example class, health, damage and speed for an enemy.
${previous ? `Make it clearly different from this earlier version: ${previous}\n` : ""}Idea: ${idea}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }),
      signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) {
      if (response.status === 429) throw new Error("Free limit reached. Wait a minute and try again.");
      const body = await response.json().catch(() => null);
      throw new Error(body?.error?.message || `Request failed (${response.status}).`);
    }
    const data = await response.json();
    const answer = data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
    if (!answer) throw new Error("The AI did not answer. Try rewording your idea.");
    return clean(JSON.parse(answer));
  }

  const el = (tag, content = "", className = "") => Object.assign(document.createElement(tag), { textContent: content, className });
  const button = (label, onclick) => Object.assign(el("button", label), { type: "button", onclick });

  const asText = (idea) => [
    idea.names.join(" / "), idea.description,
    ...idea.stats.map((s) => `${s.label}: ${s.value}`),
    "Abilities:", ...idea.abilities.map((a) => `- ${a.name}: ${a.effect}`),
    `Weaknesses: ${idea.weaknesses.join(", ")}`, `Twist: ${idea.twist}`,
  ].join("\n");

  function card(idea, ...extra) {
    const article = el("article", "", "card");
    const stats = el("dl", "", "stats");
    for (const s of idea.stats) {
      const box = el("div");
      box.append(el("dt", s.label), el("dd", s.value));
      stats.append(box);
    }
    const abilities = el("ul"), weaknesses = el("ul");
    abilities.append(...idea.abilities.map((a) => el("li", `${a.name}: ${a.effect}`)));
    weaknesses.append(...idea.weaknesses.map((w) => el("li", w)));
    const actions = el("div", "", "row");
    const copy = button("Copy", async () => {
      try { await navigator.clipboard.writeText(asText(idea)); copy.textContent = "Copied"; }
      catch { copy.textContent = "Copy failed"; }
    });
    actions.append(copy, ...extra);
    article.append(el("h2", idea.names[0]), el("p", `Other names: ${idea.names.slice(1).join(", ")}`), el("p", idea.description),
      stats, el("h3", "Abilities"), abilities, el("h3", "Weaknesses"), weaknesses, el("h3", "Twist"), el("p", idea.twist), actions);
    return article;
  }

  let saved = [];
  try { saved = list(JSON.parse(read(SAVED, "[]"))).map(clean); }
  catch { $("status").textContent = "Saved ideas could not be read."; }

  function renderSaved() {
    $("saved").replaceChildren(...saved.map((idea) => card(idea, button("Delete", () => {
      if (!confirm(`Delete "${idea.names[0]}"?`)) return;
      saved = saved.filter((other) => other !== idea);
      write(SAVED, JSON.stringify(saved));
      renderSaved();
    }))));
    if (!saved.length) $("saved").textContent = "Nothing saved yet.";
  }

  let last = null;
  $("form").onsubmit = async (event) => {
    event.preventDefault();
    const apiKey = $("key").value.trim(), idea = $("idea").value.trim();
    if (!apiKey) { $("keyBox").open = true; $("status").textContent = "Add your API key first."; return; }
    if (!idea) return;
    const request = `${$("type").value}|${idea}`;
    $("generate").disabled = true;
    $("status").textContent = "Thinking...";
    try {
      const result = await askAI(apiKey, idea, $("type").value, last?.request === request ? last.names : "");
      last = { request, names: result.names.join(", ") };
      const keep = button("Save", () => {
        saved.unshift(result);
        keep.textContent = write(SAVED, JSON.stringify(saved)) ? "Saved" : "Could not save";
        keep.disabled = true;
        renderSaved();
      });
      $("result").replaceChildren(card(result, keep));
      $("status").textContent = "";
      $("generate").textContent = "Generate again";
    } catch (error) {
      $("status").textContent = error.message;
    } finally {
      $("generate").disabled = false;
    }
  };

  $("saveKey").onclick = () => { $("status").textContent = write(KEY, $("key").value.trim()) ? "Key saved." : "Could not save the key."; };
  $("forgetKey").onclick = () => {
    $("key").value = "";
    try { localStorage.removeItem(KEY); $("status").textContent = "Key removed."; } catch {}
  };

  $("key").value = read(KEY, "");
  $("keyBox").open = !$("key").value;
  renderSaved();
})();

const $ = (id) => document.getElementById(id);
const textLabels = {
  summary: "Krótki opis",
  description: "Opis obszaru",
  identification: "Rozpoznawanie",
  habitat: "Siedlisko",
};
let entries = [];
let data;
let mediaItems = [];
let dirty = false;

async function api(path, method = "GET", body) {
  const response = await fetch("/site/api" + path, {
    method,
    cache: "no-store",
    ...(body === undefined ? {} : {
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(body),
    }),
  });
  if (response.status === 401) location.assign("/login");
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || "Błąd " + response.status);
  return result;
}

function path(key) {
  const base = "/naturaleza/" + $("island").value + "/" + $("catalog").value;
  return key ? base + "/" + encodeURIComponent(key) : base;
}

function task(work) {
  return async (event) => {
    event?.preventDefault();
    const controls = [...document.querySelectorAll("input, select, button, textarea")];
    controls.forEach((element) => { element.disabled = true; });
    try {
      await work();
    } catch (error) {
      $("status").textContent = error.message;
    } finally {
      controls.forEach((element) => { element.disabled = false; });
    }
  };
}

function link(url, title) {
  const element = document.createElement("a");
  element.textContent = title;
  if (typeof url === "string" && url.startsWith("https://")) {
    element.href = url;
    element.target = "_blank";
    element.rel = "noopener noreferrer";
  }
  return element;
}

function checkboxes(container, values, checked, describe) {
  container.replaceChildren();
  for (const [key, value] of Object.entries(values)) {
    const row = document.createElement("div");
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = key;
    input.checked = checked.includes(key);
    label.append(input, " ", describe(key, value));
    row.append(label);
    container.append(row);
  }
  if (!container.childNodes.length) container.textContent = "Brak publicznych pozycji.";
}

function updateRights() {
  $("rights").hidden = !$("media").value;
}

function render() {
  dirty = false;
  const {record, release} = data;
  const draft = record.draft;
  $("record").hidden = false;
  $("preview").hidden = true;
  $("title").textContent = release.name;
  $("identity").textContent = [
    release.scientific_name, record.identity.record_key,
    release.sensitive ? "Karta wrażliwa. Obowiązuje zatwierdzona treść i zdjęcie." : "",
  ].filter(Boolean).join(" · ");
  $("copy").replaceChildren();
  for (const [key, value] of Object.entries(draft.copy)) {
    const label = document.createElement("label");
    label.textContent = textLabels[key];
    const input = document.createElement("textarea");
    input.rows = 3;
    input.dataset.field = key;
    input.value = value;
    label.append(input);
    $("copy").append(label);
  }
  checkboxes($("sources"), release.choices.sources, draft.sources, (url, title) => link(url, title));
  checkboxes($("links"), release.choices.links, draft.links, (_key, row) => {
    const title = row.name + (row.navigation_verified === false ? " · informacja o trasie" : "");
    return link(row.source_url, title);
  });
  const image = release.choices.image;
  $("image-credit").replaceChildren(link(image.source_url, image.credit), " · ", link(image.license_url, image.license));
  $("media-control").hidden = release.sensitive;
  $("media").replaceChildren(new Option("Zatwierdzone zdjęcie karty", ""), ...mediaItems.map(
    (item) => new Option(item.filename || item.alt, item.media_id),
  ));
  if (draft.media && !mediaItems.some((item) => item.media_id === draft.media)) {
    $("media").append(new Option("Dotychczasowe zdjęcie", draft.media));
  }
  $("media").value = draft.media || "";
  $("license").replaceChildren(...Object.keys(release.choices.licenses).map((license) => new Option(license)));
  if (draft.image?.license) $("license").value = draft.image.license;
  $("proof").value = draft.image?.source_url || "";
  updateRights();
  $("publish-tools").hidden = !record.id;
  $("versions").hidden = true;
  $("confirm").checked = false;
  $("status").textContent = record.status === "draft" ? "Zapisany szkic" : "Wersja opublikowana";
}

function filteredCards() {
  const term = $("search").value.trim().toLocaleLowerCase();
  const matched = entries.filter(({name, scientific_name, aliases, key}) => (
    [name, scientific_name, key, ...aliases].some((word) => word?.toLocaleLowerCase().includes(term))
  ));
  $("card").replaceChildren(new Option("Wybierz kartę", ""), ...matched.map(
    (item) => new Option([item.name, item.scientific_name, item.key].filter(Boolean).join(" · "), item.key),
  ));
  if (data) $("card").value = data.record.identity.record_key;
  $("status").textContent = "Pasujące karty: " + matched.length;
}

async function loadCatalog() {
  if (dirty && !window.confirm("Odrzucić niezapisane zmiany?")) {
    $("island").value = data.record.identity.island;
    $("catalog").value = data.record.identity.resource;
    return;
  }
  data = undefined;
  dirty = false;
  $("record").hidden = true;
  $("search").value = "";
  $("status").textContent = "Wczytuję katalog…";
  entries = await api(path());
  filteredCards();
}

async function openCard(key = $("card").value) {
  if (dirty && !window.confirm("Odrzucić niezapisane zmiany?")) {
    $("card").value = data.record.identity.record_key;
    return;
  }
  if (!key) {
    data = undefined;
    dirty = false;
    $("record").hidden = true;
    return;
  }
  data = await api(path(key));
  const {record} = data;
  mediaItems = data.release.sensitive ? [] : (await api("/media?island=" + record.identity.island)).items;
  render();
}

function payload() {
  const {record, release} = data;
  const media = $("media").value || null;
  const license = $("license").value;
  const selected = (id) => [...$(id).querySelectorAll("input:checked")].map((element) => element.value);
  return {
    basis: record.draft.basis,
    copy: Object.fromEntries([...$("copy").querySelectorAll("textarea")].map((field) => [field.dataset.field, field.value])),
    sources: selected("sources"),
    links: selected("links"),
    media,
    image: media ? {
      license,
      license_url: release.choices.licenses[license],
      source_url: $("proof").value,
    } : null,
  };
}

function version() {
  return {expected_version: data.record.version};
}

async function documentAction(action, body) {
  if (dirty) throw new Error("Najpierw zapisz bieżące zmiany.");
  data.record = await api("/documents/" + data.record.id + "/" + action, "POST", body);
  render();
}

function renderPreview(card) {
  const panel = $("preview");
  const heading = document.createElement("h3");
  heading.textContent = card.name;
  panel.replaceChildren(heading);
  for (const field of Object.keys(textLabels)) {
    if (!card[field]) continue;
    const paragraph = document.createElement("p");
    paragraph.textContent = card[field];
    panel.append(paragraph);
  }
  if (card.image?.url?.startsWith("https://")) {
    const image = document.createElement("img");
    image.src = card.image.url;
    image.alt = card.image.alt;
    image.width = 320;
    image.referrerPolicy = "no-referrer";
    panel.append(image, " ", link(card.image.source_url, card.image.credit), " ", link(card.image.license_url, card.image.license));
  }
  for (const item of [...(card.references || []), ...(card.related_species || []), ...(card.related_areas || []), ...(card.related_routes || []), ...(card.related_places || [])]) {
    const paragraph = document.createElement("p");
    paragraph.append(link(item.url || item.source_url, item.name || item.title));
    panel.append(paragraph);
  }
  panel.hidden = false;
  panel.scrollIntoView({block: "nearest"});
}

$("island").onchange = task(loadCatalog);
$("catalog").onchange = task(loadCatalog);
$("search").oninput = filteredCards;
$("card").onchange = task(() => openCard());
$("reload").onclick = task(() => data ? openCard(data.record.identity.record_key) : loadCatalog());
$("media").onchange = updateRights;
$("editor").oninput = () => {
  dirty = true;
  $("confirm").checked = false;
  $("preview").hidden = true;
};
$("preview-button").onclick = task(async () => {
  const result = await api(path(data.record.identity.record_key) + "/preview", "POST", payload());
  renderPreview(result.preview);
});
$("editor").onsubmit = task(async () => {
  const {record} = data;
  data.record = await api("/draft", "PUT", {
    identity: record.identity,
    payload: payload(),
    ...version(),
    base_fingerprint: record.base_fingerprint,
  });
  render();
});
$("publish").onclick = task(() => documentAction("publish", {...version(), review_confirmed: $("confirm").checked}));
$("rebase").onclick = task(async () => {
  await documentAction("rebase", version());
  await openCard(data.record.identity.record_key);
});
$("history").onclick = task(async () => {
  const history = await api("/documents/" + data.record.id + "/history");
  $("revision").replaceChildren(...history.items.map(
    (item) => new Option(item.version + " · " + item.action + " · " + item.created_at, item.version),
  ));
  $("versions").hidden = false;
});
$("restore").onclick = task(() => documentAction("restore", {
  ...version(), version: Number($("revision").value),
}));
window.addEventListener("beforeunload", (event) => { if (dirty) event.preventDefault(); });

await task(async () => {
  const config = await api("/options");
  $("island").replaceChildren(...config.islands.map((island) => new Option(island, island)));
  $("island").value = "tenerife";
  await loadCatalog();
})();

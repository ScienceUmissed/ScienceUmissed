let students = [], filter = "pending";
const db = supabaseClient;

function note(id, text, ok) { const m = $(id); m.textContent = text; m.className = "msg " + (ok ? "ok" : "err"); }

function tab(name) {
  ["students", "videos", "schedule"].forEach(t => {
    $(t).classList.toggle("hidden", t !== name);
    $("t-" + t).classList.toggle("active", t === name);
  });
}

async function init() {
  const me = await getProfile();
  if (!me || me.role !== "admin") return (location.href = "login.html");
  loadStudents(); loadVideos(); loadSchedule();
}

/* ---------- STUDENTS ---------- */
async function loadStudents() {
  const { data, error } = await db.from("profiles").select("*").eq("role", "student").order("created_at", { ascending: false });
  if (error) { $("studentList").textContent = "Could not load students: " + error.message; return; }
  students = data;
  const n = students.filter(s => s.status === "pending").length;
  $("pendingCount").textContent = n; $("pendingCount").classList.toggle("hidden", !n);
  renderStudents();
}

function renderStudents() {
  const count = s => s === "all" ? students.length : students.filter(x => x.status === s).length;
  $("filters").replaceChildren(...["pending", "approved", "rejected", "all"].map(f =>
    el("button", { class: "btn sm" + (f === filter ? "" : " ghost"), textContent: `${f[0].toUpperCase() + f.slice(1)} (${count(f)})`,
      onclick: () => { filter = f; renderStudents(); } })));

  const list = filter === "all" ? students : students.filter(s => s.status === filter);
  $("studentList").replaceChildren(...(list.length ? list.map(studentCard) : [el("p", { class: "muted", textContent: "Nobody here." })]));
}

function studentCard(s) {
  const name = el("input", { value: s.full_name || "" });
  const grade = el("select", {}, ...["11", "12"].map(g => el("option", { value: g, textContent: g, selected: String(s.grade) === g })));
  const phone = el("input", { value: s.phone || "", type: "tel" });
  const status = el("select", {}, ...["pending", "approved", "rejected"].map(v => el("option", { value: v, textContent: v, selected: s.status === v })));
  const field = (l, i) => el("div", {}, el("label", { textContent: l }), i);
  const save = async (patch, msg) => {
    const { error } = await db.from("profiles").update(patch).eq("id", s.id);
    if (error) return (msg.textContent = error.message);
    loadStudents();
  };
  const msg = el("span", { class: "muted" });
  const collect = () => ({ full_name: name.value.trim(), grade: +grade.value, phone: phone.value.trim(), status: status.value });

  const actions = el("div", { class: "actions" });
  if (s.status !== "approved") actions.append(el("button", { class: "btn sm", textContent: "Approve", onclick: () => save({ ...collect(), status: "approved" }, msg) }));
  if (s.status === "pending") actions.append(el("button", { class: "btn sm danger", textContent: "Reject", onclick: () => save({ ...collect(), status: "rejected" }, msg) }));
  actions.append(
    el("button", { class: "btn sm ghost", textContent: "Save changes", onclick: () => save(collect(), msg) }),
    el("button", { class: "btn sm danger", textContent: "Remove", onclick: async () => {
      if (!confirm(`Remove ${s.full_name || s.email}'s profile? They will no longer be able to sign in.`)) return;
      const { error } = await db.from("profiles").delete().eq("id", s.id);
      if (error) msg.textContent = error.message; else loadStudents();
    } }), msg);

  return el("div", { class: "card" },
    el("h4", {}, s.email + " ", el("span", { class: "badge " + s.status, textContent: s.status }),
      el("span", { class: "muted", style: "font-weight:400;font-size:.82rem", textContent: "  joined " + new Date(s.created_at).toLocaleDateString() })),
    el("div", { class: "row" }, field("Name", name), field("Grade", grade), field("Phone", phone), field("Status", status)),
    actions);
}

/* ---------- VIDEOS ---------- */
$("vf").onsubmit = async e => {
  e.preventDefault();
  const file = $("vfile").files[0], url = $("vurl").value.trim();
  if (!file && !url) return note("vmsg", "Choose a video file or paste a link.");
  $("vgo").disabled = true; note("vmsg", file ? "Uploading... keep this page open." : "Saving...", true);
  let path = null;
  if (file) {
    path = `${$("vsubject").value}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const { error } = await db.storage.from("videos").upload(path, file);
    if (error) { $("vgo").disabled = false; return note("vmsg", error.message); }
  }
  const { error } = await db.from("videos").insert({
    title: $("vtitle").value.trim(), subject: $("vsubject").value,
    grade: $("vgrade").value ? +$("vgrade").value : null,
    storage_path: path, url: file ? null : url
  });
  $("vgo").disabled = false;
  if (error) return note("vmsg", error.message);
  $("vf").reset(); note("vmsg", "Video added.", true); loadVideos();
};

async function loadVideos() {
  const { data, error } = await db.from("videos").select("*").order("created_at", { ascending: false });
  if (error) { $("videoList").textContent = error.message; return; }
  const subj = { math: "Mathematics", physics: "Physical Sciences" };
  $("videoList").replaceChildren(...(data.length ? data.map(v => el("div", { class: "card" },
    el("h4", { textContent: v.title }),
    el("p", { class: "muted", textContent: `${subj[v.subject]} · ${v.grade ? "Grade " + v.grade : "Grade 11 & 12"}` }),
    el("button", { class: "btn sm danger", textContent: "Delete", onclick: async () => {
      if (!confirm("Delete this video?")) return;
      if (v.storage_path) await db.storage.from("videos").remove([v.storage_path]);
      await db.from("videos").delete().eq("id", v.id); loadVideos();
    } }))) : [el("p", { class: "muted", textContent: "No videos uploaded yet." })]));
}

/* ---------- SCHEDULE ---------- */
const sched = { slink: "class_link", g11t: "grade11_topic", g11s: "grade11_start", g11e: "grade11_end", g12t: "grade12_topic", g12s: "grade12_start", g12e: "grade12_end" };

async function loadSchedule() {
  const { data } = await db.from("home_content").select("*").order("id", { ascending: false }).limit(1);
  if (data && data[0]) for (const [id, col] of Object.entries(sched)) $(id).value = data[0][col] || "";
}

$("sf").onsubmit = async e => {
  e.preventDefault();
  const row = {}; for (const [id, col] of Object.entries(sched)) row[col] = $(id).value.trim();
  const { error } = await db.from("home_content").insert(row);   // home page reads the newest row
  note("smsg", error ? error.message : "Saved. The home page now shows this schedule.", !error);
};

init();

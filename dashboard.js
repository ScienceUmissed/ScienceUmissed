function show(id, btn) {
  ["math", "physics"].forEach(s => $(s).classList.toggle("hidden", s !== id));
  document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("active", b === btn));
}

async function init() {
  const me = await getProfile();
  if (!me) return (location.href = "login.html");
  if (me.role === "admin") return (location.href = "admin.html");
  if (me.status !== "approved") { await supabaseClient.auth.signOut(); return (location.href = "login.html"); }

  $("studentInfo").textContent = `${me.full_name || me.email} · Grade ${me.grade ?? "?"}`;

  const { data, error } = await supabaseClient.from("videos").select("*")
    .or(`grade.is.null,grade.eq.${me.grade}`).order("created_at", { ascending: false });
  if (error) return ($("math").append(el("p", { class: "muted", textContent: "Could not load videos." })));

  for (const v of data) {
    const card = el("div", { class: "video-card card" }, el("h4", { textContent: v.title }));
    if (v.storage_path) {
      const { data: s } = await supabaseClient.storage.from("videos").createSignedUrl(v.storage_path, 3600);
      if (s) card.append(el("video", { controls: true, preload: "metadata", src: s.signedUrl, controlsList: "nodownload" }));
    } else if (v.url) {
      card.append(el("a", { href: v.url, target: "_blank", rel: "noopener", textContent: "Open video" }));
    }
    $(v.subject).append(card);
  }
  ["math", "physics"].forEach(s => {
    if (!$(s).querySelector(".card")) $(s).append(el("p", { class: "muted", textContent: "No videos yet. Check back soon." }));
  });
}
init();

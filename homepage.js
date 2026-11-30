const SUPABASE_URL = "https://apdiycyainqyqnfhmyci.supabase.co";
const SUPABASE_KEY = "sb_publishable_V-m9Jpk97sCK9aZHd8EpAg_N2o4aLSP";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

document.addEventListener("DOMContentLoaded", () => {
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(".card").forEach(card => observer.observe(card));
  loadHomeContent();
});

async function loadHomeContent() {
  const box = document.getElementById("teamsInfo");
  const set = (id, text) => { const e = document.getElementById(id); if (e) e.textContent = text; };

  const { data, error } = await supabaseClient
    .from("home_content").select("*").order("id", { ascending: false }).limit(1);

  if (error || !data || data.length === 0) {
    if (box) box.textContent = "No class available yet.";
    return;
  }

  const item = data[0];

  if (box) {
    box.innerHTML = "";

    if (item.class_link) {
      const a = document.createElement("a");
      a.href = item.class_link;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "▶ Join Class";
      box.appendChild(a);
    }

    const downloadBtn = document.createElement("a");
    downloadBtn.href = "#";
    downloadBtn.textContent = "⬇ Download Teams";
    downloadBtn.onclick = function (e) {
      e.preventDefault();
      const ua = navigator.userAgent.toLowerCase();
      if (ua.includes("android")) {
        window.location.href = "https://play.google.com/store/apps/details?id=com.microsoft.teams";
      } else if (ua.includes("iphone") || ua.includes("ipad")) {
        window.location.href = "https://apps.apple.com/app/microsoft-teams/id1113153706";
      } else {
        window.location.href = "https://www.microsoft.com/microsoft-teams/download-app";
      }
    };
    box.appendChild(downloadBtn);
  }

  set("g11Topic", item.grade11_topic || "No topic");
  set("g11Time", `${item.grade11_start || "--"} - ${item.grade11_end || "--"}`);
  set("g12Topic", item.grade12_topic || "No topic");
  set("g12Time", `${item.grade12_start || "--"} - ${item.grade12_end || "--"}`);
}

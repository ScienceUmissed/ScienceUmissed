// shows problems on the page itself instead of failing silently
function banner(t) {
  let b = document.getElementById("errBanner");
  if (!b) {
    b = document.createElement("div"); b.id = "errBanner";
    b.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99;background:#b3261e;color:#fff;padding:10px 16px;font:14px sans-serif";
    document.body.prepend(b);
  }
  b.textContent = t;
}
window.addEventListener("error", e => banner("Script error: " + e.message));
window.addEventListener("unhandledrejection", e => banner("Error: " + (e.reason && e.reason.message || e.reason)));
if (typeof supabase === "undefined") banner("The Supabase library did not load. Check your internet connection.");

const SUPABASE_URL = "https://apdiycyainqyqnfhmyci.supabase.co";
const SUPABASE_KEY = "sb_publishable_V-m9Jpk97sCK9aZHd8EpAg_N2o4aLSP";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// tiny DOM helper (uses textContent, so user-entered text is always safe)
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else e[k] = v;
  }
  kids.flat().forEach(c => c != null && e.append(c));
  return e;
}
const $ = id => document.getElementById(id);

async function getProfile() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) return null;
  const { data } = await supabaseClient.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
  return data;
}

async function logout() {
  await supabaseClient.auth.signOut();
  window.location.href = "login.html";
}

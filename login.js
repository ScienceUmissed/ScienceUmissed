function show(t, ok) { const m = $("msg"); m.textContent = t; m.className = "msg " + (ok ? "ok" : "err"); }
$("f").onsubmit = async e => {
  e.preventDefault(); $("go").disabled = true; $("msg").classList.add("hidden");
  const { error } = await supabaseClient.auth.signInWithPassword({ email: $("email").value.trim(), password: $("pw").value });
  if (error) { $("go").disabled = false; return show("Wrong email or password."); }
  const p = await getProfile();
  if (p && p.role === "admin") return location.href = "admin.html";
  if (p && p.status === "approved") return location.href = "dashboard.html";
  await supabaseClient.auth.signOut(); $("go").disabled = false;
  if (p && p.status === "rejected") show("Your registration was not approved. Please contact your tutor.");
  else show("Your account is still waiting for verification. Please check back soon.", true);
};

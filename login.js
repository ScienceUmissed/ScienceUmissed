function show(t, ok) { const m = $("msg"); m.textContent = t; m.className = "msg " + (ok ? "ok" : "err"); }
$("f").onsubmit = async e => {
  e.preventDefault(); $("go").disabled = true; $("msg").classList.add("hidden");
  const { error } = await supabaseClient.auth.signInWithPassword({ email: $("email").value.trim(), password: $("pw").value });
  if (error) {
    $("go").disabled = false;
    if (!/confirm/i.test(error.message)) return show("Wrong email or password.");
    show("Please confirm your email first: open the email we sent you and click the link.");
    $("msg").append(" ", el("a", { href: "#", textContent: "Resend confirmation email", onclick: async ev => {
      ev.preventDefault();
      const r = await supabaseClient.auth.resend({ type: "signup", email: $("email").value.trim(),
        options: { emailRedirectTo: new URL("confirmed.html", location.href).href } });
      show(r.error ? r.error.message : "Confirmation email sent. Check your inbox and spam folder.", !r.error);
    } }));
    return;
  }
  const p = await getProfile();
  if (p && p.role === "admin") return location.href = "admin.html";
  if (p && p.status === "approved") return location.href = "dashboard.html";
  await supabaseClient.auth.signOut(); $("go").disabled = false;
  if (p && p.status === "rejected") show("Your registration was not approved. Please contact your tutor.");
  else show("Your account is still waiting for verification. Please check back soon.", true);
};

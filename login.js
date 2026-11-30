function show(t, ok) { const m = $("msg"); m.textContent = t; m.className = "msg " + (ok ? "ok" : "err"); }

$("f").onsubmit = async e => {
  e.preventDefault(); $("go").disabled = true; $("msg").classList.add("hidden");
  const email = $("email").value.trim();

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password: $("pw").value });
  if (error) {
    $("go").disabled = false;

    if (/confirm/i.test(error.message)) {
      show("Please confirm your email first: open the email we sent you and click the link.");
      $("msg").append(" ", el("a", { href: "#", textContent: "Resend confirmation email", onclick: async ev => {
        ev.preventDefault();
        const r = await supabaseClient.auth.resend({ type: "signup", email,
          options: { emailRedirectTo: new URL("confirmed.html", location.href).href } });
        show(r.error ? r.error.message : "Confirmation email sent. Check your inbox and spam folder.", !r.error);
      } }));
      return;
    }
    if (/invalid login credentials/i.test(error.message)) return show("Wrong email or password.");
    return show("Sign-in error: " + error.message);   // shows the real reason instead of hiding it
  }

  // load the profile directly so any problem is shown, not swallowed
  const { data: p, error: pErr } = await supabaseClient.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
  if (pErr) { await supabaseClient.auth.signOut(); $("go").disabled = false; return show("Signed in, but your profile could not be loaded: " + pErr.message); }
  if (!p)   { await supabaseClient.auth.signOut(); $("go").disabled = false; return show("Signed in, but no profile exists for this account."); }

  if (p.role === "admin") return location.href = "admin.html";
  if (p.status === "approved") return location.href = "dashboard.html";

  await supabaseClient.auth.signOut(); $("go").disabled = false;
  if (p.status === "rejected") show("Your registration was not approved. Please contact your tutor.");
  else show("Your account is still waiting for verification. Please check back soon.", true);
};

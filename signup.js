$("f").onsubmit = async e => {
  e.preventDefault();
  const msg = $("msg"); msg.classList.add("hidden");
  const fail = t => { msg.textContent = t; msg.classList.remove("hidden"); $("go").disabled = false; };

  if ($("pw").value !== $("pw2").value) return fail("Passwords do not match.");
  $("go").disabled = true; $("go").textContent = "Signing up...";

  try {
    const { data, error } = await supabaseClient.auth.signUp({
      email: $("email").value.trim(),
      password: $("pw").value,
      options: { emailRedirectTo: new URL("confirmed.html", location.href).href, data: { full_name: $("name").value.trim(), grade: $("grade").value, phone: $("phone").value.trim() } }
    });
    $("go").textContent = "Sign Up";
    if (error) return fail(error.message);

    // Supabase returns a user with no identities when the email already exists
    if (data.user && data.user.identities && data.user.identities.length === 0)
      return fail("This email is already registered. Try signing in instead.");

    const needsEmail = !data.session;           // true when "Confirm email" is switched on
    if (data.session) await supabaseClient.auth.signOut();

    $("box").replaceChildren(
      el("h3", { textContent: "You're registered" }),
      el("p", { textContent: needsEmail
        ? "Step 1: check your inbox (and spam) for a confirmation email and click the link. Step 2: your tutor will then verify your account before you can sign in."
        : "Thank you! Your account is waiting for verification by your tutor. You'll be able to sign in once you've been approved." }),
      el("a", { class: "btn", href: "index.html", textContent: "Back to home", style: "text-align:center;width:100%" })
    );
  } catch (err) {
    $("go").textContent = "Sign Up";
    fail("Something went wrong: " + err.message);
  }
};

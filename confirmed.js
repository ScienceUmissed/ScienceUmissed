(async function () {
  const params = new URLSearchParams(location.hash.slice(1) + "&" + location.search.slice(1));
  const bad = params.get("error_description") || params.get("error");

  if (bad) {
    $("title").textContent = "This link didn't work";
    $("text").textContent = "The confirmation link has expired or was already used. Go to Sign In and press \"Resend confirmation email\".";
    return;
  }

  // the Supabase library reads the link and signs the learner in; wait for that, then sign them out again
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) await supabaseClient.auth.signOut();

  $("title").textContent = "Email confirmed";
  $("text").textContent = "Thank you! Your email is verified. Your tutor will now approve your account. Once approved you can sign in and start learning.";
})();

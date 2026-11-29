let mode = "login";
const form = document.querySelector("#auth-form");
const title = document.querySelector("#auth-title");
const subtitle = document.querySelector("#auth-subtitle");
const submit = document.querySelector("#auth-submit");
const errorBox = document.querySelector("#auth-error");
const nameField = document.querySelector("#name-field");
const passwordHint = document.querySelector("#password-hint");

function setMode(nextMode) {
  mode = nextMode;
  const signup = mode === "signup";
  document.querySelector("#tab-login").classList.toggle("active", !signup);
  document.querySelector("#tab-signup").classList.toggle("active", signup);
  nameField.hidden = !signup;
  form.elements.display_name.required = signup;
  form.elements.password.autocomplete = signup ? "new-password" : "current-password";
  form.elements.password.minLength = signup ? 10 : 1;
  passwordHint.hidden = !signup;
  title.textContent = signup ? "Create your account" : "Welcome back";
  subtitle.textContent = signup ? "Set up a private space for your work." : "Sign in to pick up where you left off.";
  submit.innerHTML = signup ? 'Create account <span>→</span>' : 'Sign in <span>→</span>';
  errorBox.textContent = "";
}

document.querySelector("#tab-login").addEventListener("click", () => setMode("login"));
document.querySelector("#tab-signup").addEventListener("click", () => setMode("signup"));

fetch("/auth/me").then((response) => { if (response.ok) window.location.replace("/app/"); }).catch(() => {});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.textContent = "";
  submit.disabled = true;
  const data = new FormData(form);
  const body = { email: data.get("email"), password: data.get("password") };
  if (mode === "signup") body.display_name = data.get("display_name");
  try {
    const response = await fetch(mode === "signup" ? "/auth/signup" : "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.detail || "Unable to sign in. Please try again.");
    }
    window.location.assign("/app/");
  } catch (error) {
    errorBox.textContent = error.message || "Unable to reach the server.";
  } finally {
    submit.disabled = false;
  }
});

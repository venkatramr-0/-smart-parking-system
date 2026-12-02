function showAuthMessage(message, tone) {
    const element = document.getElementById("message");
    element.className = `notice notice-${tone} mt-3`;
    element.textContent = message;
}

async function submitAuth(form, endpoint, payload, button, pendingLabel) {
    const originalLabel = button.textContent.trim();
    button.disabled = true;
    button.textContent = pendingLabel;
    form.setAttribute("aria-busy", "true");
    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Please try again.");
        return data;
    } finally {
        button.disabled = false;
        button.textContent = originalLabel;
        form.removeAttribute("aria-busy");
    }
}

const registerForm = document.getElementById("registerForm");
if (registerForm) {
    registerForm.addEventListener("submit", async event => {
        event.preventDefault();
        const form = new FormData(registerForm);
        const password = form.get("password");
        if (password !== form.get("confirm_password")) {
            showAuthMessage("Those passwords don't match yet. Please check and try again.", "error");
            registerForm.elements.confirm_password.focus();
            return;
        }
        try {
            const data = await submitAuth(registerForm, "/api/auth/register", {
                full_name: form.get("full_name").trim(),
                email: form.get("email").trim().toLowerCase(),
                phone: form.get("phone").trim(),
                password
            }, registerForm.querySelector("button[type=submit]"), "Creating your account...");
            showAuthMessage(data.message, "success");
            registerForm.reset();
            window.setTimeout(() => { window.location.href = "login.html"; }, 1100);
        } catch (error) {
            showAuthMessage(error.message || "Unable to connect. Please try again.", "error");
        }
    });
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();
        const form = new FormData(loginForm);
        try {
            const data = await submitAuth(loginForm, "/api/auth/login", {
                email: form.get("email").trim().toLowerCase(),
                password: form.get("password")
            }, loginForm.querySelector("button[type=submit]"), "Signing you in...");
            showAuthMessage("Welcome back. Taking you to your dashboard...", "success");
            window.setTimeout(() => {
                window.location.href = data.user.role === "admin" ? "admin-dashboard.html" : "dashboard.html";
            }, 500);
        } catch (error) {
            showAuthMessage(error.message || "Unable to connect. Please try again.", "error");
        }
    });
}

document.querySelectorAll("[data-password-toggle]").forEach(toggle => {
    toggle.addEventListener("click", () => {
        const input = document.getElementById(toggle.dataset.passwordToggle);
        const showing = input.type === "password";
        input.type = showing ? "text" : "password";
        toggle.textContent = showing ? "Hide" : "Show";
        toggle.setAttribute("aria-label", `${showing ? "Hide" : "Show"} password`);
    });
});

if (registerForm) {
    const passwordInput = registerForm.elements.password;
    const meter = document.getElementById("passwordMeter");
    const hint = document.getElementById("passwordHint");
    passwordInput.addEventListener("input", () => {
        const password = passwordInput.value;
        const score = [password.length >= 8, password.length >= 12, /[A-Z]/.test(password) && /[a-z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
        meter.style.width = `${Math.min(score * 20, 100)}%`;
        meter.style.background = score < 3 ? "#dc8d55" : score < 5 ? "#d3ae4e" : "#16805e";
        hint.textContent = !password ? "Use at least 8 characters." : score < 3 ? "Add length, numbers, or symbols for a stronger password." : score < 5 ? "Good start. A longer mix is even stronger." : "Strong password.";
    });
}

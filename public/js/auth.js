
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const form = new FormData(registerForm);

        const full_name = form.get("full_name");
        const email = form.get("email");
        const phone = form.get("phone");
        const password = form.get("password");
        const confirm_password = form.get("confirm_password");

        const message = document.getElementById("message");

        if (password !== confirm_password) {
            message.className = "alert alert-danger mt-3";
            message.textContent = "Passwords do not match.";
            return;
        }

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    full_name,
                    email,
                    phone,
                    password
                })
            });

            const data = await response.json();

            message.className = response.ok
                ? "alert alert-success mt-3"
                : "alert alert-danger mt-3";

            message.textContent = data.message;

            if (response.ok) {
                registerForm.reset();
            }

        } catch (error) {
            message.className = "alert alert-danger mt-3";
            message.textContent = "Unable to connect to server.";
        }
    });
}

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const form = new FormData(loginForm);

        const email = form.get("email");
        const password = form.get("password");

        const message = document.getElementById("message");

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                message.className = "alert alert-success mt-3";
                message.textContent = "Login successful!";

                setTimeout(() => {
                    window.location.href = "dashboard.html";
                }, 700);
            } else {
                message.className = "alert alert-danger mt-3";
                message.textContent = data.message;
            }

        } catch (error) {
            message.className = "alert alert-danger mt-3";
            message.textContent = "Unable to connect to server.";
        }
    });
}

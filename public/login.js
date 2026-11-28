const loginForm = document.getElementById("login-form");
const loginSubmit = document.getElementById("login-submit");

document.getElementById("register-link").href = "/register.html" + window.location.search;

async function redirectIfLoggedIn() {
    await authReady;
    if (currentUser) {
        window.location.replace(getNextUrl());
    }
}
redirectIfLoggedIn();

function validateLoginForm() {
    const problems = {};
    const email = loginForm.elements.email.value.trim();
    const password = loginForm.elements.password.value;

    if (email === "") {
        problems.email = "Enter your email address.";
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
        problems.email = "Enter a valid email address.";
    }

    if (password === "") {
        problems.password = "Enter your password.";
    }

    return problems;
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFormErrors(loginForm);

    const problems = validateLoginForm();
    const fields = Object.keys(problems);
    if (fields.length > 0) {
        for (const field of fields) {
            showFieldError(loginForm, field, problems[field]);
        }
        loginForm.elements[fields[0]].focus();
        return;
    }

    loginSubmit.disabled = true;
    try {
        const result = await apiRequest("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({
                email: loginForm.elements.email.value.trim(),
                password: loginForm.elements.password.value,
            }),
        });

        if (result.ok) {
            window.location.href = getNextUrl();
            return;
        }
        showServerError(loginForm, result);
    } catch {
        showFormError(loginForm, "Could not reach the server. Check your connection and try again.");
    } finally {
        loginSubmit.disabled = false;
    }
});
const registerForm = document.getElementById("register-form");
const registerSubmit = document.getElementById("register-submit");

document.getElementById("login-link").href = "/login.html" + window.location.search;

async function redirectIfLoggedIn() {
    await authReady;
    if (currentUser) {
        window.location.replace(getNextUrl());
    }
}
redirectIfLoggedIn();

function validateRegisterForm() {
    const problems = {};
    const fullName = registerForm.elements.fullName.value.trim();
    const email = registerForm.elements.email.value.trim();
    const password = registerForm.elements.password.value;
    const confirmPassword = registerForm.elements.confirmPassword.value;

    if (fullName === "") {
        problems.fullName = "Enter your full name.";
    } else if (fullName.length > 100) {
        problems.fullName = "Your name must be 100 characters or fewer.";
    }

    if (email === "") {
        problems.email = "Enter your email address.";
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
        problems.email = "Enter a valid email address.";
    }

    if (password === "") {
        problems.password = "Choose a password.";
    } else if (password.length < 8) {
        problems.password = "Your password must be at least 8 characters.";
    } else if (password.length > 128) {
        problems.password = "Your password must be 128 characters or fewer.";
    }

    if (confirmPassword === "") {
        problems.confirmPassword = "Type your password again.";
    } else if (confirmPassword !== password) {
        problems.confirmPassword = "The passwords do not match.";
    }

    return problems;
}

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFormErrors(registerForm);

    const problems = validateRegisterForm();
    const fields = Object.keys(problems);
    if (fields.length > 0) {
        for (const field of fields) {
            showFieldError(registerForm, field, problems[field]);
        }
        registerForm.elements[fields[0]].focus();
        return;
    }

    registerSubmit.disabled = true;
    try {
        const result = await apiRequest("/api/auth/register", {
            method: "POST",
            body: JSON.stringify({
                fullName: registerForm.elements.fullName.value.trim(),
                email: registerForm.elements.email.value.trim(),
                password: registerForm.elements.password.value,
            }),
        });

        if (result.ok) {
            window.location.href = getNextUrl();
            return;
        }

        if (result.status === 409) {
            showFieldError(registerForm, "email", "An account with this email already exists. Try logging in instead.");
        } else {
            showServerError(registerForm, result);
        }
    } catch {
        showFormError(registerForm, "Could not reach the server. Check your connection and try again.");
    } finally {
        registerSubmit.disabled = false;
    }
});
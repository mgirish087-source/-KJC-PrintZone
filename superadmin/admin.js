document.getElementById('showPasswordCheckbox').addEventListener('change', function () {
  const passwordInput = document.getElementById('password');
  passwordInput.type = this.checked ? 'text' : 'password';
});

function showAlertMessage(message, isSuccess) {
  const alertBox = document.getElementById('alertMessage');
  const alertText = document.getElementById('alertText');

  alertText.innerText = message;
  alertBox.className = `alert-box ${isSuccess ? 'success' : 'error'} show`;

  // Auto-hide after 4 seconds
  setTimeout(() => {
    hideAlertMessage();
  }, 4000);
}

function hideAlertMessage() {
  const alertBox = document.getElementById('alertMessage');
  alertBox.classList.remove('show');
}

document.getElementById('loginForm').addEventListener('submit', async function (e) {
  e.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const submitBtn = document.getElementById('submitBtn');

  submitBtn.disabled = true;

  try {
    const response = await fetch("https://2w7946a5m2.execute-api.ap-south-1.amazonaws.com/printzone/admin-login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const result = await response.json();

    if (response.status === 200 && result.role === "superadmin") {
      localStorage.setItem("isSuperAdmin", "true");
      showAlertMessage(result.message, true);
      setTimeout(() => {
        window.location.href = "super_dashboard.html";
      }, 1500);
    } else {
      showAlertMessage(result.message, false);
    }

  } catch (error) {
    showAlertMessage("Server error. Please try again later.", false);
  } finally {
    submitBtn.disabled = false;
  }
});

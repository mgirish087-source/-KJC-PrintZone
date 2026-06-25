let otpTimerInterval;
let otpTimeLeft = 30;

document.addEventListener("DOMContentLoaded", () => {
  const backIcon = document.getElementById("backIcon");
  if (backIcon) backIcon.style.display = "none";
});

function showOTPCard() {
  const register = document.getElementById("register").value.trim();
  const emailError = document.getElementById("emailError");
  emailError.textContent = "";

  if (!register || register.length < 5) {
    emailError.textContent = "!Please enter email address";
    return;
  }

  const email = register + "@kristujayanti.com";
  const popup = document.getElementById("popupSuccess");

  // Call Lambda API to send OTP
  fetch("https://2w7946a5m2.execute-api.ap-south-1.amazonaws.com/printzone/send-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email })
  })
    .then(res => res.json())
    .then(result => {
      if (result.message === "OTP sent successfully") {
        // Success UI
        popup.textContent = "OTP has been sent Successfully!";
        popup.style.display = "block";
        setTimeout(() => {
          popup.style.display = "none";
        }, 3000);

        document.getElementById("otpEmail").textContent = email;
        document.getElementById("emailCard").style.display = "none";
        document.getElementById("otpCard").style.display = "flex";
        document.getElementById("backIcon").style.display = "block";
        document.getElementById("otpCard").scrollIntoView({ behavior: 'smooth' });

        clearOTPInputs();
        setTimeout(() => {
          document.querySelector("#otpCard .otp-inputs input").focus();
        }, 100);

        startOTPTimer();
      } else {
        emailError.textContent = result.error || "Failed to send OTP. Try again.";
      }
    })
    .catch(err => {
      console.error(err);
      emailError.textContent = "Server error. Please try again later.";
    });
}

function goBackToEmail() {
  document.getElementById("otpCard").style.display = "none";
  document.getElementById("emailCard").style.display = "flex";
  document.getElementById("backIcon").style.display = "none";
  clearOTPInputs();
}

function clearOTPInputs() {
  const inputs = document.querySelectorAll(".otp-inputs input");
  inputs.forEach(input => input.value = "");
}

function filterEmailInput(input) {
  input.value = input.value.replace(/[^a-zA-Z0-9]/g, '');
}

function filterOTP(input) {
  input.value = input.value.replace(/[^0-9]/g, '');
}

function moveToNext(current, index) {
  if (current.value.length === 1) {
    const nextInput = document.querySelectorAll(".otp-inputs input")[index + 1];
    if (nextInput) nextInput.focus();
  }
}

function resendOTP() {
  const resendBtn = document.querySelector(".resend");
  resendBtn.textContent = "Sending...";
  resendBtn.style.pointerEvents = "none";
  resendBtn.classList.remove("highlight-resend");

  // Re-trigger OTP sending
  showOTPCard();

  setTimeout(() => {
    resendBtn.textContent = "Re-send OTP";
    resendBtn.style.pointerEvents = "auto";
  }, 3000);
}

function submitOTP() {
  const otpInputs = document.querySelectorAll(".otp-inputs input");
  const otpError = document.getElementById("otpError");
  let otp = "";
  let isInvalid = false;

  otpInputs.forEach(input => {
    otp += input.value;
    if (input.value.trim() === "") {
      input.classList.add("input-error");
      isInvalid = true;
    } else {
      input.classList.remove("input-error");
    }
  });

  if (otp.length !== 6 || isInvalid) {
    otpError.textContent = "Please enter a valid 6-digit OTP";
    return;
  }

  otpError.textContent = "";
  const submitBtn = document.querySelector("#otpCard .btn");
  submitBtn.textContent = "Verifying...";
  submitBtn.disabled = true;

  const email = document.getElementById("otpEmail").textContent;

  fetch("https://2w7946a5m2.execute-api.ap-south-1.amazonaws.com/printzone/verify-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, otp })
  })
    .then(res => res.json())
    .then(result => {
      if (result.message === "OTP verified successfully") {
        alert("OTP Verified Successfully!");
        setTimeout(() => {
          window.location.href = "select.html";
        }, 1000);
      } else {
        otpError.textContent = result.error || "OTP verification failed.";
      }
    })
    .catch(err => {
      console.error(err);
      otpError.textContent = "Server error. Try again.";
    })
    .finally(() => {
      submitBtn.textContent = "Submit";
      submitBtn.disabled = false;
    });
}
function startOTPTimer() {
  otpTimeLeft = 30;
  const otpTimer = document.getElementById("otpTimer");
  const resendBtn = document.querySelector(".resend");

  otpTimer.textContent = `00:30`;
  resendBtn.classList.remove("highlight-resend");

  clearInterval(otpTimerInterval);
  otpTimerInterval = setInterval(() => {
    otpTimeLeft--;
    const mins = String(Math.floor(otpTimeLeft / 60)).padStart(2, '0');
    const secs = String(otpTimeLeft % 60).padStart(2, '0');
    otpTimer.textContent = `${mins}:${secs}`;

    if (otpTimeLeft <= 0) {
      clearInterval(otpTimerInterval);
      resendBtn.classList.add("highlight-resend");
    }
  }, 1000);
}

let otpTimerInterval;
let otpTimeLeft = 30;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("backIcon").style.display = "none";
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

  // Show success popup
  const popup = document.getElementById("popupSuccess");
  popup.textContent = "OTP has been sent Successfully!";
  popup.style.display = "block";
  setTimeout(() => {
    popup.style.display = "none";
  }, 3000);

  // Set email display
  document.getElementById("otpEmail").textContent = email;

  // Show OTP card, hide email card
  document.getElementById("emailCard").style.display = "none";
  document.getElementById("otpCard").style.display = "flex";
  document.getElementById("backIcon").style.display = "block";
  document.getElementById("otpCard").scrollIntoView({ behavior: 'smooth' });

  clearOTPInputs(); // clear previous OTP
  setTimeout(() => {
    document.querySelector("#otpCard .otp-inputs input").focus();
  }, 100);

  startOTPTimer();
}

function goBackToEmail() {
  document.getElementById("otpCard").style.display = "none";
  document.getElementById("emailCard").style.display = "flex";
  document.getElementById("backIcon").style.display = "none";
  clearOTPInputs(); // clear OTP when going back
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

  setTimeout(() => {
    resendBtn.textContent = "Re-send OTP";
    resendBtn.style.pointerEvents = "auto";

    const popup = document.getElementById("popupSuccess");
    popup.textContent = "OTP re-sent successfully!";
    popup.style.display = "flex";
    setTimeout(() => {
      popup.style.display = "none";
    }, 3000);

    startOTPTimer();
    clearOTPInputs();
  }, 1500);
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

  setTimeout(() => {
    alert("OTP Verified Successfully!");
    submitBtn.textContent = "Submit";
    submitBtn.disabled = false;
    setTimeout(() => {
      window.location.href = "select.html"; // Replace with actual page
    }, 1000);
  }, 1500);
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

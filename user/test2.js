
let formCount = 1;

function addPrintRequestForm() {
  formCount++;

 


  // Collapse all existing forms
  document.querySelectorAll('.form-body').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.chevron-icon').forEach(i => i.classList.remove('rotate'));

  // Clone the first form-wrapper
  const baseWrapper = document.querySelector(".form-wrapper");
  const newWrapper = baseWrapper.cloneNode(true);

  // Update header title
  const header = newWrapper.querySelector(".form-header h3");
  header.textContent = `Print Request ${formCount}`;

  // Expand new form and reset chevron
  const icon = newWrapper.querySelector(".chevron-icon");
  icon.classList.remove("rotate");

  const body = newWrapper.querySelector(".form-body");
  body.classList.add("active");

  // Replace all IDs and name attributes with formCount
  newWrapper.innerHTML = newWrapper.innerHTML
    .replace(/fileUpload\d+/g, `fileUpload${formCount}`)
    .replace(/uploadContent\d+/g, `uploadContent${formCount}`)
    .replace(/filePreview\d+/g, `filePreview${formCount}`)
    .replace(/handleFileUpload\(event, \d+\)/g, `handleFileUpload(event, ${formCount})`)
    .replace(/removeUploadedFile\(\d+\)/g, `removeUploadedFile(${formCount})`)
    .replace(/pageCountHint\d+/g, `pageCountHint${formCount}`)
    .replace(/binding-extra-\d+/g, `binding-extra-${formCount}`)
    .replace(/name="(paperSize|colorMode|printSide|orientation|pageRange|binding|bindingType|coverColor)\d+"/g, (match, p1) => {
      return `name="${p1}${formCount}"`;
    });

  // Reset inputs and states
  const temp = document.createElement('div');
  temp.innerHTML = newWrapper.innerHTML;

  // Clear file input
  const fileInput = temp.querySelector(`#fileUpload${formCount}`);
  if (fileInput) fileInput.value = "";

  // Hide preview and clear content
  const previewBox = temp.querySelector(`#filePreview${formCount}`);
  if (previewBox) {
    previewBox.style.display = "none";
    previewBox.innerHTML = "";
  }

  // Show original upload box
  const uploadBox = temp.querySelector(`#uploadContent${formCount}`);
  if (uploadBox) uploadBox.style.display = "flex";

  // Reset page hint
  const pageHint = temp.querySelector(`#pageCountHint${formCount}`);
  if (pageHint) pageHint.innerText = "—";

  // Reset all radio inputs
  temp.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach(r => r.checked = false);

  // Hide binding section
  const bindingSection = temp.querySelector(`[class^="binding-extra-"]`);
  if (bindingSection) bindingSection.style.display = "none";

  // Add updated HTML to DOM
  const wrapper = document.createElement('div');
  wrapper.className = "form-wrapper";
  wrapper.innerHTML = temp.innerHTML;

  document.getElementById("formContainer").appendChild(wrapper);

  // Reattach event listener to new binding radio buttons
  const bindingRadios = wrapper.querySelectorAll(`input[name="binding${formCount}"]`);
  bindingRadios.forEach(radio => {
    radio.addEventListener("change", () => toggleBindingOptions(radio, formCount));
  });

  // ✅ MOVE THESE TO THE END AFTER wrapper is added to DOM
  attachSummaryListeners(wrapper);
  updateSummary(wrapper);

}


function toggleForm(header) {
  const wrapper = header.closest(".form-wrapper");
  const body = wrapper.querySelector(".form-body");
  const icon = header.querySelector(".chevron-icon");
  const billBox = wrapper.querySelector(".bill-summary-box");

  const isNowOpen = !body.classList.contains("active");

  body.classList.toggle("active", isNowOpen);
  icon.classList.toggle("rotate", isNowOpen);

  // collapse bill-summary box with the form
  if (billBox) {
    billBox.style.display = isNowOpen ? "block" : "none";
  }
}


function increase(btn) {
  const input = btn.parentElement.querySelector('.copyCount');
  input.value = parseInt(input.value) + 1;

  const wrapper = btn.closest('.form-wrapper');
  updateSummary(wrapper); // 👈 trigger update
}

function decrease(btn) {
  const input = btn.parentElement.querySelector('.copyCount');
  if (parseInt(input.value) > 1) {
    input.value = parseInt(input.value) - 1;
    const wrapper = btn.closest('.form-wrapper');
    updateSummary(wrapper); // 👈 trigger update
  }
}



function toggleBindingOptions(input, index) {
  const container = document.querySelector(`.binding-extra-${index}`);
  if (container) {
    container.style.display = input.value === "yes" ? "block" : "none";
  }
}

function handleFileUpload(event, index) {
  const file = event.target.files[0];
  if (!file) return;

  const fileInput = document.getElementById(`fileUpload${index}`);
  const uploadBox = document.getElementById(`uploadContent${index}`);
  const previewBox = document.getElementById(`filePreview${index}`);
  const pageHint = document.getElementById(`pageCountHint${index}`);

  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ];

  if (!allowedTypes.includes(file.type)) {
    alert("Only PDF, JPG, PNG, DOC files are allowed.");
    fileInput.value = "";
    return;
  }

  // Hide upload box
  uploadBox.style.display = "none";

  // Show preview
  previewBox.style.display = "flex";
  previewBox.style.alignItems = "center";
  previewBox.style.gap = "10px";

  let previewHTML = "";

  if (file.type === "application/pdf") {
    previewHTML = `
      <i class="fas fa-file-pdf" style="color: red; font-size: 22px;"></i>
      <span>${file.name}</span>
      <i class="fas fa-times" onclick="removeUploadedFile(${index})" style="cursor: pointer; color: #888;"></i>
    `;
    if (pageHint) pageHint.innerText = "Loading...";
    const reader = new FileReader();
    reader.onload = function () {
      const typedArray = new Uint8Array(this.result);
      pdfjsLib.getDocument(typedArray).promise.then(pdf => {
  if (pageHint) pageHint.innerText = `1-${pdf.numPages}`;
  updateSummary(document.querySelectorAll(".form-wrapper")[index - 1]); // ✅ Trigger after page count is set
});

    };
    reader.readAsArrayBuffer(file);
  } else if (file.type.startsWith("image/")) {
    const reader = new FileReader();
    reader.onload = function (e) {
      previewBox.innerHTML = `
        <img src="${e.target.result}" style="max-height: 60px; border-radius: 4px;" />
        <span>${file.name}</span>
        <i class="fas fa-times" onclick="removeUploadedFile(${index})" style="cursor: pointer; color: #888;"></i>
      `;
    };
    reader.readAsDataURL(file);
    if (pageHint) pageHint.innerText = "1 page (image)";
    return;
  } else {
    previewHTML = `
      <i class="fas fa-file-word" style="color: #1460BC; font-size: 22px;"></i>
      <span>${file.name}</span>
      <i class="fas fa-times" onclick="removeUploadedFile(${index})" style="cursor: pointer; color: #888;"></i>
    `;
    if (pageHint) pageHint.innerText = "1 page (doc)";
  }

  if (!file.type.startsWith("image/")) {
    previewBox.innerHTML = previewHTML;
  }
}


function removeUploadedFile(index) {
  const fileInput = document.getElementById(`fileUpload${index}`);
  const uploadBox = document.getElementById(`uploadContent${index}`);
  const previewBox = document.getElementById(`filePreview${index}`);
  const pageHint = document.getElementById(`pageCountHint${index}`);

  if (fileInput) fileInput.value = "";
  if (uploadBox) uploadBox.style.display = "flex";
  if (previewBox) {
    previewBox.innerHTML = "";
    previewBox.style.display = "none";
  }
  if (pageHint) pageHint.innerText = "—";
}

// ✅ PRICING CONFIGURATION
const priceConfig = {
  colorMode: { 'Black and White': 2, 'Color': 6 },
  bindingType: { 'Spiral': 30, 'Hard': 60 },
  coverColor: { 'Blue': 10, 'Gray': 15 }
};

// ✅ ATTACH LISTENERS TO EACH FORM
window.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".form-wrapper").forEach(wrapper => {
    attachSummaryListeners(wrapper);
    updateSummary(wrapper); // <- Must run on page load
  });
});


// ✅ WHEN ADDING NEW FORM, ATTACH LISTENERS AGAIN
function attachSummaryListeners(wrapper) {
  wrapper.querySelectorAll('input[type="radio"]').forEach(input => {
    input.addEventListener("change", () => updateSummary(wrapper));
  });

  wrapper.querySelectorAll('.copyCount').forEach(input => {
    input.addEventListener("input", () => updateSummary(wrapper));
  });

  // Trigger update when page count is updated
  const index = [...document.querySelectorAll(".form-wrapper")].indexOf(wrapper) + 1;
  const pageHint = wrapper.querySelector(`#pageCountHint${index}`);
  const observer = new MutationObserver(() => updateSummary(wrapper));
  if (pageHint) {
    observer.observe(pageHint, { childList: true, subtree: true });
  }
}


// ✅ GENERATE BILL SUMMARY ROWS
function row(label, desc, price) {
  return `<tr>
    <td>${label}</td>
    <td>${desc}</td>
    <td>${price !== '—' ? '₹' + price : price}</td>
  </tr>`;
}

// ✅ UPDATE SUMMARY FOR A GIVEN FORM
function updateSummary(wrapper) {
  const index = [...document.querySelectorAll(".form-wrapper")].indexOf(wrapper) + 1;

  const colorInput = wrapper.querySelector(`input[name="colorMode${index}"]:checked`);
  const bindingInput = wrapper.querySelector(`input[name="binding${index}"]:checked`);
  const bindingType = wrapper.querySelector(`input[name="bindingType${index}"]:checked`);
  const coverColor = wrapper.querySelector(`input[name="coverColor${index}"]:checked`);
  const copiesInput = wrapper.querySelector(".copyCount");
  const pageHint = wrapper.querySelector(`#pageCountHint${index}`);

  const pages = getPageCount(pageHint);
  const copies = parseInt(copiesInput?.value || 1);


  let total = 0;
  let summaryHTML = '';

  if (colorInput) {
    const label = colorInput.nextSibling.textContent.trim();
    const price = priceConfig.colorMode[label] || 0;
    const subtotal = price * pages * copies;
    total += subtotal;
    summaryHTML += row("Color Mode", `${label} × ${pages} pages × ${copies} copies`, subtotal);
  }

  summaryHTML += row("Paper Size", "A4/A3", '—');
  summaryHTML += row("Print Side", "Single/Double", '—');

  if (bindingInput && bindingInput.value === 'yes') {
    if (bindingType) {
      const label = bindingType.nextSibling.textContent.trim();
      const cost = priceConfig.bindingType[label] || 0;
      total += cost;
      summaryHTML += row("Binding Type", label, cost);
    }

    if (coverColor) {
      const label = coverColor.nextSibling.textContent.trim();
      const cost = priceConfig.coverColor[label] || 0;
      total += cost;
      summaryHTML += row("Cover Page Color", label, cost);
    }
  }

  summaryHTML += row("No. of Copies", copies, '—');

  wrapper.querySelector(".summary-details").innerHTML = summaryHTML;
  wrapper.querySelectorAll(".summary-total").forEach(el => el.innerText = `₹${total}`);

  updateGrandTotal();
}

// ✅ EXTRACT PAGE COUNT FROM HINT
function getPageCount(pageHint) {
  if (!pageHint || !pageHint.innerText) return 1;
  const text = pageHint.innerText;
  if (text.includes("-")) {
    const [start, end] = text.split("-").map(Number);
    return (end && start) ? end - start + 1 : 1;
  }
  const num = parseInt(text.match(/\d+/)?.[0]);
  return isNaN(num) ? 1 : num;
}

// ✅ CALCULATE GRAND TOTAL
function updateGrandTotal() {
  let grandTotal = 0;
  document.querySelectorAll(".summary-total").forEach((el, i) => {
    // skip header row summary-total
    if (i % 2 === 0) return;
    const amount = parseInt(el.innerText.replace(/\D/g, ""));
    grandTotal += amount || 0;
  });

  const grandDisplay = document.querySelector("#grandTotalDisplay");
  if (grandDisplay) {
    grandDisplay.innerText = `₹${grandTotal}`;
  }
}

// ✅ SHOW/HIDE BILL SUMMARY (optional)
function toggleSummary(toggleEl) {
  const chevron = toggleEl.querySelector('.chevron-icon');
  const billBox = toggleEl.nextElementSibling;
  chevron.classList.toggle("rotate");
  billBox.style.display = billBox.style.display === "none" ? "block" : "none";
}

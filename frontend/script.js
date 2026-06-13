// DOM Elements
const fileInput = document.getElementById('prescription-input');
const fileNameDisplay = document.getElementById('file-name');
const previewContainer = document.getElementById('preview-container');
const imagePreview = document.getElementById('image-preview');
const analyzeBtn = document.getElementById('analyze-btn');
const uploadForm = document.getElementById('upload-form');
const loadingIndicator = document.getElementById('loading');
const resultContainer = document.getElementById('result-container');

// Handle File Selection & Image Preview
fileInput.addEventListener('change', function() {
  const file = this.files[0];
  
  if (file) {
    fileNameDisplay.textContent = file.name;
    
    const reader = new FileReader();
    reader.onload = function(e) {
      imagePreview.src = e.target.result;
      previewContainer.classList.remove('hidden');
    }
    reader.readAsDataURL(file);
    
    analyzeBtn.disabled = false;
  } else {
    fileNameDisplay.textContent = "No file chosen";
    previewContainer.classList.add('hidden');
    analyzeBtn.disabled = true;
  }
});

// Handle Form Submission
uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!fileInput.files[0]) return;

  const formData = new FormData();
  formData.append('prescription', fileInput.files[0]);

  // UI Updates: Show loading, hide previous results
  loadingIndicator.classList.remove('hidden');
  resultContainer.classList.add('hidden');
  analyzeBtn.disabled = true;

  try {
    const response = await fetch('http://localhost:3000/analyze', {
      method: 'POST',
      body: formData
    });

    const data = await response.json();
    
    if (data.success) {
      renderBentoUI(data.result);
    } else {
      alert("Error: " + data.error);
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Failed to connect to the server. Make sure your backend is running!');
  } finally {
    loadingIndicator.classList.add('hidden');
    analyzeBtn.disabled = false;
  }
});

// Parse Markdown text into Modern UI Cards
function renderBentoUI(text) {
  const diseaseMatch = text.match(/\*\*Disease\/Condition:\*\*\s*(.*)/i);
  const disease = diseaseMatch ? diseaseMatch[1].trim() : "Condition identified";

  const tableRegex = /\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|/g;
  let matches;
  let cardsHtml = '';

  while ((matches = tableRegex.exec(text)) !== null) {
    const tabletName = matches[1].trim();
    const dosage = matches[2].trim();
    const timing = matches[3].trim();

    if (tabletName.includes('---') || tabletName.toLowerCase().includes('tablet name')) {
      continue;
    }

    cardsHtml += `
      <div class="med-card">
        <div class="med-header">
          <h3>💊 ${tabletName}</h3>
          <span class="badge">${dosage}</span>
        </div>
        <div class="med-schedule">
          <p>🕒 ${timing}</p>
        </div>
      </div>
    `;
  }

  resultContainer.innerHTML = `
    <div class="bento-box">
      <div class="condition-card">
        <p class="label">Primary Diagnosis</p>
        <h2>${disease.replace(/\*/g, '')}</h2>
      </div>
      <div class="medications-grid">
        ${cardsHtml || '<p>No specific medications found.</p>'}
      </div>
    </div>
  `;
  
  resultContainer.classList.remove('hidden');
}
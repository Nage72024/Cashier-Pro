// Simple License Generator - No complexity

// Wait for DOM to load
function init() {
  const machineIdInput = document.getElementById('machineId') as HTMLInputElement;
  const planTypeSelect = document.getElementById('planType') as HTMLSelectElement;
  const notesTextarea = document.getElementById('notes') as HTMLTextAreaElement;
  const generateBtn = document.getElementById('generateBtn') as HTMLButtonElement;
  const resultDiv = document.getElementById('result') as HTMLDivElement;
  const activationKeyInput = document.getElementById('activationKey') as HTMLInputElement;
  const copyBtn = document.getElementById('copyBtn') as HTMLButtonElement;
  const errorDiv = document.getElementById('error') as HTMLDivElement;

  // Check which elements are missing
  const missingElements: string[] = [];
  if (!machineIdInput) missingElements.push('machineId');
  if (!planTypeSelect) missingElements.push('planType');
  if (!notesTextarea) missingElements.push('notes');
  if (!generateBtn) missingElements.push('generateBtn');
  if (!resultDiv) missingElements.push('result');
  if (!activationKeyInput) missingElements.push('activationKey');
  if (!copyBtn) missingElements.push('copyBtn');
  if (!errorDiv) missingElements.push('error');
  
  if (missingElements.length > 0) {
    console.error('Missing elements:', missingElements.join(', '));
    console.error('Make sure the HTML file contains all required elements with correct IDs');
    // Try to show error in body if error div is missing
    if (document.body) {
      document.body.innerHTML = '<div style="padding: 20px; color: red;">خطأ: بعض العناصر مفقودة في HTML: ' + missingElements.join(', ') + '</div>';
    }
    return;
  }

  // Check if electronAPI is available
  if (!window.electronAPI) {
    errorDiv.style.display = 'block';
    errorDiv.textContent = 'خطأ: electronAPI غير متاح. تأكد من تشغيل البرنامج في Electron.';
    generateBtn.disabled = true;
  }

  // Generate button click
  generateBtn.addEventListener('click', async () => {
  const machineId = machineIdInput.value.trim();
  
  if (!machineId) {
    showError('يرجى إدخال Machine ID');
    return;
  }
  
  if (!window.electronAPI) {
    showError('electronAPI غير متاح');
    return;
  }
  
  // Disable button
  generateBtn.disabled = true;
  generateBtn.textContent = 'جاري الإنشاء...';
  hideError();
  resultDiv.style.display = 'none';
  
  try {
    const result = await window.electronAPI.generateKey({
      machineId: machineId,
      planType: planTypeSelect.value,
      notes: notesTextarea.value.trim() || undefined,
    });
    
    // Show result
    activationKeyInput.value = result.activationKey;
    resultDiv.style.display = 'block';
    
    // Scroll to result
    resultDiv.scrollIntoView({ behavior: 'smooth' });
    
  } catch (error: any) {
    showError('خطأ: ' + (error.message || 'فشل إنشاء كود التفعيل'));
    } finally {
      generateBtn.disabled = false;
      generateBtn.textContent = 'إنشاء كود التفعيل';
    }
  });

  // Copy button click
  copyBtn.addEventListener('click', async () => {
    const key = activationKeyInput.value;
    if (key) {
      try {
        await navigator.clipboard.writeText(key);
        copyBtn.textContent = 'تم النسخ!';
        setTimeout(() => {
          copyBtn.textContent = 'نسخ';
        }, 2000);
      } catch (error) {
        showError('فشل نسخ الكود');
      }
    }
  });

  function showError(message: string) {
    errorDiv.style.display = 'block';
    errorDiv.textContent = message;
  }

  function hideError() {
    errorDiv.style.display = 'none';
  }
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Type definitions
interface Window {
  electronAPI: {
    generateKey: (payload: any) => Promise<{ activationKey: string; record: any }>;
    getAllKeys: () => Promise<any[]>;
    searchKeys: (query: string) => Promise<any[]>;
  };
}

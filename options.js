const $ = (id) => document.getElementById(id);

chrome.storage.sync.get(
  { apiKey: '', model: 'claude-sonnet-4-6', maxSteps: 12 },
  (v) => {
    $('apiKey').value = v.apiKey;
    $('model').value = v.model;
    $('maxSteps').value = v.maxSteps;
  }
);

$('save').addEventListener('click', () => {
  const maxSteps = Math.min(30, Math.max(3, Number($('maxSteps').value) || 12));
  chrome.storage.sync.set(
    { apiKey: $('apiKey').value.trim(), model: $('model').value, maxSteps },
    () => {
      $('status').textContent = 'Saved ✓';
      setTimeout(() => { $('status').textContent = ''; }, 2200);
    }
  );
});

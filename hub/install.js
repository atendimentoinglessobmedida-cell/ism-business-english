(() => {
  const button = document.getElementById('install-hub');
  let installPrompt;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    button.hidden = false;
  });

  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = undefined;
    button.hidden = true;
    try {
      await prompt.prompt();
    } catch {
      document.getElementById('install-help').open = true;
    }
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = undefined;
    button.hidden = true;
  });
})();

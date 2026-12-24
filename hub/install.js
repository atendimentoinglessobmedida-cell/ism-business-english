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

(() => {
  const resume = document.getElementById('resume-course');
  const courses = [...document.querySelectorAll('.student-courses a')];
  const key = 'ism-hub:last-course';
  function refreshResume() {
    let last;
    try { last = localStorage.getItem(key); } catch { return; }
    const course = courses.find(link => link.href === last);
    resume.hidden = !course;
    if (!course) return;
    resume.href = course.href;
    resume.textContent = 'Voltar a ' + course.textContent.trim().replace(/^Abrir /, '');
  }
  for (const course of courses) {
    course.addEventListener('click', () => {
      try { localStorage.setItem(key, course.href); } catch { return; }
      refreshResume();
    });
  }
  window.addEventListener('pageshow', refreshResume);
  refreshResume();
})();

(() => {
  const cards = [...document.querySelectorAll('#cursos .course')];
  const links = cards.map(card => card.querySelector('a'));
  const query = document.getElementById('portal-course-query');
  const resume = document.getElementById('portal-resume');
  const lastCourseLabel = document.getElementById('portal-resume-course');
  const status = document.getElementById('portal-search-status');
  const key = 'ism-portal:last-course:v1';
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const showResume = link => {
    resume.href = link.href;
    resume.hidden = false;
    lastCourseLabel.textContent = 'Último curso aberto neste navegador: ' + link.closest('article').querySelector('h3').textContent;
  };
  try {
    const lastCourse = links.find(link => link.href === localStorage.getItem(key));
    if (lastCourse) showResume(lastCourse);
  } catch { /* A abertura dos cursos não depende do armazenamento. */ }
  for (const link of links) {
    link.addEventListener('click', () => {
      try { localStorage.setItem(key, link.href); } catch { /* O link permanece disponível. */ }
      showResume(link);
    });
  }
  query.addEventListener('input', () => {
    const words = normalize(query.value).split(/\s+/);
    for (const card of cards) {
      const text = normalize(card.textContent);
      card.hidden = !words.every(word => text.includes(word));
    }
    const count = cards.filter(card => !card.hidden).length;
    status.textContent = !query.value.trim() ? '' : count ? count + ' de ' + cards.length + ' cursos' : 'Nenhum curso encontrado.';
  });
})();

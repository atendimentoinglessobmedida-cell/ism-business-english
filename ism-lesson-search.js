window.ISMLessonSearch.mount(document.querySelector('[data-ism-navigation-root] > header'), async () => {
  const modules = await Promise.allSettled(Object.keys(COUNTS).map(id => getModule(Number(id))));
  return {
    incomplete: modules.some(module => module.status === 'rejected'),
    entries: modules.flatMap(module => {
      if (module.status !== 'fulfilled') return [];
      const data = module.value;
      return data.lessons.map(lesson => ({
        accessible: true,
        title: lesson.title,
        alternateTitle: lesson.pt,
        context: data.pt || data.title,
        keywords: [lesson.objective, lesson.context, ...(lesson.learn ?? []).flat()].join(' '),
        href: './index.html#lesson/' + lesson.id + '/context'
      }));
    })
  };
});

const themeStorageKey = 'bjjKidsTheme';
const themeToggle = document.getElementById('btn-theme');
const themeIcon = document.getElementById('theme-icon');

function applyTheme(theme) {
    const activeTheme = theme === 'light' ? 'light' : 'dark';
    document.body.dataset.theme = activeTheme;
    const nextTheme = activeTheme === 'dark' ? 'claro' : 'oscuro';
    themeToggle.setAttribute('aria-label', `Cambiar a tema ${nextTheme}`);
    themeToggle.title = `Cambiar a tema ${nextTheme}`;
    themeIcon.textContent = activeTheme === 'dark' ? '☀' : '☾';
}

try {
    const savedTheme = localStorage.getItem(themeStorageKey);
    if (savedTheme === 'light' || savedTheme === 'dark') {
        applyTheme(savedTheme);
    }
} catch (error) {
    console.error('No se pudo cargar el tema guardado.', error);
}

themeToggle.addEventListener('click', () => {
    const nextTheme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    try {
        localStorage.setItem(themeStorageKey, nextTheme);
    } catch (error) {
        console.error('No se pudo guardar el tema seleccionado.', error);
    }
});

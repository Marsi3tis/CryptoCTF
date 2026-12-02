// Svetaines temu valdymas

const supportedThemes = ['green', 'blue', 'purple', 'red'];
const themeCookieName = 'cryptoctf_theme';

// Slapuko nuskaitymas
function getSavedTheme() {
    const cookies = document.cookie.split(';');

    for (const cookie of cookies) {
        const [name, value] = cookie.trim().split('=');

        if (name === themeCookieName &&
            supportedThemes.includes(value)) {
            return value;
        }
    }

    return 'green';
}

// Temos pritaikymas
function applyTheme(theme) {
    if (!supportedThemes.includes(theme)) {
        theme = 'green';
    }

    document.documentElement.dataset.theme = theme;
}

// Temos issaugojimas slapuke
function saveTheme(theme) {
    if (!supportedThemes.includes(theme)) {
        return;
    }

    const maxAge = 30 * 24 * 60 * 60;

    const secure = window.location.protocol === 'https:'
        ? '; Secure'
        : '';

    document.cookie =
        `${themeCookieName}=${theme}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
}

// Issaugotos temos pritaikymas
applyTheme(getSavedTheme());

// Temos pasirinkimo valdymas
document.addEventListener('DOMContentLoaded', () => {

    const themeSelect = document.getElementById('siteTheme');

    if (!themeSelect) {
        return;
    }

    themeSelect.value = getSavedTheme();

    themeSelect.addEventListener('change', () => {

        const theme = themeSelect.value;

        applyTheme(theme);
        saveTheme(theme);

    });
});

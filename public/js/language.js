const languageSelect = document.getElementById('siteLanguage');
const languageKey = 'cryptoctf-language';
const supportedLanguages = ['lt', 'en', 'base64'];
const encoder = new TextEncoder();

const navTranslations = Array.from(
    document.querySelectorAll('[data-en]'),
    link => ({
        link,
        lt: link.textContent.trim(),
        en: link.dataset.en
    })
);

function encodeBase64(text) {
    const bytes = encoder.encode(text);
    return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
}

function applyLanguage(language) {
    document.documentElement.lang = language === 'en' ? 'en' : 'lt';
    for (const { link, lt, en } of navTranslations) {
        if (language === 'base64') {
            link.textContent = encodeBase64(lt);
        } else {
            link.textContent = language === 'en' ? en : lt;
        }
    }
}

const savedLanguage = localStorage.getItem(languageKey);
languageSelect.value = supportedLanguages.includes(savedLanguage)
    ? savedLanguage
    : 'lt';
function translateText(lt, en) {
    const language = languageSelect.value;

    if (language === 'base64') {
        return encodeBase64(lt);
    }

    return language === 'en' ? en : lt;
}
applyLanguage(languageSelect.value);
window.dispatchEvent(new Event('site-language-changed'));

languageSelect.addEventListener('change', () => {
    const language = languageSelect.value;
    localStorage.setItem(languageKey, language);
    applyLanguage(language);

    window.dispatchEvent(new Event('site-language-changed'));
});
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
// Placeholder vertimai
const placeholderTranslations = Array.from(
    document.querySelectorAll('[data-placeholder-en]'),
    input => ({
        input,
        lt: input.placeholder,
        en: input.dataset.placeholderEn
    })
);
function encodeBase64(text) {
    const bytes = encoder.encode(text);
    return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
}

function applyLanguage(language) {
    document.documentElement.lang = language === 'en' ? 'en' : 'lt';

    // Teksto vertimai
    for (const { link, lt, en } of navTranslations) {
        if (language === 'base64') {
            link.textContent = encodeBase64(lt);
        } else {
            link.textContent = language === 'en' ? en : lt;
        }
    }

    // Placeholder vertimai
    for (const { input, lt, en } of placeholderTranslations) {
        if (language === 'base64') {
            input.placeholder = encodeBase64(lt);
        } else {
            input.placeholder = language === 'en' ? en : lt;
        }
    }
}

const savedLanguage = localStorage.getItem(languageKey);

let currentLanguage = supportedLanguages.includes(savedLanguage)
    ? savedLanguage
    : 'lt';

function translateText(lt, en) {
    if (currentLanguage === 'base64') {
        return encodeBase64(lt);
    }

    return currentLanguage === 'en' ? en : lt;
}

applyLanguage(currentLanguage);
window.dispatchEvent(new Event('site-language-changed'));

if (languageSelect) {
    languageSelect.value = currentLanguage;

    languageSelect.addEventListener('change', () => {
        currentLanguage = languageSelect.value;

        localStorage.setItem(languageKey, currentLanguage);
        applyLanguage(currentLanguage);

        window.dispatchEvent(new Event('site-language-changed'));
    });
}
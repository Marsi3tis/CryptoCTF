// Uzuominu atskleidimas ir paslepimas

document.querySelectorAll('.hint-toggle').forEach(button => {

    button.addEventListener('click', () => {

        const hintId = button.getAttribute('aria-controls');
        const hintContent = document.getElementById(hintId);

        if (!hintContent) {
            return;
        }

        const isExpanded =
            button.getAttribute('aria-expanded') === 'true';

        button.setAttribute('aria-expanded', String(!isExpanded));

        hintContent.hidden = isExpanded;

    });

});
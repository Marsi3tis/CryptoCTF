// Uzdavinio salinimo patvirtinimas
const deleteForms = document.querySelectorAll(
    '.delete-challenge-form'
);

deleteForms.forEach(form => {
    form.addEventListener('submit', event => {

        const message = translateText(
            'Ar tikrai norite pašalinti šį uždavinį?',
            'Are you sure you want to delete this challenge?'
        );

        if (!confirm(message)) {
            event.preventDefault();
        }
    });
});
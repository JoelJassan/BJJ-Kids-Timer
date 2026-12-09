function toggleExerciseMediaMenu(subIdx, exerciseIdx) {
    const menu = document.querySelector(`[data-exercise-media="${subIdx}-${exerciseIdx}"]`);
    if (!menu) return;

    document.querySelectorAll('[data-exercise-media]').forEach(otherMenu => {
        if (otherMenu !== menu) otherMenu.hidden = true;
    });
    menu.hidden = !menu.hidden;
}

function loadExerciseMedia(subIdx, exerciseIdx, input) {
    const file = input.files && input.files[0];
    if (!file || (!file.type.startsWith('image/') && !file.type.startsWith('video/'))) return;

    const reader = new FileReader();
    reader.onload = () => {
        const subphase = routine[currentPhaseIndex].subphases[subIdx];
        subphase.exercises[exerciseIdx].media = {
            type: file.type,
            name: file.name,
            dataUrl: reader.result
        };
        saveToLocalStorage();
        renderBlocks();
    };
    reader.readAsDataURL(file);
}

function clearExerciseMedia(subIdx, exerciseIdx) {
    const subphase = routine[currentPhaseIndex].subphases[subIdx];
    delete subphase.exercises[exerciseIdx].media;
    saveToLocalStorage();
    renderBlocks();
}

document.addEventListener('click', event => {
    if (event.target.closest('.exercise-media')) return;
    document.querySelectorAll('[data-exercise-media]').forEach(menu => {
        menu.hidden = true;
    });
});

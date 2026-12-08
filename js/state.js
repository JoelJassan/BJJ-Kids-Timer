let currentPhaseIndex = 0;
let currentSubphaseIndex = 0;
let timeRemainingSubphase = 0;
let timeRemainingTotalPhase = 0;
let timerInterval = null;
let isRunning = false;

// Doble verificación para Reiniciar
let isResetPending = false;
let resetTimeout = null;

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// Recalcula la duración del subbloque según los ejercicios contenidos
function updateSubphaseDuration(subphase) {
    if (subphase.exercises && subphase.exercises.length > 0) {
        subphase.duration = subphase.exercises.reduce((total, ex) => total + (parseInt(ex.duration) || 0), 0);
    }
}

function calculateRemainingPhaseTime() {
    const currentPhase = routine[currentPhaseIndex];
    let remaining = timeRemainingSubphase;
    for (let i = currentSubphaseIndex + 1; i < currentPhase.subphases.length; i++) {
        remaining += currentPhase.subphases[i].duration;
    }
    return remaining;
}

function loadCurrentState() {
    if (currentPhaseIndex >= routine.length) {
        document.getElementById('section-badge').innerText = "Fin";
        document.getElementById('main-activity').innerText = "¡Clase Finalizada!";
        document.getElementById('total-timer').innerText = "00:00";
        document.getElementById('sub-timer').innerText = "";
        document.getElementById('phase-title').innerText = "Buen trabajo";
        document.getElementById('blocks-container').innerHTML = "<p>Sesión completada con éxito.</p>";
        clearInterval(timerInterval);
        isRunning = false;
        updateButtons();
        return;
    }

    const phase = routine[currentPhaseIndex];
    const subphase = phase.subphases[currentSubphaseIndex];

    updateSubphaseDuration(subphase);

    document.getElementById('section-badge').innerText = phase.section;
    document.getElementById('main-activity').innerText = subphase.name;
    document.getElementById('phase-title').innerText = phase.title;

    timeRemainingSubphase = subphase.duration;
    timeRemainingTotalPhase = calculateRemainingPhaseTime();

    document.getElementById('btn-start').innerText = "INICIO";

    renderBlocks();
    updateDisplays();
}

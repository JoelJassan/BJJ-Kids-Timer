let currentPhaseIndex = 0;
let currentSubphaseIndex = 0;
let timeRemainingSubphase = 0;
let timeRemainingTotalPhase = 0;
let timeRemainingClass = 0;
let timerInterval = null;
let isRunning = false;

let isResetPending = false;
let resetTimeout = null;

const routineStorageKey = 'bjjKidsRoutineV2';
const previousRoutineStorageKey = 'bjjKidsRoutine';

function hasValidExerciseMedia(media) {
    return media === undefined || media === null ||
        (media && typeof media.type === 'string' &&
            typeof media.name === 'string' &&
            typeof media.dataUrl === 'string');
}

try {
    const previousRoutine = localStorage.getItem(previousRoutineStorageKey);
    if (previousRoutine && !localStorage.getItem(routineStorageKey)) {
        const parsedPreviousRoutine = JSON.parse(previousRoutine);
        const hasValidBlocks = Array.isArray(parsedPreviousRoutine) && parsedPreviousRoutine.length > 0 &&
            parsedPreviousRoutine.every(phase => phase && typeof phase.title === 'string' &&
                typeof phase.section === 'string');
        if (hasValidBlocks) {
            routine.splice(0, routine.length, ...parsedPreviousRoutine.map(phase => ({
                section: phase.section,
                title: phase.title,
                subphases: []
            })));
            saveToLocalStorage();
            localStorage.removeItem(previousRoutineStorageKey);
        } else {
            console.error('La rutina anterior no tiene un formato válido; se usarán los bloques iniciales vacíos.');
        }
    }

    const savedRoutine = localStorage.getItem(routineStorageKey);
    if (savedRoutine) {
        const parsedRoutine = JSON.parse(savedRoutine);
        const isValid = Array.isArray(parsedRoutine) && parsedRoutine.length > 0 &&
            parsedRoutine.every(phase => phase && typeof phase.title === 'string' &&
                typeof phase.section === 'string' && Array.isArray(phase.subphases) &&
                phase.subphases.every(subphase =>
                    subphase && typeof subphase.name === 'string' &&
                    typeof subphase.desc === 'string' && Number.isFinite(subphase.duration) &&
                    (subphase.forcedDuration === undefined || subphase.forcedDuration === null ||
                        (Number.isFinite(subphase.forcedDuration) && subphase.forcedDuration >= 0)) &&
                    (subphase.forcedDurationUnit === undefined ||
                        ['sec', 'min'].includes(subphase.forcedDurationUnit)) &&
                    Array.isArray(subphase.exercises) && subphase.exercises.every(exercise =>
                        exercise && typeof exercise.name === 'string' &&
                        Number.isFinite(exercise.duration) &&
                        (exercise.unit === undefined || ['sec', 'min'].includes(exercise.unit)) &&
                        (exercise.included === undefined || typeof exercise.included === 'boolean') &&
                        hasValidExerciseMedia(exercise.media))));
        if (isValid) {
            routine.splice(0, routine.length, ...parsedRoutine);
        } else {
            console.error('La rutina guardada no tiene un formato válido; se usará la rutina inicial.');
        }
    }
} catch (error) {
    console.error('No se pudo cargar la rutina guardada.', error);
}

function saveToLocalStorage() {
    localStorage.setItem(routineStorageKey, JSON.stringify(routine));
}

function formatTime(seconds) {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const m = Math.floor(safeSeconds / 60);
    const s = safeSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function updateSubphaseDuration(subphase) {
    const exercisesDuration = subphase.exercises.reduce((total, exercise) => {
        if (typeof exercise.included !== 'boolean') {
            exercise.included = exercise.completed === true;
        }
        delete exercise.completed;
        return total + (exercise.included ? Number.parseInt(exercise.duration, 10) || 0 : 0);
    }, 0);
    subphase.duration = Number.isFinite(subphase.forcedDuration) ?
        Math.round(subphase.forcedDuration) : exercisesDuration;
}

function getDurationValue(duration, unit) {
    const value = (Number(duration) || 0) / (unit === 'min' ? 60 : 1);
    return unit === 'min' ? Number(value.toFixed(2)) : value;
}

function getDurationInSeconds(value, unit) {
    const numericValue = Number.parseFloat(value);
    if (!Number.isFinite(numericValue) || numericValue < 0) return 0;
    return Math.round(numericValue * (unit === 'min' ? 60 : 1));
}

function getCurrentExerciseName(subphase, elapsedSeconds) {
    const timedExercises = subphase.exercises.filter(exercise => exercise.included);
    if (timedExercises.length === 0) {
        return subphase.exercises.length > 0 ? subphase.exercises[0].name : 'Sin ejercicios';
    }

    let elapsed = Math.max(0, Number(elapsedSeconds) || 0);
    for (const exercise of timedExercises) {
        const duration = Math.max(0, Number.parseInt(exercise.duration, 10) || 0);
        if (duration > 0 && elapsed < duration) return exercise.name;
        elapsed -= duration;
    }
    return timedExercises[timedExercises.length - 1].name;
}

function hasExerciseEndedAt(subphase, elapsedSeconds) {
    if (Number.isFinite(subphase.forcedDuration)) return false;

    let elapsed = 0;
    for (const exercise of subphase.exercises) {
        if (!exercise.included) continue;
        const duration = Math.max(0, Number.parseInt(exercise.duration, 10) || 0);
        if (duration === 0) continue;
        elapsed += duration;
        if (elapsed === elapsedSeconds) return true;
        if (elapsed > elapsedSeconds) return false;
    }
    return false;
}

function subphaseHasTimedExercises(subphase) {
    return !Number.isFinite(subphase.forcedDuration) &&
        subphase.exercises.some(exercise =>
            exercise.included && (Number.parseInt(exercise.duration, 10) || 0) > 0);
}

function calculateRemainingPhaseTime() {
    const currentPhase = routine[currentPhaseIndex];
    if (!currentPhase || currentPhase.subphases.length === 0) return 0;
    let remaining = timeRemainingSubphase;
    for (let i = currentSubphaseIndex + 1; i < currentPhase.subphases.length; i++) {
        updateSubphaseDuration(currentPhase.subphases[i]);
        remaining += currentPhase.subphases[i].duration;
    }
    return remaining;
}

function calculateRemainingClassTime() {
    let remaining = 0;
    for (let phaseIndex = currentPhaseIndex; phaseIndex < routine.length; phaseIndex++) {
        const phase = routine[phaseIndex];
        const firstSubphaseIndex = phaseIndex === currentPhaseIndex ? currentSubphaseIndex : 0;
        if (phaseIndex === currentPhaseIndex && phase.subphases.length > 0) {
            remaining += timeRemainingSubphase;
        }
        for (let subphaseIndex = phaseIndex === currentPhaseIndex ? firstSubphaseIndex + 1 : 0;
            subphaseIndex < phase.subphases.length; subphaseIndex++) {
            updateSubphaseDuration(phase.subphases[subphaseIndex]);
            remaining += phase.subphases[subphaseIndex].duration;
        }
    }
    return remaining;
}

function loadCurrentState() {
    if (currentPhaseIndex >= routine.length) {
        document.getElementById('section-badge').innerText = "Fin";
        document.getElementById('main-activity').innerText = "¡Clase Finalizada!";
        document.getElementById('main-activity').classList.remove('description-activity');
        document.getElementById('total-timer').innerText = "00:00";
        document.getElementById('class-timer').innerText = "00:00";
        document.getElementById('sub-timer').innerText = "";
        document.getElementById('phase-title').value = "Buen trabajo";
        document.getElementById('blocks-container').innerHTML = "<p>Sesión completada con éxito.</p>";
        clearInterval(timerInterval);
        isRunning = false;
        updateButtons();
        return;
    }

    const phase = routine[currentPhaseIndex];
    phase.subphases.forEach(updateSubphaseDuration);

    document.getElementById('section-badge').innerText = phase.title;
    document.getElementById('phase-title').value = phase.title;

    if (phase.subphases.length === 0) {
        document.getElementById('main-activity').innerText = "Sin subbloques";
        timeRemainingSubphase = 0;
        timeRemainingTotalPhase = 0;
        timeRemainingClass = calculateRemainingClassTime();
        document.getElementById('btn-start').innerText = "INICIO";
        renderBlocks();
        updateDisplays();
        document.getElementById('sub-timer').innerText = "Sin subbloques";
        updateButtons();
        return;
    }

    const subphase = phase.subphases[currentSubphaseIndex];
    updateSubphaseDuration(subphase);
    timeRemainingSubphase = subphase.duration;
    timeRemainingTotalPhase = calculateRemainingPhaseTime();
    timeRemainingClass = calculateRemainingClassTime();

    document.getElementById('btn-start').innerText = "INICIO";

    renderBlocks();
    updateDisplays();
    updateButtons();
}

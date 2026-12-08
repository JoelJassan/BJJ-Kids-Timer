function startTimer() {
    if (isRunning) return;

    if (currentSubphaseIndex >= routine[currentPhaseIndex].subphases.length) {
        if (currentPhaseIndex + 1 < routine.length) {
            currentPhaseIndex++;
            currentSubphaseIndex = 0;
            loadCurrentState();
        } else {
            return;
        }
    } else if (timeRemainingSubphase === 0 && currentSubphaseIndex + 1 < routine[currentPhaseIndex].subphases.length) {
        currentSubphaseIndex++;
        loadCurrentState();
    }

    isRunning = true;
    updateButtons();

    timerInterval = setInterval(() => {
        if (timeRemainingSubphase > 0) {
            timeRemainingSubphase--;
            timeRemainingTotalPhase--;
            updateDisplays();
        } else {
            const phase = routine[currentPhaseIndex];
            const autoSubphase = document.getElementById('chk-auto-subphase').checked;
            const autoPhase = document.getElementById('chk-auto-phase').checked;

            if (currentSubphaseIndex + 1 < phase.subphases.length) {
                soundSubphaseEnd();
                if (autoSubphase) {
                    currentSubphaseIndex++;
                    loadCurrentState();
                } else {
                    clearInterval(timerInterval);
                    isRunning = false;
                    document.getElementById('main-activity').innerText = "Subbloque completado. Pulsa 'INICIO'";
                    updateButtons();
                }
            } else {
                clearInterval(timerInterval);
                isRunning = false;
                soundPhaseEnd();
                currentSubphaseIndex++;
                renderBlocks();

                if (autoPhase && currentPhaseIndex + 1 < routine.length) {
                    currentPhaseIndex++;
                    currentSubphaseIndex = 0;
                    loadCurrentState();
                    startTimer();
                } else {
                    document.getElementById('main-activity').innerText = "Bloque completado. Pulsa 'INICIO' o 'BLOQUE SIGUIENTE'";
                    updateButtons();
                }
            }
        }
    }, 1000);
}

function pauseTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    document.getElementById('btn-start').innerText = "CONTINUAR";
    updateButtons();
}

function manualPrevSubphase() {
    resetConfirmState();
    clearInterval(timerInterval);
    isRunning = false;
    if (currentSubphaseIndex > 0) {
        currentSubphaseIndex--;
        loadCurrentState();
    } else if (currentPhaseIndex > 0) {
        currentPhaseIndex--;
        currentSubphaseIndex = routine[currentPhaseIndex].subphases.length - 1;
        loadCurrentState();
    }
    updateButtons();
}

function manualNextSubphase() {
    resetConfirmState();
    clearInterval(timerInterval);
    isRunning = false;
    const phase = routine[currentPhaseIndex];
    if (currentSubphaseIndex + 1 < phase.subphases.length) {
        currentSubphaseIndex++;
        loadCurrentState();
    } else if (currentPhaseIndex + 1 < routine.length) {
        currentPhaseIndex++;
        currentSubphaseIndex = 0;
        loadCurrentState();
    }
    updateButtons();
}

function manualPrevPhase() {
    resetConfirmState();
    clearInterval(timerInterval);
    isRunning = false;
    if (currentPhaseIndex > 0) {
        currentPhaseIndex--;
        currentSubphaseIndex = 0;
        loadCurrentState();
        updateButtons();
    }
}

function manualNextPhase() {
    resetConfirmState();
    clearInterval(timerInterval);
    isRunning = false;
    if (currentPhaseIndex + 1 < routine.length) {
        currentPhaseIndex++;
        currentSubphaseIndex = 0;
        loadCurrentState();
        updateButtons();
    }
}

// Función con doble verificación para el botón Reiniciar
function handleResetClick() {
    const btnReset = document.getElementById('btn-reset');

    if (!isResetPending) {
        isResetPending = true;
        btnReset.innerText = "¿CONFIRMAR REINICIO?";
        btnReset.className = "btn-reset-confirm";

        resetTimeout = setTimeout(() => {
            resetConfirmState();
        }, 3000);
    } else {
        resetConfirmState();
        resetRoutine();
    }
}

function resetConfirmState() {
    isResetPending = false;
    if (resetTimeout) clearTimeout(resetTimeout);
    const btnReset = document.getElementById('btn-reset');
    if (btnReset) {
        btnReset.innerText = "REINICIAR";
        btnReset.className = "btn-reset-style";
    }
}

function resetRoutine() {
    clearInterval(timerInterval);
    isRunning = false;
    currentPhaseIndex = 0;
    currentSubphaseIndex = 0;
    document.getElementById('btn-start').innerText = "INICIO";
    loadCurrentState();
    updateButtons();
}

function updateButtons() {
    const isAtEnd = currentPhaseIndex >= routine.length;
    document.getElementById('btn-start').disabled = isRunning || isAtEnd;
    document.getElementById('btn-pause').disabled = !isRunning;

    // 1. Estado y color del botón Bloque Anterior
    const hasPrevPhase = currentPhaseIndex > 0;
    const btnPrevPhase = document.getElementById('btn-prev-phase');
    btnPrevPhase.disabled = !hasPrevPhase;
    btnPrevPhase.className = hasPrevPhase ? 'btn-prev-active' : 'btn-disabled';

    // 2. Estado y color del botón Bloque Siguiente
    const hasNextPhase = currentPhaseIndex < routine.length - 1;
    const btnNextPhase = document.getElementById('btn-next-phase');
    btnNextPhase.disabled = !hasNextPhase;
    btnNextPhase.className = hasNextPhase ? 'btn-next-active' : 'btn-disabled';

    // 3. Estado y color del botón Subbloque Anterior
    const hasPrevSubphase = !(currentPhaseIndex === 0 && currentSubphaseIndex === 0);
    const btnPrevSub = document.getElementById('btn-prev-subphase');
    btnPrevSub.disabled = !hasPrevSubphase;
    btnPrevSub.className = hasPrevSubphase ? 'btn-prev-active' : 'btn-disabled';

    // 4. Estado y color del botón Subbloque Siguiente
    const lastPhaseIndex = routine.length - 1;
    const lastSubphaseIndex = routine[lastPhaseIndex].subphases.length - 1;
    const hasNextSubphase = !(currentPhaseIndex === lastPhaseIndex && currentSubphaseIndex === lastSubphaseIndex);
    const btnNextSub = document.getElementById('btn-next-subphase');
    btnNextSub.disabled = !hasNextSubphase;
    btnNextSub.className = hasNextSubphase ? 'btn-next-active' : 'btn-disabled';
}

// Inicialización
loadCurrentState();

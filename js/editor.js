function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function renderBlocks() {
    const phase = routine[currentPhaseIndex];
    const container = document.getElementById('blocks-container');
    const titleInput = document.getElementById('phase-title');
    container.innerHTML = '';

    if (!phase) {
        titleInput.value = '';
        container.innerHTML = '<p>No hay bloques disponibles.</p>';
        return;
    }

    titleInput.value = phase.title;
    if (phase.subphases.length === 0) {
        container.innerHTML = '<p class="empty-exercises">Este bloque todavía no tiene subbloques.</p>';
    }

    phase.subphases.forEach((sub, idx) => {
        updateSubphaseDuration(sub);

        const block = document.createElement('section');
        block.className = 'subphase-block';
        if (idx === currentSubphaseIndex) block.classList.add('active');
        if (idx < currentSubphaseIndex) block.classList.add('completed');

        const isForcedDuration = Number.isFinite(sub.forcedDuration);
        const forcedDurationUnit = sub.forcedDurationUnit === 'min' ? 'min' : 'sec';
        const exercisesHTML = isForcedDuration ? '' : sub.exercises.map((exercise, exerciseIdx) => `
            <div class="exercise-item ${exercise.included ? 'included-item' : ''}">
                <label class="exercise-label">
                    <input type="checkbox" ${exercise.included ? 'checked' : ''}
                           aria-label="Incluir ${escapeHtml(exercise.name)} en el tiempo del subbloque"
                           title="Incluir el tiempo de este ejercicio en el total"
                           onchange="toggleExercise(${currentPhaseIndex}, ${idx}, ${exerciseIdx}, this.checked)">
                </label>
                <input type="text" class="exercise-name-input" value="${escapeHtml(exercise.name)}"
                       aria-label="Nombre del ejercicio"
                       onchange="updateExerciseName(${idx}, ${exerciseIdx}, this.value)">
                <div class="exercise-timer-input-wrapper">
                    <input type="number" class="exercise-input-sec"
                           value="${getDurationValue(exercise.duration, exercise.unit)}"
                           min="0" step="any" inputmode="decimal" aria-label="Duración del ejercicio"
                           onchange="updateExerciseDuration(${idx}, ${exerciseIdx}, this.value)">
                    <select class="duration-unit-input" aria-label="Unidad del ejercicio"
                            onchange="updateExerciseUnit(${idx}, ${exerciseIdx}, this.value)">
                        <option value="sec" ${exercise.unit !== 'min' ? 'selected' : ''}>seg</option>
                        <option value="min" ${exercise.unit === 'min' ? 'selected' : ''}>min</option>
                    </select>
                </div>
                <div class="exercise-media">
                    <button class="exercise-media-toggle" type="button"
                            aria-label="Imagen o vídeo del ejercicio"
                            title="${exercise.media ? escapeHtml(exercise.media.name) : 'Cargar imagen o vídeo'}"
                            onclick="toggleExerciseMediaMenu(${idx}, ${exerciseIdx})">
                        ${exercise.media ? '▣' : '+'}
                    </button>
                    <div class="exercise-media-menu" data-exercise-media="${idx}-${exerciseIdx}" hidden>
                        <label class="exercise-media-option" for="exercise-media-file-${idx}-${exerciseIdx}">
                            Cargar imagen o vídeo
                        </label>
                        <input id="exercise-media-file-${idx}-${exerciseIdx}" class="exercise-media-input"
                               type="file" accept="image/*,video/*"
                               onchange="loadExerciseMedia(${idx}, ${exerciseIdx}, this)">
                        ${exercise.media ? `
                            <div class="exercise-media-preview">
                                ${exercise.media.type.startsWith('video/')
                                    ? `<video src="${exercise.media.dataUrl}" autoplay loop muted playsinline></video>`
                                    : `<img src="${exercise.media.dataUrl}" alt="">`}
                            </div>
                            <button class="exercise-media-option exercise-media-clear" type="button"
                                    onclick="clearExerciseMedia(${idx}, ${exerciseIdx})">Quitar medio</button>
                        ` : ''}
                    </div>
                </div>
                <button class="btn-delete-subphase" type="button" aria-label="Eliminar ejercicio"
                        onclick="deleteExercise(${idx}, ${exerciseIdx})">×</button>
            </div>
        `).join('');

        block.innerHTML = `
            <div class="subphase-header">
                <input type="text" class="subphase-name-input" value="${escapeHtml(sub.name)}"
                       aria-label="Nombre del subbloque"
                       onchange="updateSubphaseName(${idx}, this.value)">
                <div class="subphase-actions">
                    <span class="subphase-total-time" title="${isForcedDuration ? 'Tiempo forzado' : 'Suma de los ejercicios tildados'}">
                        ${Number(sub.duration) || 0} seg · ${formatTime(sub.duration)}
                    </span>
                    <button class="btn-delete-subphase" type="button" aria-label="Eliminar subbloque"
                            onclick="deleteSubphase(${idx})">×</button>
                </div>
            </div>
            <div class="subphase-duration-settings">
                <label class="forced-duration-toggle">
                    <input type="checkbox" ${isForcedDuration ? 'checked' : ''}
                           aria-label="Forzar tiempo del subbloque"
                           onchange="toggleForcedSubphaseDuration(${idx}, this.checked)">
                    Forzar tiempo
                </label>
                ${isForcedDuration ? `
                    <div class="exercise-timer-input-wrapper">
                        <input type="number" class="exercise-input-sec"
                               value="${getDurationValue(sub.forcedDuration, forcedDurationUnit)}"
                               min="0" step="any" inputmode="decimal" aria-label="Tiempo forzado del subbloque"
                               onchange="updateForcedSubphaseDuration(${idx}, this.value)">
                        <select class="duration-unit-input" aria-label="Unidad del tiempo forzado"
                                onchange="updateForcedSubphaseUnit(${idx}, this.value)">
                            <option value="sec" ${forcedDurationUnit === 'sec' ? 'selected' : ''}>seg</option>
                            <option value="min" ${forcedDurationUnit === 'min' ? 'selected' : ''}>min</option>
                        </select>
                    </div>
                ` : ''}
            </div>
            ${isForcedDuration ? `
                <textarea class="subphase-desc-input" oninput="resizeSubphaseDescription(this)"
                          onchange="updateSubphaseDesc(${idx}, this.value)"
                          rows="2" placeholder="Descripción...">${escapeHtml(sub.desc.replace(/<br\s*\/?>/gi, '\n'))}</textarea>
            ` : ''}
            ${isForcedDuration ? '' : `
                <div class="exercise-list">${exercisesHTML || '<p class="empty-exercises">Sin ejercicios todavía.</p>'}</div>
                <button class="btn-add-subphase btn-add-exercise" type="button" onclick="addExercise(${idx})">
                    + Añadir ejercicio
                </button>
            `}
        `;
        container.appendChild(block);
        const descriptionInput = block.querySelector('.subphase-desc-input');
        if (descriptionInput) resizeSubphaseDescription(descriptionInput);
    });

    const actions = document.createElement('div');
    actions.className = 'editor-actions';
    actions.innerHTML = `
        <button class="btn-add-subphase" type="button" onclick="addSubphase()">+ Añadir subbloque</button>
        <div class="block-actions">
            <button class="btn-add-subphase" type="button" onclick="addPhase()">+ Añadir bloque</button>
            <button class="${isPhaseDeletePending && pendingPhaseDeleteIndex === currentPhaseIndex ? 'btn-delete-phase-confirm' : 'btn-delete-phase'}"
                    type="button" onclick="deletePhase()">
                ${isPhaseDeletePending && pendingPhaseDeleteIndex === currentPhaseIndex ? '¿CONFIRMAR ELIMINACIÓN?' : 'Eliminar bloque'}
            </button>
        </div>
    `;
    container.appendChild(actions);
}

let isPhaseDeletePending = false;
let phaseDeleteTimeout = null;
let pendingPhaseDeleteIndex = null;

function saveEditorChanges(resetCurrentSubphase) {
    const phase = routine[currentPhaseIndex];
    if (phase && phase.subphases[currentSubphaseIndex]) {
        updateSubphaseDuration(phase.subphases[currentSubphaseIndex]);
        if (resetCurrentSubphase) {
            timeRemainingSubphase = phase.subphases[currentSubphaseIndex].duration;
        }
        timeRemainingTotalPhase = calculateRemainingPhaseTime();
        timeRemainingClass = calculateRemainingClassTime();
        updateDisplays();
    }
    saveToLocalStorage();
    renderBlocks();
}

function addPhase() {
    clearInterval(timerInterval);
    isRunning = false;
    routine.push({
        section: 'Nuevo bloque',
        title: 'Nuevo bloque',
        subphases: []
    });
    currentPhaseIndex = routine.length - 1;
    currentSubphaseIndex = 0;
    saveToLocalStorage();
    loadCurrentState();
}

function deletePhase() {
    const button = document.querySelector('.right-panel .btn-delete-phase, .right-panel .btn-delete-phase-confirm');
    if (!isPhaseDeletePending || pendingPhaseDeleteIndex !== currentPhaseIndex) {
        resetPhaseDeleteConfirmation();
        isPhaseDeletePending = true;
        pendingPhaseDeleteIndex = currentPhaseIndex;
        button.innerText = '¿CONFIRMAR ELIMINACIÓN?';
        button.className = 'btn-delete-phase-confirm';
        phaseDeleteTimeout = setTimeout(resetPhaseDeleteConfirmation, 3000);
        return;
    }

    resetPhaseDeleteConfirmation();
    if (routine.length <= 1) {
        alert('Debe haber al menos un bloque.');
        return;
    }
    clearInterval(timerInterval);
    isRunning = false;
    routine.splice(currentPhaseIndex, 1);
    currentPhaseIndex = Math.min(currentPhaseIndex, routine.length - 1);
    currentSubphaseIndex = 0;
    saveToLocalStorage();
    loadCurrentState();
}

function resetPhaseDeleteConfirmation() {
    isPhaseDeletePending = false;
    pendingPhaseDeleteIndex = null;
    if (phaseDeleteTimeout) clearTimeout(phaseDeleteTimeout);
    phaseDeleteTimeout = null;
    const button = document.querySelector('.right-panel .btn-delete-phase-confirm');
    if (button) {
        button.innerText = 'Eliminar bloque';
        button.className = 'btn-delete-phase';
    }
}

function updatePhaseName(newName) {
    const name = newName.trim() || 'Bloque sin nombre';
    routine[currentPhaseIndex].title = name;
    routine[currentPhaseIndex].section = name;
    document.getElementById('section-badge').innerText = name;
    saveToLocalStorage();
}

function addSubphase() {
    const phase = routine[currentPhaseIndex];
    phase.subphases.push({
        name: 'Nuevo subbloque',
        duration: 0,
        desc: '',
        forcedDuration: null,
        forcedDurationUnit: 'sec',
        exercises: []
    });
    if (phase.subphases.length === 1) currentSubphaseIndex = 0;
    saveToLocalStorage();
    if (phase.subphases.length === 1) {
        loadCurrentState();
        return;
    }
    renderBlocks();
    updateButtons();
}

function deleteSubphase(subIdx) {
    if (!window.confirm('¿Eliminar este subbloque y todos sus ejercicios?')) return;

    const phase = routine[currentPhaseIndex];
    clearInterval(timerInterval);
    isRunning = false;
    phase.subphases.splice(subIdx, 1);
    if (phase.subphases.length === 0) {
        currentSubphaseIndex = 0;
    } else if (currentSubphaseIndex >= phase.subphases.length) {
        currentSubphaseIndex = phase.subphases.length - 1;
    } else if (subIdx < currentSubphaseIndex) {
        currentSubphaseIndex--;
    }
    saveToLocalStorage();
    loadCurrentState();
}

function updateSubphaseName(subIdx, newName) {
    routine[currentPhaseIndex].subphases[subIdx].name = newName.trim() || 'Subbloque sin nombre';
    saveEditorChanges(false);
}

function updateSubphaseDesc(subIdx, newDesc) {
    routine[currentPhaseIndex].subphases[subIdx].desc = newDesc.replace(/\n/g, '<br>');
    saveEditorChanges(false);
}

function resizeSubphaseDescription(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
}

function toggleForcedSubphaseDuration(subIdx, enabled) {
    const subphase = routine[currentPhaseIndex].subphases[subIdx];
    if (enabled) {
        subphase.forcedDuration = subphase.duration;
        if (!subphase.forcedDurationUnit) subphase.forcedDurationUnit = 'sec';
    } else {
        subphase.forcedDuration = null;
    }
    saveEditorChanges(subIdx === currentSubphaseIndex);
}

function updateForcedSubphaseDuration(subIdx, value) {
    const subphase = routine[currentPhaseIndex].subphases[subIdx];
    subphase.forcedDuration = getDurationInSeconds(value, subphase.forcedDurationUnit);
    saveEditorChanges(subIdx === currentSubphaseIndex);
}

function updateForcedSubphaseUnit(subIdx, unit) {
    routine[currentPhaseIndex].subphases[subIdx].forcedDurationUnit = unit === 'min' ? 'min' : 'sec';
    saveEditorChanges(false);
}

function addExercise(subIdx) {
    const subphase = routine[currentPhaseIndex].subphases[subIdx];
    subphase.exercises.push({ name: 'Nuevo ejercicio', duration: 0, included: false, unit: 'sec' });
    saveEditorChanges(subIdx === currentSubphaseIndex);
}

function deleteExercise(subIdx, exerciseIdx) {
    const subphase = routine[currentPhaseIndex].subphases[subIdx];
    subphase.exercises.splice(exerciseIdx, 1);
    saveEditorChanges(subIdx === currentSubphaseIndex);
}

function updateExerciseName(subIdx, exerciseIdx, name) {
    routine[currentPhaseIndex].subphases[subIdx].exercises[exerciseIdx].name = name.trim() || 'Ejercicio sin nombre';
    saveEditorChanges(false);
}

function toggleExercise(phaseIdx, subIdx, exerciseIdx, included) {
    const exercise = routine[phaseIdx].subphases[subIdx].exercises[exerciseIdx];
    exercise.included = included;
    saveEditorChanges(subIdx === currentSubphaseIndex);
}

function updateExerciseDuration(subIdx, exerciseIdx, value) {
    const subphase = routine[currentPhaseIndex].subphases[subIdx];
    const exercise = subphase.exercises[exerciseIdx];
    exercise.duration = getDurationInSeconds(value, exercise.unit);
    saveEditorChanges(subIdx === currentSubphaseIndex);
}

function updateExerciseUnit(subIdx, exerciseIdx, unit) {
    routine[currentPhaseIndex].subphases[subIdx].exercises[exerciseIdx].unit = unit === 'min' ? 'min' : 'sec';
    saveEditorChanges(false);
}

function updateDisplays() {
    document.getElementById('total-timer').innerText = formatTime(timeRemainingTotalPhase);
    document.getElementById('class-timer').innerText = formatTime(timeRemainingClass);
    document.getElementById('sub-timer').innerText = formatTime(timeRemainingSubphase);

    const phase = routine[currentPhaseIndex];
    const subphase = phase && phase.subphases[currentSubphaseIndex];
    const activity = document.getElementById('main-activity');
    if (subphase) {
        const isForcedDuration = Number.isFinite(subphase.forcedDuration);
        activity.innerText = isForcedDuration ?
            subphase.desc.replace(/<br\s*\/?>/gi, '\n').trim() || 'Sin descripción' :
            getCurrentExerciseName(subphase, subphase.duration - timeRemainingSubphase);
        activity.classList.toggle('description-activity', isForcedDuration);
    } else {
        activity.classList.remove('description-activity');
    }
}

function exportRoutine() {
    const lines = ['RUTINA BJJ KIDS', ''];
    routine.forEach((phase, phaseIdx) => {
        lines.push(`BLOQUE ${phaseIdx + 1}: ${phase.title}`);
        phase.subphases.forEach((subphase, subIdx) => {
            updateSubphaseDuration(subphase);
            lines.push(`  SUBBLOQUE ${phaseIdx + 1}.${subIdx + 1}: ${subphase.name}`);
            lines.push(`  Duración: ${formatTime(subphase.duration)}`);
            if (subphase.desc) lines.push(`  Descripción: ${subphase.desc.replace(/<br\s*\/?>/gi, '\n').replace(/\n/g, '\n  ')}`);
            subphase.exercises.forEach(exercise => {
                const included = exercise.included ? '[x]' : '[ ]';
                lines.push(`    ${included} ${exercise.name} (${formatTime(Number(exercise.duration) || 0)})`);
            });
        });
        lines.push('');
    });

    const file = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rutina-bjj-kids.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function renderDurationInput(duration, subphaseIndex, exerciseIndex, type, label) {
    const seconds = Math.min(5999, Math.max(0, Math.round(Number(duration) || 0)));
    const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
    const remainingSeconds = (seconds % 60).toString().padStart(2, '0');

    return `
        <div class="exercise-timer-input-wrapper duration-input-wrapper"
             onfocusout="commitDurationTimeInput(event, ${subphaseIndex}, ${exerciseIndex}, '${type}')">
            <input type="text" class="duration-time-part" value="${minutes}" maxlength="2"
                   inputmode="numeric" pattern="[0-9]*" autocomplete="off"
                   aria-label="Minutos de ${label}" aria-valuemin="0" aria-valuemax="99"
                   onfocus="this.select()" oninput="handleDurationTimeInput(this, 'minutes')">
            <span class="duration-time-separator" aria-hidden="true">:</span>
            <input type="text" class="duration-time-part" value="${remainingSeconds}" maxlength="2"
                   inputmode="numeric" pattern="[0-9]*" autocomplete="off"
                   aria-label="Segundos de ${label}" aria-valuemin="0" aria-valuemax="59"
                   onfocus="this.select()" oninput="handleDurationTimeInput(this, 'seconds')">
            <span class="duration-time-unit">min</span>
        </div>
    `;
}

function handleDurationTimeInput(input, part) {
    const digits = input.value.replace(/\D/g, '').slice(0, 2);
    const maximum = part === 'minutes' ? 99 : 59;
    input.value = digits.length === 2 ?
        String(Math.min(Number(digits), maximum)).padStart(2, '0') : digits;

    if (part === 'minutes' && digits.length === 2) {
        const secondsInput = input.closest('.duration-input-wrapper')
            .querySelector('[aria-label^="Segundos de"]');
        secondsInput.focus();
        secondsInput.select();
    }
}

function commitDurationTimeInput(event, subphaseIndex, exerciseIndex, type) {
    const wrapper = event.currentTarget;
    if (wrapper.contains(event.relatedTarget)) return;

    const parts = wrapper.querySelectorAll('.duration-time-part');
    const minutesInput = parts[0];
    const secondsInput = parts[1];
    const minutes = normalizeDurationTimePart(minutesInput, 99);
    const seconds = normalizeDurationTimePart(secondsInput, 59);
    const duration = minutes * 60 + seconds;
    const subphase = routine[currentPhaseIndex].subphases[subphaseIndex];

    if (type === 'forced') {
        subphase.forcedDuration = duration;
    } else {
        subphase.exercises[exerciseIndex].duration = duration;
    }
    saveEditorChanges(subphaseIndex === currentSubphaseIndex);
}

function normalizeDurationTimePart(input, maximum) {
    const numericValue = Number.parseInt(input.value, 10);
    const value = Number.isFinite(numericValue) ? Math.min(Math.max(numericValue, 0), maximum) : 0;
    input.value = String(value).padStart(2, '0');
    return value;
}

let lastRenderedSubphasePosition = null;

function scrollSubphaseCarousel(container, subphaseIndex) {
    const subphaseBlocks = container.querySelectorAll('.subphase-block');
    const targetIndex = Math.min(subphaseIndex, subphaseBlocks.length - 1);
    const target = subphaseBlocks[targetIndex];
    if (!target) return;

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const targetScrollTop = container.scrollTop + targetRect.top - containerRect.top - container.clientTop;
    const maxScrollTop = container.scrollHeight - container.clientHeight;
    const scrollTop = Math.max(0, Math.min(targetScrollTop, maxScrollTop));
    if (Math.abs(container.scrollTop - scrollTop) < 1) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        container.scrollTop = scrollTop;
    } else {
        container.scrollTo({ top: scrollTop, behavior: 'smooth' });
    }
}

function renderBlocks() {
    const phase = routine[currentPhaseIndex];
    const container = document.getElementById('blocks-container');
    const panel = container.parentElement;
    const titleInput = document.getElementById('phase-title');
    const previousActions = panel.querySelector('.editor-actions');
    if (previousActions) previousActions.remove();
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
        block.setAttribute('ondragover', 'allowSubphaseDrop(event)');
        block.setAttribute('ondrop', `dropSubphaseReorder(event, ${idx})`);

        const isForcedDuration = Number.isFinite(sub.forcedDuration);
        const exercisesHTML = isForcedDuration ? '' : sub.exercises.map((exercise, exerciseIdx) => `
            <div class="exercise-item ${exercise.included ? 'included-item' : ''}"
                 ondragover="allowExerciseDrop(event)"
                 ondrop="dropExerciseReorder(event, ${idx}, ${exerciseIdx})">
                <button class="exercise-drag-handle" type="button" draggable="true"
                        data-exercise-handle="${idx}-${exerciseIdx}"
                        aria-label="Reordenar ${escapeHtml(exercise.name)}"
                        title="Arrastrar para reordenar"
                        ondragstart="startExerciseReorder(event, ${idx}, ${exerciseIdx})"
                        ondragend="endExerciseReorder(event)"
                        onkeydown="reorderExerciseByKeyboard(event, ${idx}, ${exerciseIdx})">
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                        <circle cx="9" cy="5" r="1.5"></circle>
                        <circle cx="15" cy="5" r="1.5"></circle>
                        <circle cx="9" cy="12" r="1.5"></circle>
                        <circle cx="15" cy="12" r="1.5"></circle>
                        <circle cx="9" cy="19" r="1.5"></circle>
                        <circle cx="15" cy="19" r="1.5"></circle>
                    </svg>
                </button>
                <label class="exercise-label">
                    <input type="checkbox" ${exercise.included ? 'checked' : ''}
                           aria-label="Incluir ${escapeHtml(exercise.name)} en el tiempo del subbloque"
                           title="Incluir el tiempo de este ejercicio en el total"
                           onchange="toggleExercise(${currentPhaseIndex}, ${idx}, ${exerciseIdx}, this.checked)">
                </label>
                <input type="text" class="exercise-name-input" value="${escapeHtml(exercise.name)}"
                       aria-label="Nombre del ejercicio"
                       onchange="updateExerciseName(${idx}, ${exerciseIdx}, this.value)">
                ${renderDurationInput(exercise.duration, idx, exerciseIdx, 'exercise', 'ejercicio')}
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
                <div class="subphase-title-group">
                    <button class="subphase-drag-handle" type="button" draggable="true"
                            data-subphase-handle="${idx}"
                            aria-label="Reordenar subbloque ${escapeHtml(sub.name)}"
                            title="Arrastrar para reordenar"
                            ondragstart="startSubphaseReorder(event, ${idx})"
                            ondragend="endSubphaseReorder(event)"
                            onkeydown="reorderSubphaseByKeyboard(event, ${idx})">
                        <svg aria-hidden="true" viewBox="0 0 24 24">
                            <circle cx="9" cy="5" r="1.5"></circle>
                            <circle cx="15" cy="5" r="1.5"></circle>
                            <circle cx="9" cy="12" r="1.5"></circle>
                            <circle cx="15" cy="12" r="1.5"></circle>
                            <circle cx="9" cy="19" r="1.5"></circle>
                            <circle cx="15" cy="19" r="1.5"></circle>
                        </svg>
                    </button>
                    <input type="text" class="subphase-name-input" value="${escapeHtml(sub.name)}"
                           aria-label="Nombre del subbloque"
                           onchange="updateSubphaseName(${idx}, this.value)">
                </div>
                <div class="subphase-actions">
                    <span class="subphase-total-time" title="${isForcedDuration ? 'Tiempo forzado' : 'Suma de los ejercicios tildados'}">
                        ${formatTime(sub.duration)} min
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
                    ${renderDurationInput(sub.forcedDuration, idx, -1, 'forced', 'subbloque')}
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
    panel.appendChild(actions);

    if (phase.subphases.length > 0) {
        const spacer = document.createElement('div');
        spacer.className = 'subphase-carousel-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        container.appendChild(spacer);
    }

    const position = `${currentPhaseIndex}:${currentSubphaseIndex}`;
    if (lastRenderedSubphasePosition !== null && lastRenderedSubphasePosition !== position) {
        scrollSubphaseCarousel(container, currentSubphaseIndex);
    }
    lastRenderedSubphasePosition = position;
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
    const phase = routine[currentPhaseIndex];
    if (!phase) return;
    phase.title = newName;
    phase.section = newName;
    saveToLocalStorage();
}

function finalizePhaseName(input) {
    const name = input.value.trim() || 'Bloque sin nombre';
    input.value = name;
    updatePhaseName(name);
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

function moveSubphase(fromIndex, toIndex) {
    const phase = routine[currentPhaseIndex];
    if (!phase || fromIndex < 0 || fromIndex >= phase.subphases.length ||
        toIndex < 0 || toIndex >= phase.subphases.length || fromIndex === toIndex) {
        return false;
    }

    const [subphase] = phase.subphases.splice(fromIndex, 1);
    phase.subphases.splice(toIndex, 0, subphase);

    if (currentSubphaseIndex === fromIndex) {
        currentSubphaseIndex = toIndex;
    } else if (fromIndex < currentSubphaseIndex && currentSubphaseIndex <= toIndex) {
        currentSubphaseIndex--;
    } else if (toIndex <= currentSubphaseIndex && currentSubphaseIndex < fromIndex) {
        currentSubphaseIndex++;
    }

    saveEditorChanges(false);
    updateButtons();
    return true;
}

function startSubphaseReorder(event, subIdx) {
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(subIdx));
    event.currentTarget.closest('.subphase-block').classList.add('subphase-dragging');
}

function allowSubphaseDrop(event) {
    if (!event.dataTransfer) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('.subphase-drop-target').forEach(block =>
        block.classList.remove('subphase-drop-target'));
    event.currentTarget.classList.add('subphase-drop-target');
}

function dropSubphaseReorder(event, targetIndex) {
    event.preventDefault();
    const sourceIndex = Number(event.dataTransfer && event.dataTransfer.getData('text/plain'));
    if (!Number.isInteger(sourceIndex)) return;
    endSubphaseReorder();
    moveSubphase(sourceIndex, targetIndex);
}

function endSubphaseReorder() {
    document.querySelectorAll('.subphase-dragging, .subphase-drop-target').forEach(block => {
        block.classList.remove('subphase-dragging', 'subphase-drop-target');
    });
}

function reorderSubphaseByKeyboard(event, subIdx) {
    const offset = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!offset) return;
    event.preventDefault();

    const targetIndex = subIdx + offset;
    if (moveSubphase(subIdx, targetIndex)) {
        document.querySelector(`[data-subphase-handle="${targetIndex}"]`)?.focus();
    }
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

function moveExercise(subIdx, fromIndex, toIndex) {
    const subphase = routine[currentPhaseIndex] && routine[currentPhaseIndex].subphases[subIdx];
    if (!subphase || fromIndex < 0 || fromIndex >= subphase.exercises.length ||
        toIndex < 0 || toIndex >= subphase.exercises.length || fromIndex === toIndex) {
        return false;
    }

    const [exercise] = subphase.exercises.splice(fromIndex, 1);
    subphase.exercises.splice(toIndex, 0, exercise);
    saveEditorChanges(false);
    return true;
}

function startExerciseReorder(event, subIdx, exerciseIdx) {
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', `${subIdx}:${exerciseIdx}`);
    event.currentTarget.closest('.exercise-item').classList.add('exercise-dragging');
}

function allowExerciseDrop(event) {
    if (!event.dataTransfer) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('.exercise-drop-target').forEach(row =>
        row.classList.remove('exercise-drop-target'));
    event.currentTarget.classList.add('exercise-drop-target');
}

function dropExerciseReorder(event, subIdx, targetIndex) {
    event.preventDefault();
    event.stopPropagation();
    const payload = /^(\d+):(\d+)$/.exec(event.dataTransfer && event.dataTransfer.getData('text/plain'));
    if (!payload || Number(payload[1]) !== subIdx) return;
    endExerciseReorder(event);
    moveExercise(subIdx, Number(payload[2]), targetIndex);
}

function endExerciseReorder() {
    document.querySelectorAll('.exercise-dragging, .exercise-drop-target').forEach(row => {
        row.classList.remove('exercise-dragging', 'exercise-drop-target');
    });
}

function reorderExerciseByKeyboard(event, subIdx, exerciseIdx) {
    const offset = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!offset) return;
    event.preventDefault();

    const targetIndex = exerciseIdx + offset;
    if (moveExercise(subIdx, exerciseIdx, targetIndex)) {
        document.querySelector(`[data-exercise-handle="${subIdx}-${targetIndex}"]`)?.focus();
    }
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
            if (Number.isFinite(subphase.forcedDuration)) {
                lines.push(`  Tiempo forzado: ${formatTime(subphase.forcedDuration)}`);
            } else {
                lines.push(`  Duración: ${formatTime(subphase.duration)}`);
            }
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

function parseRoutineTime(value, lineNumber) {
    const match = /^(\d+):([0-5]\d)$/.exec(value);
    if (!match) {
        throw new Error(`Tiempo inválido en la línea ${lineNumber}: "${value}". Usa el formato MM:SS.`);
    }
    return Number(match[1]) * 60 + Number(match[2]);
}

function parseRoutineText(text) {
    const importedRoutine = [];
    let currentPhase = null;
    let currentSubphase = null;
    let readingDescription = false;
    let pendingDescriptionBreak = false;
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);

    lines.forEach((line, index) => {
        const lineNumber = index + 1;
        if (!line.trim()) {
            if (readingDescription && currentSubphase) pendingDescriptionBreak = true;
            return;
        }
        if (line.trim() === 'RUTINA BJJ KIDS') {
            readingDescription = false;
            pendingDescriptionBreak = false;
            return;
        }

        let match = /^BLOQUE\s+\d+:\s*(.+)$/.exec(line);
        if (match) {
            currentPhase = { section: match[1].trim(), title: match[1].trim(), subphases: [] };
            importedRoutine.push(currentPhase);
            currentSubphase = null;
            readingDescription = false;
            pendingDescriptionBreak = false;
            return;
        }

        match = /^\s+SUBBLOQUE\s+[\d.]+:\s*(.+)$/.exec(line);
        if (match) {
            if (!currentPhase) throw new Error(`Subbloque sin bloque en la línea ${lineNumber}.`);
            currentSubphase = {
                name: match[1].trim(),
                duration: 0,
                desc: '',
                forcedDuration: null,
                forcedDurationUnit: 'sec',
                exercises: []
            };
            currentPhase.subphases.push(currentSubphase);
            readingDescription = false;
            pendingDescriptionBreak = false;
            return;
        }

        match = /^\s+(Duración|Tiempo forzado):\s*(\d+:\d{2})$/.exec(line);
        if (match) {
            if (!currentSubphase) throw new Error(`Duración sin subbloque en la línea ${lineNumber}.`);
            currentSubphase.importedDuration = parseRoutineTime(match[2], lineNumber);
            currentSubphase.hasForcedDuration = match[1] === 'Tiempo forzado';
            readingDescription = false;
            pendingDescriptionBreak = false;
            return;
        }

        match = /^\s+Descripción:\s?(.*)$/.exec(line);
        if (match) {
            if (!currentSubphase) throw new Error(`Descripción sin subbloque en la línea ${lineNumber}.`);
            currentSubphase.desc = match[1];
            readingDescription = true;
            pendingDescriptionBreak = false;
            return;
        }

        match = /^\s{4}\[([x ])\]\s*(.*?)\s+\((\d+:\d{2})\)$/.exec(line);
        if (match) {
            if (!currentSubphase) throw new Error(`Ejercicio sin subbloque en la línea ${lineNumber}.`);
            currentSubphase.exercises.push({
                name: match[2].trim() || 'Ejercicio sin nombre',
                duration: parseRoutineTime(match[3], lineNumber),
                included: match[1].toLowerCase() === 'x',
                unit: 'sec'
            });
            readingDescription = false;
            pendingDescriptionBreak = false;
            return;
        }

        match = /^  (?!  )(.+)$/.exec(line);
        if (readingDescription && currentSubphase && match) {
            const separator = currentSubphase.desc ?
                (pendingDescriptionBreak ? '<br><br>' : '<br>') : '';
            currentSubphase.desc += `${separator}${match[1]}`;
            pendingDescriptionBreak = false;
            return;
        }

        throw new Error(`Formato no reconocido en la línea ${lineNumber}.`);
    });

    if (importedRoutine.length === 0) {
        throw new Error('El archivo no contiene bloques de rutina.');
    }

    importedRoutine.forEach(phase => {
        phase.subphases.forEach(subphase => {
            const declaredDuration = subphase.importedDuration;
            const hasForcedDuration = subphase.hasForcedDuration;
            delete subphase.importedDuration;
            delete subphase.hasForcedDuration;

            if (!Number.isFinite(declaredDuration)) {
                throw new Error(`Falta la duración del subbloque "${subphase.name}".`);
            }
            if (hasForcedDuration) {
                subphase.forcedDuration = declaredDuration;
            } else {
                const exerciseDuration = subphase.exercises.reduce((total, exercise) =>
                    total + (exercise.included ? exercise.duration : 0), 0);
                if (exerciseDuration !== declaredDuration) {
                    subphase.forcedDuration = declaredDuration;
                }
            }
            updateSubphaseDuration(subphase);
        });
    });

    return importedRoutine;
}

function importRoutineFromFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.txt')) {
        alert('Selecciona un archivo con extensión .txt.');
        input.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
        alert('No se pudo leer el archivo seleccionado.');
        input.value = '';
    };
    reader.onload = () => {
        let importedRoutine;
        try {
            importedRoutine = parseRoutineText(String(reader.result || ''));
        } catch (error) {
            alert(`No se pudo cargar la rutina: ${error.message}`);
            input.value = '';
            return;
        }

        if (!window.confirm('Se reemplazará la rutina actual. Las imágenes y vídeos no se incluyen en archivos TXT. ¿Continuar?')) {
            input.value = '';
            return;
        }

        try {
            localStorage.setItem(routineStorageKey, JSON.stringify(importedRoutine));
        } catch (error) {
            alert(`No se pudo guardar la rutina importada: ${error.message}`);
            input.value = '';
            return;
        }

        clearInterval(timerInterval);
        isRunning = false;
        resetConfirmState();
        resetPhaseDeleteConfirmation();
        routine.splice(0, routine.length, ...importedRoutine);
        currentPhaseIndex = 0;
        currentSubphaseIndex = 0;
        loadCurrentState();
        alert('Rutina cargada correctamente.');
        input.value = '';
    };
    reader.readAsText(file);
}

document.getElementById('routine-file-input').addEventListener('change', importRoutineFromFile);

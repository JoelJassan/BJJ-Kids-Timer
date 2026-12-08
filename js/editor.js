// Función renderBlocks actualizada para dibujar ejercicios interactivos con input numérico
// Renderizado dinámico de bloques con botones para añadir y borrar subbloques
function renderBlocks() {
    const phase = routine[currentPhaseIndex];
    const container = document.getElementById('blocks-container');
    container.innerHTML = '';

    phase.subphases.forEach((sub, idx) => {
        updateSubphaseDuration(sub);

        const block = document.createElement('div');
        block.className = 'subphase-block';
        if (idx === currentSubphaseIndex) block.classList.add('active');
        if (idx < currentSubphaseIndex) block.classList.add('completed');

        let exercisesHTML = '';
        if (sub.exercises && sub.exercises.length > 0) {
            exercisesHTML = '<div class="exercise-list">';
            sub.exercises.forEach((ex, exIdx) => {
                exercisesHTML += `
                    <div class="exercise-item ${ex.completed ? 'checked-item' : ''}">
                        <label class="exercise-label">
                            <input type="checkbox" 
                                   ${ex.completed ? 'checked' : ''} 
                                   onchange="toggleExercise(${currentPhaseIndex}, ${idx}, ${exIdx})">
                            <span>${ex.name}</span>
                        </label>
                        <div class="exercise-timer-input-wrapper">
                            <input type="number" 
                                   class="exercise-input-sec" 
                                   value="${ex.duration}" 
                                   min="0" 
                                   onchange="updateExerciseDuration(${currentPhaseIndex}, ${idx}, ${exIdx}, this.value)"
                                   onclick="this.select()">
                            <span class="unit-label">seg</span>
                        </div>
                    </div>
                `;
            });
            exercisesHTML += '</div>';
        }

        block.innerHTML = `
            <div class="subphase-header">
                <input type="text" class="subphase-name-input" value="${sub.name}" onchange="updateSubphaseName(${idx}, this.value)">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span class="subphase-time">${formatTime(sub.duration)}</span>
                    <button class="btn-delete-subphase" onclick="deleteSubphase(${idx})" title="Eliminar subbloque">✕</button>
                </div>
            </div>
            <textarea class="subphase-desc-input" onchange="updateSubphaseDesc(${idx}, this.value)" rows="2" placeholder="Descripción...">${sub.desc.replace(/<br\s*\/?>/gi, '\n')}</textarea>
            ${exercisesHTML}
        `;
        container.appendChild(block);
    });

    // Botón para añadir nuevo subbloque
    const addBtnContainer = document.createElement('div');
    addBtnContainer.style.cssText = "margin-top: 15px; text-align: center;";
    addBtnContainer.innerHTML = `
        <button class="btn-add-subphase" onclick="addSubphase()">+ Añadir Nuevo Subbloque</button>
    `;
    container.appendChild(addBtnContainer);
}

// Añadir un nuevo subbloque al bloque actual
function addSubphase() {
    const phase = routine[currentPhaseIndex];
    phase.subphases.push({
        name: "Nuevo Subbloque",
        duration: 180,
        desc: "Descripción del subbloque...",
        exercises: []
    });
    saveToLocalStorage();
    loadCurrentState();
}

// Eliminar un subbloque específico
function deleteSubphase(subIdx) {
    const phase = routine[currentPhaseIndex];
    if (phase.subphases.length <= 1) {
        alert("Debe haber al menos un subbloque en la sección.");
        return;
    }

    phase.subphases.splice(subIdx, 1);

    if (currentSubphaseIndex >= phase.subphases.length) {
        currentSubphaseIndex = phase.subphases.length - 1;
    }

    saveToLocalStorage();
    loadCurrentState();
}

// Actualizar nombre y descripción dinámicamente
function updateSubphaseName(subIdx, newName) {
    routine[currentPhaseIndex].subphases[subIdx].name = newName;
    saveToLocalStorage();
    if (subIdx === currentSubphaseIndex) {
        document.getElementById('main-activity').innerText = newName;
    }
}

function updateSubphaseDesc(subIdx, newDesc) {
    routine[currentPhaseIndex].subphases[subIdx].desc = newDesc.replace(/\n/g, '<br>');
    saveToLocalStorage();
}


function toggleExercise(phaseIdx, subIdx, exIdx) {
    const subphase = routine[phaseIdx].subphases[subIdx];
    const ex = subphase.exercises[exIdx];
    ex.completed = !ex.completed;
    renderBlocks();
}

function updateExerciseDuration(phaseIdx, subIdx, exIdx, newValue) {
    const subphase = routine[phaseIdx].subphases[subIdx];
    const val = parseInt(newValue) || 0;
    subphase.exercises[exIdx].duration = val;

    updateSubphaseDuration(subphase);

    if (phaseIdx === currentPhaseIndex && subIdx === currentSubphaseIndex) {
        timeRemainingSubphase = subphase.duration;
        timeRemainingTotalPhase = calculateRemainingPhaseTime();
        updateDisplays();
    }

    renderBlocks();
}

function updateDisplays() {
    document.getElementById('total-timer').innerText = formatTime(timeRemainingTotalPhase);
    document.getElementById('sub-timer').innerText = `Subbloque: ${formatTime(timeRemainingSubphase)}`;
}

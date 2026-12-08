// Sintetizador de audio Web Audio API
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playBeep(frequency, duration, type = 'square') {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    // Volumen constante sin atenuación
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

// Pitido para Subbloque
function soundSubphaseEnd() {
    playBeep(3000, 0.4);
}

// Pitido largo para Bloque completo
function soundPhaseEnd() {
    playBeep(3000, 1.0);
}

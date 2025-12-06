let isRunning = false;
let timerInterval = null;
let animationFrameId = null;
let totalSeconds = 25 * 60; 
let remainingSeconds = 25 * 60;
let endTime = 0;
let audioLoop = null;

const minIn = document.getElementById('minIn');
const secIn = document.getElementById('secIn');
const minText = document.getElementById('minText');
const secText = document.getElementById('secText');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const progressBar = document.getElementById('progressBar');
const presetsRow = document.getElementById('presetsRow');
const soundSelect = document.getElementById('soundSelect');
const finishModal = document.getElementById('finishModal');

const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

function playTone() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const type = soundSelect.value;
    const now = audioCtx.currentTime;

    if (type === 'bell') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(600, now); osc.frequency.exponentialRampToValueAtTime(300, now + 1.5);
        gain.gain.setValueAtTime(0.5, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
        osc.start(now); osc.stop(now + 1.5);
    } else if (type === 'digital') {
        osc.type = 'square'; osc.frequency.setValueAtTime(800, now); osc.frequency.setValueAtTime(1200, now + 0.1);
        gain.gain.setValueAtTime(0.1, now); gain.gain.linearRampToValueAtTime(0, now + 0.25);
        osc.start(now); osc.stop(now + 0.25);
    } else { 
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(500, now); osc.frequency.linearRampToValueAtTime(1000, now + 0.5);
        gain.gain.setValueAtTime(0.2, now); gain.gain.linearRampToValueAtTime(0, now + 0.5);
        osc.start(now); osc.stop(now + 0.5);
    }
}

function startAlarm() { playTone(); const interval = soundSelect.value === 'digital' ? 500 : 2000; audioLoop = setInterval(playTone, interval); }
function stopAlarm() { if(audioLoop) clearInterval(audioLoop); audioLoop = null; }

function getInputs() { return (parseInt(minIn.value) || 0) * 60 + (parseInt(secIn.value) || 0); }

function updateDisplay(totalSecs) {
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    const mStr = m < 10 ? "0" + m : m;
    const sStr = s < 10 ? "0" + s : s;

    minIn.value = mStr; secIn.value = sStr;
    minText.textContent = mStr; secText.textContent = sStr;
    document.title = `${mStr}:${sStr} Timer`;
}

function animateBar() {
    if (!isRunning) return;
    const now = Date.now();
    const timeLeft = Math.max(0, endTime - now);
    const pct = (timeLeft / (totalSeconds * 1000)) * 100;
    progressBar.style.width = `${pct}%`;
    if (timeLeft > 0) animationFrameId = requestAnimationFrame(animateBar);
}

function setViewMode(mode) {
    if (mode === 'running') {
        minIn.classList.add('hidden'); secIn.classList.add('hidden');
        minText.classList.remove('hidden'); secText.classList.remove('hidden');
        presetsRow.classList.add('fade-out');
    } else {
        minIn.classList.remove('hidden'); secIn.classList.remove('hidden');
        minText.classList.add('hidden'); secText.classList.add('hidden');
        presetsRow.classList.remove('fade-out');
    }
}

function startTimer() {
    if (remainingSeconds === 0 || (!isRunning && getInputs() !== remainingSeconds)) {
        remainingSeconds = getInputs(); totalSeconds = remainingSeconds;
    }
    if (remainingSeconds <= 0) return;

    isRunning = true;
    startBtn.textContent = "Pause"; startBtn.classList.add("paused");
    setViewMode('running');

    const now = Date.now();
    endTime = now + (remainingSeconds * 1000);

    cancelAnimationFrame(animationFrameId); animateBar();

    timerInterval = setInterval(() => {
        const timeLeft = Math.ceil((endTime - Date.now()) / 1000);
        remainingSeconds = timeLeft;
        if (timeLeft <= 0) finishTimer();
        else updateDisplay(timeLeft);
    }, 100);
}

function pauseTimer() {
    isRunning = false;
    clearInterval(timerInterval); cancelAnimationFrame(animationFrameId);
    startBtn.textContent = "Start"; startBtn.classList.remove("paused");
    setViewMode('edit');
}

function finishTimer() {
    pauseTimer(); remainingSeconds = 0; updateDisplay(0); progressBar.style.width = "0%";
    startAlarm(); finishModal.classList.add('active');
    if (Notification.permission === "granted") new Notification("Time's Up!");
}

function closeModal() { stopAlarm(); finishModal.classList.remove('active'); resetAll(); }

function resetAll() {
    pauseTimer(); stopAlarm(); remainingSeconds = 0;
    minIn.value = "25"; secIn.value = "00"; minText.textContent = "25"; secText.textContent = "00";
    progressBar.style.width = "100%"; setViewMode('edit');
}

function toggleTimer() { if (isRunning) pauseTimer(); else startTimer(); }

window.setPreset = function(mins) {
    pauseTimer(); stopAlarm();
    const mStr = mins < 10 ? "0" + mins : mins;
    minIn.value = mStr; secIn.value = "00"; minText.textContent = mStr; secText.textContent = "00";
    remainingSeconds = mins * 60; totalSeconds = remainingSeconds; progressBar.style.width = "100%";
}

window.adjustTime = function(seconds) {
    let current = getInputs(); let newTime = current + seconds; if (newTime < 0) newTime = 0;
    updateDisplay(newTime); remainingSeconds = newTime;
    if (isRunning) {
        const now = Date.now(); endTime = now + (remainingSeconds * 1000);
        if (newTime > totalSeconds) totalSeconds = newTime; animateBar();
    } else {
        totalSeconds = newTime; progressBar.style.width = "100%";
    }
}
window.closeModal = closeModal;

startBtn.addEventListener('click', toggleTimer);
resetBtn.addEventListener('click', resetAll);
[minIn, secIn].forEach(inp => {
    inp.addEventListener('input', () => {
        if(!isRunning) {
            remainingSeconds = getInputs(); totalSeconds = remainingSeconds;
            minText.textContent = minIn.value; secText.textContent = secIn.value;
            progressBar.style.width = "100%";
        }
    });
});

if (Notification.permission !== "granted") Notification.requestPermission();
// ParkWise live dashboard. Arduino sends newline-terminated CSV messages at 9600 baud.
const TOTAL_SLOTS = 4;
let slots = Array.from({ length: TOTAL_SLOTS }, (_, i) => ({ id: i + 1, occupied: false }));
let activity = [];
let port = null;
let reader = null;
let keepReading = false;
let gateOpen = false;
let demoSlots = null;

const $ = id => document.getElementById(id);

function renderSlots() {
  $('slotGrid').innerHTML = slots.map(s => `
    <div class="slot-card ${s.occupied ? 'occupied' : ''}">
      <span class="slot-number">PARKING ${String(s.id).padStart(2, '0')}</span>
      <span class="car-icon">${s.occupied ? '🚗' : '＋'}</span>
      <span class="slot-state">${s.occupied ? 'OCCUPIED' : 'AVAILABLE'}</span>
    </div>`).join('');
}
function renderStats() {
  const occupied = slots.filter(s => s.occupied).length;
  const available = TOTAL_SLOTS - occupied;
  const rate = Math.round(occupied / TOTAL_SLOTS * 100);
  $('totalSlots').textContent = String(TOTAL_SLOTS).padStart(2, '0');
  $('availableSlots').textContent = String(available).padStart(2, '0');
  $('occupiedSlots').textContent = String(occupied).padStart(2, '0');
  $('occupancyRate').textContent = rate;
  $('occupancyBar').style.width = `${rate}%`;
}
function renderAll() { renderSlots(); renderStats(); }
function addActivity(type, slotId, message) {
  const time = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  activity.unshift({type, slotId, message, time});
  activity = activity.slice(0, 12);
  $('activityList').innerHTML = activity.map(a => `
    <div class="activity-item">
      <div class="activity-symbol ${a.type}">${a.type === 'entry' ? '↓' : '↑'}</div>
      <div class="activity-copy"><strong>${a.message}</strong><small>Parking slot ${a.slotId}</small></div>
      <span class="activity-time">${a.time}</span>
    </div>`).join('');
}
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $('toast').classList.remove('show'), 2600);
}
function setConnection(connected, message = '') {
  $('connectionText').textContent = connected ? 'ARDUINO CONNECTED' : 'DISCONNECTED';
  $('connectionDot').classList.toggle('demo', !connected);
  $('sidebarDot').classList.toggle('demo', !connected);
  $('sidebarConnection').textContent = connected ? 'Arduino connected' : 'Not connected';
  $('sidebarMessage').textContent = connected ? 'Receiving live parking updates through USB serial.' : 'Connect your Arduino Uno using USB to receive live parking updates.';
  $('connectButton').textContent = connected ? 'Disconnect' : 'Connect Arduino';
  $('connectButton').classList.toggle('disconnect', connected);
  $('demoNote').textContent = connected ? 'Demo controls disabled while hardware is connected.' : 'Preview mode is available while disconnected.';
  $('simulateEntry').disabled = connected;
  $('simulateExit').disabled = connected;
  $('simulateEntry').style.opacity = connected ? '.4' : '1';
  $('simulateExit').style.opacity = connected ? '.4' : '1';
  if (message) toast(message);
}
function setGate(open) {
  gateOpen = open;
  document.querySelector('.gate-visual').classList.toggle('is-open', open);
  $('gateStatus').textContent = open ? 'OPEN' : 'CLOSED';
  $('gateStatus').classList.toggle('open', open);
  $('gateCaption').textContent = open ? 'Barrier is raised' : 'Barrier is down';
}
function applySlotCount(available) {
  const count = Number(available);
  if (!Number.isInteger(count) || count < 0 || count > TOTAL_SLOTS) return;
  const occupied = TOTAL_SLOTS - count;
  // The Arduino currently reports only the count, not the identity of each bay.
  // Mark the first N slots as occupied for a clear dashboard visualization.
  slots = slots.map((s, i) => ({id: i + 1, occupied: i < occupied}));
  renderAll();
}
function handleSerialLine(rawLine) {
  const line = rawLine.trim();
  if (!line) return;
  console.log('Arduino:', line);
  const parts = line.split(',');
  switch (parts[0]) {
    case 'READY':
      applySlotCount(parts[1]);
      $('slotNote').textContent = 'Arduino is ready. Live serial updates enabled.';
      break;
    case 'SLOTS':
      applySlotCount(parts[1]);
      $('slotNote').textContent = 'Slot count updated from Arduino.';
      break;
    case 'EVENT':
      if (parts[1] === 'ENTRY') addActivity('entry', parts[2] || '?', 'Vehicle entered successfully');
      if (parts[1] === 'EXIT') addActivity('exit', parts[2] || '?', 'Vehicle exited successfully');
      break;
    case 'GATE':
      if (parts[1] === 'OPEN') setGate(true);
      if (parts[1] === 'CLOSED') setGate(false);
      break;
    case 'FULL':
      toast('Parking is full. Entry blocked.');
      addActivity('entry', '—', 'Entry blocked — parking full');
      break;
    default:
      // Ignore startup text or other serial messages that do not match the protocol.
      break;
  }
}
async function connectArduino() {
  if (!('serial' in navigator)) {
    toast('Web Serial is not available. Use desktop Chrome or Edge on localhost.');
    return;
  }
  try {
    port = await navigator.serial.requestPort();
    await port.open({ baudRate: 9600 });
    setConnection(true, 'Arduino connected. Waiting for its first status message.');
    keepReading = true;
    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable).catch(() => {});
    reader = decoder.readable.getReader();
    let buffer = '';
    while (keepReading) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      lines.forEach(handleSerialLine);
    }
  } catch (error) {
    if (error.name !== 'NotFoundError') toast(`Serial connection error: ${error.message}`);
    await disconnectArduino(false);
  }
}
async function disconnectArduino(showMessage = true) {
  keepReading = false;
  try {
    if (reader) { await reader.cancel(); reader.releaseLock(); }
  } catch (_) {}
  reader = null;
  try { if (port) await port.close(); } catch (_) {}
  port = null;
  setConnection(false, showMessage ? 'Arduino disconnected.' : '');
  $('slotNote').textContent = 'Disconnected. Display is showing the last received values.';
}
async function toggleConnection() {
  if (port) await disconnectArduino();
  else connectArduino();
}
function previewEntry() {
  if (port) return;
  const free = slots.find(s => !s.occupied);
  if (!free) { toast('Parking is full.'); return; }
  free.occupied = true; renderAll();
  addActivity('entry', free.id, 'Preview: vehicle entered');
  setGate(true); setTimeout(() => setGate(false), 2200);
}
function previewExit() {
  if (port) return;
  const used = [...slots].reverse().find(s => s.occupied);
  if (!used) { toast('All parking slots are empty.'); return; }
  used.occupied = false; renderAll();
  addActivity('exit', used.id, 'Preview: vehicle exited');
  setGate(true); setTimeout(() => setGate(false), 2200);
}
$('connectButton').addEventListener('click', toggleConnection);
$('simulateEntry').addEventListener('click', previewEntry);
$('simulateExit').addEventListener('click', previewExit);
$('clearActivity').addEventListener('click', () => {
  activity = [];
  $('activityList').innerHTML = '<div class="empty-state">Activity log cleared.</div>';
});
$('currentDate').textContent = new Date().toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
navigator.serial?.addEventListener('disconnect', () => disconnectArduino());
renderAll();
setGate(false);
setConnection(false);
if (!('serial' in navigator)) {
  $('slotNote').textContent = 'Web Serial needs desktop Chrome or Edge. Open this page using localhost.';
}

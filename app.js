/* Oberfläche und Sitzungsverwaltung. Keine Netzabfragen, keine externen Dienste. */
(function () {
  'use strict';
  const net = window.ExpeditionData, core = window.ExpeditionCore;
  const $ = id => document.getElementById(id);
  function showError(error) {
    document.body.classList.remove('game-page');
    $('game').hidden = true;
    $('error').hidden = false;
    $('error-text').textContent = `Bitte die Netzdatei prüfen: ${error.message}`;
  }
  try { core.validate(net); } catch (error) { showError(error); return; }

  // Die vollständige Netzansicht wird im Schülerbetrieb weder geladen noch erzeugt.
  if (new URLSearchParams(location.search).get('lehrer') === '1') {
    document.body.classList.remove('game-page');
    $('game').hidden = true;
    $('help').hidden = true;
    const script = document.createElement('script');
    script.src = 'teacher.js';
    script.onerror = () => showError(new Error('Der Lehrermodus konnte nicht geladen werden.'));
    document.head.append(script);
    return;
  }
  let state = core.create(net), busy = false, started = false;
  const storageKey = `bahnhofs-expedition:${location.pathname}:v1`;
  const fingerprint = JSON.stringify(net);
  let storageAvailable = true;
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.network === fingerprint) {
        state = core.restore(net, saved.events);
        started = saved.started === true;
      }
    }
    sessionStorage.setItem(`${storageKey}:probe`, '1');
    sessionStorage.removeItem(`${storageKey}:probe`);
  } catch (_) {
    // Beschädigte/gesperrte Speicherung verhindert das Spielen nicht.
    state = core.create(net);
    started = false;
    storageAvailable = false;
  }
  function save() {
    try { sessionStorage.setItem(storageKey, JSON.stringify({network:fingerprint, events:state.events, started})); }
    catch (_) { storageAvailable = false; }
    document.querySelector('.session-note').textContent = storageAvailable
      ? 'Deine Expedition bleibt beim Neuladen in diesem Tab erhalten.'
      : 'Dein Browser kann den Fortschritt nicht speichern. Lass diesen Tab geöffnet.';
  }
  const goalName = net.stations[net.goal].name;
  $('goal-name').textContent = goalName;
  $('mission-title').textContent = goalName === 'Hafen' ? 'Finde deinen Weg zum Hafen.' : `Finde den Bahnhof „${goalName}“.`;
  $('intro-goal').textContent = goalName === 'Hafen' ? 'den Hafen' : `den Bahnhof „${goalName}“`;
  $('success-title').textContent = goalName === 'Hafen' ? 'Du hast den Hafen gefunden!' : `Du hast „${goalName}“ gefunden!`;
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  // Nur eine Beobachtung zeigen, niemals eine Liste oder eine fertige Route.
  // Rücksetzen ist keine Zugfahrt: Die zuletzt gefahrene Verbindung bleibt
  // bis zur nächsten Zugwahl (auch nach Neuladen) für das Arbeitsblatt sichtbar.
  function renderLastTrip() {
    const target = $('last-trip');
    const event = [...state.events].reverse().find(event => event.type === 'ride');
    if (!event) {
      target.replaceChildren(el('p', 'no-trip', 'Wähle einen Zug. Hier siehst du anschließend deine letzte Fahrt.'));
      return;
    }
    const connection = el('div', 'last-connection');
    const input = el('span', `last-input ${event.input.toLowerCase()}`);
    input.append(el('span', 'trip-arrow', '→'), el('strong', '', `Zug ${event.input}`), el('span', 'trip-arrow', '→'));
    connection.append(
      el('span', 'last-station', net.stations[event.from].name),
      input,
      el('span', 'last-station', net.stations[event.to].name)
    );
    target.replaceChildren(connection);
  }
  function render(badge) {
    const station = net.stations[state.current];
    $('station-name').textContent = station.name;
    // SVG-Inhalt stammt ausschließlich aus den festen eigenen Illustrationen.
    $('scene').innerHTML = window.ExpeditionIllustration(station.scene);
    $('arrival-badge').textContent = badge || (state.current === net.start ? 'Startbahnhof' : state.current === net.goal ? 'Zielbahnhof' : 'Aktueller Halt');
    $('station-count').textContent = state.visited.length;
    $('station-count-label').textContent = state.visited.length === 1 ? 'Bahnhof entdeckt' : 'Bahnhöfe entdeckt';
    $('ride-count').textContent = state.rides;
    $('ride-count-label').textContent = state.rides === 1 ? 'Fahrt gemacht' : 'Fahrten gemacht';
    $('goal-check').hidden = !state.completed;
    renderLastTrip();
    controls();
  }
  function controls() {
    for (const id of ['train-a', 'train-b', 'restart', 'help']) $(id).disabled = busy;
    $('return-start').disabled = busy || state.current === net.start;
  }
  async function travel(input) {
    if (busy || document.querySelector('dialog[open]')) return;
    busy = true;
    controls();
    const previous = state;
    $('travel-status').textContent = `Zug ${input} fährt los …`;
    $('scene').classList.add('departing');
    // Eingaben sind während der Fahrt gesperrt: auch schnelle Doppelklicks
    // erzeugen nur eine Fahrt. Reduzierte Bewegung wird berücksichtigt.
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280;
    await new Promise(resolve => setTimeout(resolve, delay));
    state = core.ride(net, state, input);
    const isNew = !previous.visited.includes(state.current);
    $('scene').classList.remove('departing');
    render(isNew ? 'Neu entdeckt' : undefined);
    $('scene').classList.remove('arriving');
    void $('scene').offsetWidth;
    $('scene').classList.add('arriving');
    const from = net.stations[previous.current].name, to = net.stations[state.current].name;
    $('travel-status').textContent = previous.current === state.current
      ? `Zug ${input}: ${from} → ${to}. Du bist wieder am selben Bahnhof.`
      : `Zug ${input}: ${from} → ${to}.${isNew ? ' Neuer Bahnhof entdeckt!' : ''}`;
    busy = false;
    controls();
    save();
    if (!previous.completed && state.completed) $('success-dialog').showModal();
    else $(`train-${input.toLowerCase()}`).focus({preventScroll:true});
  }
  function requestRestart() { if (!busy) $('restart-dialog').showModal(); }
  function restart() {
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    state = core.create(net);
    started = true;
    render();
    $('travel-status').textContent = 'Neue Expedition. Die Zugverbindungen sind unverändert.';
    save();
    $('train-a').focus({preventScroll:true});
  }
  $('train-a').addEventListener('click', () => travel('A'));
  $('train-b').addEventListener('click', () => travel('B'));
  $('return-start').addEventListener('click', () => {
    if (busy) return;
    state = core.reset(net, state);
    render();
    $('travel-status').textContent = 'Zurück am Start. Dies war keine Zugfahrt.';
    save();
    $('train-a').focus({preventScroll:true});
  });
  $('restart').addEventListener('click', requestRestart);
  $('success-restart').addEventListener('click', () => { $('success-dialog').close(); requestRestart(); });
  $('confirm-restart').addEventListener('click', restart);
  $('cancel-restart').addEventListener('click', () => $('restart-dialog').close());
  $('continue').addEventListener('click', () => { $('success-dialog').close(); $('train-a').focus({preventScroll:true}); });
  $('help').addEventListener('click', () => { $('intro-start').textContent = 'Weiter erkunden'; $('intro-dialog').showModal(); });
  $('intro-start').addEventListener('click', () => $('intro-dialog').close());
  $('intro-dialog').addEventListener('close', () => { started = true; save(); $('train-a').focus({preventScroll:true}); });
  render();
  save();
  if (!started) $('intro-dialog').showModal();
  else $('travel-status').textContent = 'Deine Expedition wird fortgesetzt. Wähle einen Zug.';
})();

/* Reine Spiellogik ohne DOM: lässt sich unabhängig von der Oberfläche testen. */
(function (root) {
  'use strict';
  function validate(net) {
    if (!net || !net.stations || !net.stations[net.start] || !net.stations[net.goal]) throw new Error('Start- oder Zielbahnhof fehlt.');
    const names = new Set();
    for (const [id, s] of Object.entries(net.stations)) {
      if (typeof s.name !== 'string' || !s.name.trim() || names.has(s.name)) throw new Error('Bahnhofsnamen müssen eindeutig und nicht leer sein.');
      names.add(s.name);
      for (const input of ['A', 'B']) if (!Object.hasOwn(net.stations, s[input])) throw new Error(`Ungültiges Ziel für ${s.name}, Zug ${input}.`);
      if (!id) throw new Error('Eine Bahnhof-ID ist leer.');
    }
    const seen = new Set([net.start]), queue = [net.start];
    for (let i = 0; i < queue.length; i++) for (const input of ['A', 'B']) {
      const next = net.stations[queue[i]][input];
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
    if (seen.size !== Object.keys(net.stations).length) throw new Error('Nicht alle Bahnhöfe sind vom Start erreichbar.');
    return true;
  }
  function create(net) {
    return { current: net.start, visited: [net.start], events: [], rides: 0, completed: net.start === net.goal };
  }
  function ride(net, state, input) {
    if (input !== 'A' && input !== 'B') throw new Error('Nur Zug A und Zug B sind erlaubt.');
    const to = net.stations[state.current][input];
    return {
      current: to, visited: [...new Set([...state.visited, to])], rides: state.rides + 1,
      completed: state.completed || to === net.goal,
      events: [...state.events, { type: 'ride', from: state.current, input, to }]
    };
  }
  // Rücksetzen ist eine Bedienhilfe und kein drittes Eingabesymbol.
  function reset(net, state) {
    if (state.current === net.start) return state;
    return { ...state, current: net.start, events: [...state.events, { type: 'reset', from: state.current, to: net.start }] };
  }
  function restore(net, events) {
    if (!Array.isArray(events)) throw new Error('Ungültiger Verlauf.');
    let state = create(net);
    for (const event of events) {
      if (!event || event.from !== state.current) throw new Error('Der gespeicherte Verlauf passt nicht zum Netz.');
      const next = event.type === 'ride' ? ride(net, state, event.input) : event.type === 'reset' ? reset(net, state) : null;
      if (!next || next === state || next.current !== event.to) throw new Error('Ungültiger Übergang im gespeicherten Verlauf.');
      state = next;
    }
    return state;
  }
  root.ExpeditionCore = { validate, create, ride, reset, restore };
  if (typeof module !== 'undefined') module.exports = root.ExpeditionCore;
})(typeof window === 'undefined' ? globalThis : window);

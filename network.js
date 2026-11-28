/* Hier wird das Verkehrsnetz bearbeitet. IDs sind interne Schlüssel.
 * name: sichtbarer Name; scene: Illustration (central, market, park, museum,
 * garden, bridge, harbor); A/B: IDs der Zielbahnhöfe. Keine Zufallsstrecken.
 * Nach Änderungen prüft die Anwendung das Netz automatisch beim Start. */
(function (root) {
  'use strict';
  const network = {
    start: 'hauptbahnhof',
    goal: 'hafen',
    stations: {
      hauptbahnhof: { name: 'Hauptbahnhof', scene: 'central', description: 'Unter dem großen Bahnhofsdach beginnt deine Expedition.', A: 'marktplatz', B: 'stadtpark' },
      marktplatz: { name: 'Marktplatz', scene: 'market', description: 'Bunte Marktstände und alte Häuser säumen den Bahnsteig.', A: 'museum', B: 'hauptbahnhof' },
      stadtpark: { name: 'Stadtpark', scene: 'park', description: 'Zwischen hohen Bäumen wartet ein ruhiger kleiner Bahnhof.', A: 'stadtpark', B: 'marktplatz' },
      museum: { name: 'Museum', scene: 'museum', description: 'Hinter den Säulen des Museums stecken viele Geschichten.', A: 'stadtpark', B: 'botanischer_garten' },
      botanischer_garten: { name: 'Botanischer Garten', scene: 'garden', description: 'Im gläsernen Gewächshaus wächst ein kleines Stück Dschungel.', A: 'alte_bruecke', B: 'museum' },
      alte_bruecke: { name: 'Alte Brücke', scene: 'bridge', description: 'Die alten Steinbögen spiegeln sich im ruhigen Wasser.', A: 'marktplatz', B: 'hafen' },
      hafen: { name: 'Hafen', scene: 'harbor', description: 'Möwen ziehen über die Boote. Du bist am Hafen angekommen.', A: 'botanischer_garten', B: 'hafen' }
    }
  };
  for (const station of Object.values(network.stations)) Object.freeze(station);
  Object.freeze(network.stations);
  Object.freeze(network);
  root.ExpeditionData = network;
  if (typeof module !== 'undefined') module.exports = network;
})(typeof window === 'undefined' ? globalThis : window);

/* Nur über ?lehrer=1 geladen. Kein Passwortschutz; Daten bleiben im Quellcode
 * einsehbar. Das Diagramm wird aus network.js erzeugt, nie separat gepflegt. */
(function () {
  'use strict';
  const net = window.ExpeditionData;
  const ids = Object.keys(net.stations);
  const escape = text => String(text).replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const section = document.createElement('main');
  section.className = 'teacher-mode';
  section.innerHTML = `<p class="eyebrow">NUR FÜR DIE LEHRKRAFT</p><h1>Das Verkehrsnetz der Expedition</h1><p class="teacher-warning">Diese Ansicht enthält die vollständige Lösung. Sie ist vom Schülerbetrieb getrennt, aber nicht durch ein Passwort geschützt.</p><a href="./">Zur Schüleransicht</a><p>Start: <strong>${escape(net.stations[net.start].name)}</strong> · Ziel: <strong>${escape(net.stations[net.goal].name)}</strong> · ${ids.length} Bahnhöfe. Grün: Zug A. Blau, gestrichelt: Zug B.</p><div class="teacher-diagram" role="img" aria-label="Vollständiges Zustandsübergangsdiagramm. Alle Übergänge stehen zusätzlich in der nachfolgenden Tabelle."></div>`;
  document.body.append(section);
  // Kreisförmige Anordnung skaliert auch bei hinzugefügten Zuständen.
  const cx = 470, cy = 420, radius = 295, nodeRadius = 53;
  const positions = Object.fromEntries(ids.map((id, index) => {
    const angle = -Math.PI / 2 + index * 2 * Math.PI / ids.length;
    return [id, {x:cx+radius*Math.cos(angle), y:cy+radius*Math.sin(angle), angle}];
  }));
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 840"><defs><marker id="arrow-A" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="m0 0 10 5-10 5Z" fill="#174e43"/></marker><marker id="arrow-B" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="m0 0 10 5-10 5Z" fill="#336b83"/></marker></defs>';
  const labels = [];
  const labelPositions = [];
  for (const id of ids) for (const input of ['A','B']) {
    const target = net.stations[id][input], a = positions[id], b = positions[target];
    let d, lx, ly;
    if (id === target) {
      const outward = a.angle + (input === 'A' ? -.25 : .25);
      const point = (angle, distance) => ({x:a.x+Math.cos(angle)*distance,y:a.y+Math.sin(angle)*distance});
      const p=point(outward-.55,nodeRadius), q=point(outward+.55,nodeRadius), c1=point(outward-.6,138), c2=point(outward+.6,138);
      d=`M${p.x} ${p.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${q.x} ${q.y}`;
      const label=point(outward,117);lx=label.x;ly=label.y;
    } else {
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy), ux=dx/len,uy=dy/len;
      // Richtungsabhängige Krümmung trennt Hin- und Rückwege.
      const offset=input==='A'?40:82;
      const control={x:(a.x+b.x)/2-uy*offset,y:(a.y+b.y)/2+ux*offset};
      const al=Math.hypot(control.x-a.x,control.y-a.y),bl=Math.hypot(control.x-b.x,control.y-b.y);
      const sx=a.x+(control.x-a.x)/al*nodeRadius,sy=a.y+(control.y-a.y)/al*nodeRadius;
      const ex=b.x+(control.x-b.x)/bl*(nodeRadius+5),ey=b.y+(control.y-b.y)/bl*(nodeRadius+5);
      d=`M${sx} ${sy}Q${control.x} ${control.y} ${ex} ${ey}`;
      // Beschriftungen bei 30 % der jeweiligen Kante reduzieren Kreuzungen.
      // Falls Beschriftungen zu dicht liegen, entlang derselben Kante ausweichen.
      for (const t of [.3, .65, .45, .8, .2]) {
        lx=(1-t)**2*sx+2*(1-t)*t*control.x+t*t*ex;
        ly=(1-t)**2*sy+2*(1-t)*t*control.y+t*t*ey;
        if (labelPositions.every(p => Math.hypot(p.x-lx,p.y-ly)>36)) break;
      }
    }
    labelPositions.push({x:lx,y:ly});
    const color=input==='A'?'#174e43':'#336b83';
    svg+=`<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" ${input==='B'?'stroke-dasharray="7 5"':''} marker-end="url(#arrow-${input})"/>`;
    labels.push(`<circle cx="${lx}" cy="${ly}" r="13" fill="white" stroke="${color}"/><text x="${lx}" y="${ly+5}" font-size="16" font-weight="700" text-anchor="middle" fill="${color}">${input}</text>`);
  }
  svg+=labels.join('');
  for (const id of ids) {
    const p=positions[id], name=net.stations[id].name;
    const words=name.split(' ');
    svg+=`<circle cx="${p.x}" cy="${p.y}" r="${nodeRadius}" fill="${id===net.goal?'#e9f1dc':'#f8faf5'}" stroke="#40685a" stroke-width="2"/>`;
    if(id===net.goal)svg+=`<circle cx="${p.x}" cy="${p.y}" r="${nodeRadius-6}" fill="none" stroke="#40685a" stroke-width="2"/>`;
    const lines=words.length>1?words:[name];
    svg+=`<text x="${p.x}" text-anchor="middle" font-size="${name.length>13&&words.length===1?12:14}" fill="#203d35">${lines.map((word,i)=>`<tspan x="${p.x}" y="${p.y+(i-(lines.length-1)/2)*18+5}">${escape(word)}</tspan>`).join('')}</text>`;
  }
  const start=positions[net.start];
  svg+=`<path d="M${start.x-115} ${start.y}H${start.x-nodeRadius-4}" stroke="#174e43" stroke-width="2" marker-end="url(#arrow-A)"/><text x="${start.x-115}" y="${start.y-12}" font-size="14" fill="#203d35">Start</text></svg>`;
  section.querySelector('.teacher-diagram').innerHTML=svg;
  const table=document.createElement('table');table.className='teacher-table';
  table.innerHTML='<caption>Alle Zustandsübergänge</caption><thead><tr><th scope="col">Bahnhof</th><th scope="col">Zug A</th><th scope="col">Zug B</th></tr></thead><tbody>'+ids.map(id=>`<tr><th scope="row">${escape(net.stations[id].name)}</th><td>${escape(net.stations[net.stations[id].A].name)}</td><td>${escape(net.stations[net.stations[id].B].name)}</td></tr>`).join('')+'</tbody>';
  section.append(table);
  const note=document.createElement('p');note.textContent='Der Hafen ist ein normaler Zustand mit zwei ausgehenden Übergängen. Rücksetzen ist eine Bedienhilfe und gehört nicht zum Alphabet {A, B}. Der doppelte Kreis kennzeichnet das Ziel.';section.append(note);
  const button=document.createElement('button');button.className='secondary-button';button.textContent='Lehrerübersicht drucken';button.addEventListener('click',()=>window.print());section.append(button);
})();

// El mismo motor, que después de un error busca dónde seguir.
// region: motor
function analiza(fichas) {
  const quedan = [...fichas, ['$']];
  const estados = [0];
  const valores = [];
  let dudas = 0; // cuántas fichas buenas faltan para volver a fiarse
  while (estados.length > 0) {
    const [clase, valor] = quedan[0];
    const accion = ACCIONES[estados.at(-1)][clase];
    if (accion > 0) {
      quedan.shift();
      estados.push(accion);
      valores.push(valor);
      if (clase !== 'error') dudas = Math.max(0, dudas - 1);
    } else if (accion < 0) {
      const [de, cuantas, hace] = REGLAS[-accion];
      estados.length -= cuantas;
      const suyos = valores.splice(valores.length - cuantas);
      estados.push(IR[estados.at(-1)][de]);
      valores.push(hace(suyos));
    } else if (accion === 0) return valores[0];
    else if (clase === 'error') {
      estados.pop(); // aquí no hay ninguna regla con `error`
      valores.pop();
    } else if (dudas < 3) {
      if (dudas === 0) console.log(noEsperaba(quedan[0], estados.at(-1)));
      dudas = 3;
      quedan.unshift(['error']);
    } else if (clase === '$') return;
    else console.log(`    tira «${quedan.shift()[1]}»`);
  }
}
// endregion

function noEsperaba([clase, valor], estado) {
  const que = clase === '$' ? 'el final' : `«${valor}»`;
  const valian = Object.keys(ACCIONES[estado])
    .map((f) => (f === '$' ? 'el final' : f.replaceAll("'", '')))
    .join('  ');
  return `no esperaba ${que}. Valía  ${valian}`;
}

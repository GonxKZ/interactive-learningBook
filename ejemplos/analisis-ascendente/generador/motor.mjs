// Esto se copia igual en todos los analizadores que se generan.
// region: motor
function analiza(fichas) {
  const quedan = [...fichas, ['$']];
  const estados = [0];
  const valores = [];
  for (;;) {
    const [clase, valor] = quedan[0];
    const accion = ACCIONES[estados.at(-1)][clase];
    if (accion > 0) {
      // desplaza
      quedan.shift();
      estados.push(accion);
      valores.push(valor);
    } else if (accion < 0) {
      // reduce
      const [de, cuantas, hace] = REGLAS[-accion];
      estados.length -= cuantas;
      const suyos = valores.splice(valores.length - cuantas);
      estados.push(IR[estados.at(-1)][de]);
      valores.push(hace(suyos));
    } else if (accion === 0)
      return valores[0]; // acepta
    else throw new Error(noEsperaba(quedan[0], estados.at(-1)));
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

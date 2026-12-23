// node tabla.ts 'expresión'   el autómata más pequeño, como una tabla
import { determiniza, minimiza, thompson } from './automata.ts';
import { leer } from './expresion.ts';

const [expresion = ''] = process.argv.slice(2);
const { clases, tabla, finales } = minimiza(
  determiniza(thompson([['sí', leer(expresion)]])),
);

// Las letras que hacen lo mismo en todos los estados van en una columna.
const columnas = new Map<string, { rotulo: string; clase: number }>();
for (const [clase, [desde, hasta]] of clases.entries()) {
  const adonde = tabla.map((fila) => fila[clase] ?? '-').join(' ');
  if (/^[- ]+$/.test(adonde)) continue; // no llevan a ningún sitio
  const extremos = new Set(
    [desde, hasta].map((p) => String.fromCodePoint(p)),
  );
  const rotulo = [...extremos].join('-');
  const antes = columnas.get(adonde);
  if (antes === undefined) columnas.set(adonde, { rotulo, clase });
  else antes.rotulo += ` ${rotulo}`;
}
const orden = [...columnas.values()];
const largos = orden.map(({ rotulo }) => rotulo.length);
const ancho = Math.max('estado'.length, ...largos) + 3;
const pinta = (celdas: string[], final: string) =>
  console.log(`${celdas.map((c) => c.padEnd(ancho)).join('')}${final}`);
pinta(['estado', ...orden.map(({ rotulo }) => rotulo)], '¿vale?');
for (const [estado, fila] of tabla.entries())
  pinta(
    [
      String(estado),
      ...orden.map(({ clase }) => String(fila[clase] ?? '-')),
    ],
    finales[estado] === null ? 'no' : 'sí',
  );

// node casillas.ts   lo que ocupa la tabla con la que se corta L
import { determiniza, minimiza, thompson } from './automata.ts';
import { leidas } from './reglas.ts';

function mide(que: string, reglas: ReturnType<typeof leidas>) {
  const afd = minimiza(determiniza(thompson(reglas)));
  const casillas = afd.tabla.flat();
  const llenas = casillas.filter((otro) => otro !== null);
  const valen = afd.finales.filter((clase) => clase !== null);
  // Las letras de dos columnas iguales llevan siempre al mismo sitio.
  const columnas = afd.clases.map((_, i) =>
    afd.tabla.map((fila) => fila[i] ?? '-').join(' '),
  );
  console.log(`${que}`);
  console.log(`  ${afd.tabla.length} estados, y valen ${valen.length}`);
  console.log(
    `  ${afd.clases.length} clases de letras, y ${new Set(columnas).size} columnas distintas`,
  );
  console.log(`  ${casillas.length} casillas, ${llenas.length} con algo`);
}

mide('con las siete reglas', leidas());
mide(
  'sin la de las palabras reservadas',
  leidas().filter(([clase]) => clase !== 'reservada'),
);

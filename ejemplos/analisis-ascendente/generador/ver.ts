// node ver.ts reglas|estados|estado:N,N…|tabla|conflictos|cuenta x.y [metodo]
// node ver.ts traza|pila x.y metodo 'fichas separadas'
import { analiza, type Paso } from './analiza.ts';
import type { Estado } from './automata.ts';
import { ejemploDe } from './ejemplo.ts';
import { leeGramatica } from './gramatica.ts';
import {
  escribe,
  escribeRegla,
  haceTabla,
  METODOS,
  pelada,
  type Accion,
  type Metodo,
} from './tabla.ts';

const [que = '', archivo = '', cual = 'lalr', frase = ''] =
  process.argv.slice(2);
const gramatica = leeGramatica(archivo);
const NOMBRE = {
  lr0: 'LR(0)',
  slr: 'SLR(1)',
  lr1: 'LR(1)',
  lalr: 'LALR(1)',
};
const metodo: Metodo = METODOS.find((m) => m === cual) ?? 'lalr';

/** Un renglón por regla y sitio del punto, con las fichas que miran. */
function renglones({ elementos }: Estado): string[] {
  const juntos = Map.groupBy(elementos.values(), ({ regla, punto }) => {
    const partes = [...regla.partes];
    partes.splice(punto, 0, '·');
    return `${regla.de} → ${pelada(partes.join(' '))}`;
  });
  return [...juntos].map(([texto, iguales]) => {
    const miran = [...new Set(iguales.map((e) => e.mira))].sort();
    const fichas = pelada(miran.join(' '));
    return fichas ? `${texto.padEnd(20)}  mira ${fichas}` : texto;
  });
}

const enPalabras = (accion: Accion | undefined): string =>
  accion?.clase === 'reduce'
    ? `reduce ${escribeRegla(accion.regla)}`
    : (accion?.clase ?? 'error');

function cuenta(): void {
  for (const m of METODOS) {
    const { automata, conflictos } = haceTabla(gramatica, m);
    const solos = conflictos.filter((c) => c.por === 'costumbre').length;
    const resueltos = conflictos.length - solos;
    console.log(
      NOMBRE[m].padEnd(8) +
        `${String(automata.estados.length).padStart(5)} estados` +
        `${String(solos).padStart(5)} conflicto${solos === 1 ? '' : 's'}` +
        (resueltos ? `, y ${resueltos} que resuelven las fuerzas` : ''),
    );
  }
}
function reglas(): void {
  for (const regla of gramatica.reglas)
    console.log(
      `${String(regla.numero).padStart(2)}  ${escribeRegla(regla)}`,
    );
}
if (que === 'cuenta') cuenta();
else if (que === 'reglas') reglas();
else {
  const tabla = haceTabla(gramatica, metodo);
  const { estados, conjuntos } = tabla.automata;

  const estado = (n: number, conPasos: boolean) => {
    const este = estados[n];
    if (!este) return;
    renglones(este).forEach((texto, i) =>
      console.log((i === 0 ? String(n) : '').padEnd(4) + texto),
    );
    const pasos = [...este.pasos].map(([s, a]) => `${pelada(s)} ${a}`);
    if (conPasos && pasos.length > 0)
      console.log(`    con ${pasos.join(', ')}`);
  };

  const casillas = () => {
    const usados = gramatica.reglas.flatMap((r) => r.partes);
    const [nombres = [], fichas = []] = [true, false].map((es) =>
      [...new Set(usados)].filter((s) => conjuntos.nombres.has(s) === es),
    );
    fichas.push('$');
    const fila = (titulo: string, celdas: string[]) =>
      console.log(
        [titulo, ...celdas]
          .map((c) => c.padEnd(8))
          .join('')
          .trimEnd(),
      );
    fila('estado', [...fichas, ...nombres].map(pelada));
    estados.forEach(({ pasos }, n) => {
      const accion = (f: string) => tabla.acciones[n]?.get(f);
      fila(String(n), [
        ...fichas.map((f) => (accion(f) ? escribe(accion(f)) : '')),
        ...nombres.map((s) => String(pasos.get(s) ?? '')),
      ]);
    });
  };

  const conflictos = () => {
    console.log(`${NOMBRE[metodo]}, ${estados.length} estados`);
    const parecidos = Map.groupBy(
      tabla.conflictos,
      (c) => `${c.estado} ${c.entre.map(escribe).join(' ')}`,
    );
    for (const iguales of parecidos.values())
      for (const uno of iguales.slice(0, 1)) {
        const fichas = iguales.map((c) => c.ficha).join(' ');
        console.log(`\nestado ${uno.estado}, con ${fichas}`);
        const este = estados[uno.estado];
        for (const r of este ? renglones(este) : [])
          console.log(`    ${r}`);
        for (const accion of uno.entre)
          console.log(
            `  ${escribe(accion).padEnd(6)}${enPalabras(accion)}`,
          );
        console.log(`  queda ${escribe(uno.queda)}, por ${uno.por}`);
        const ejemplo = pelada(ejemploDe(tabla, uno).join(' '));
        console.log(`  por ejemplo  ${ejemplo} · ${uno.ficha}`);
      }
    console.log(`\nconflictos: ${tabla.conflictos.length}`);
  };

  const traza = () => {
    const usadas = new Set(gramatica.reglas.flatMap((r) => r.partes));
    const fichas = frase
      .split(' ')
      .map((f) => (usadas.has(`'${f}'`) ? `'${f}'` : f));
    const filas: [string, string, string][] = [];
    const apunta = ({ simbolos, estados, quedan, accion }: Paso) => {
      const pila = simbolos.map(pelada);
      const suyos = pila.map((s, i) => `${s} ${estados[i + 1]}`);
      const a = accion?.clase === 'desplaza' ? ` y va al ${accion.a}` : '';
      filas.push(
        que === 'pila'
          ? [pila.join(' '), pelada(quedan.join(' ')), enPalabras(accion)]
          : [
              ['0', ...suyos].join('  '),
              pelada(quedan.join(' ')),
              enPalabras(accion) + a,
            ],
      );
    };
    if (analiza(tabla, fichas, apunta) === null) process.exitCode = 1;
    const ancho = (n: 0 | 1) => Math.max(...filas.map((f) => f[n].length));
    for (const [pila, quedan, hace] of filas)
      console.log(
        `${pila.padEnd(ancho(0))}   ${quedan.padEnd(ancho(1))}   ${hace}`,
      );
  };

  if (que === 'estados') estados.forEach((_, n) => estado(n, true));
  else if (que.startsWith('estado:'))
    for (const n of que.slice(7).split(',')) estado(Number(n), false);
  else if (que === 'tabla') casillas();
  else if (que === 'conflictos') conflictos();
  else traza();
}

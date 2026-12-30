// node pasos.ts 'expresión' [nombre=valor …]        paso a paso, una expresión
// node pasos.ts --programa 'sentencias' | algo.l    paso a paso, un programa
import type { Nodo } from './arbol.ts';
import { leeExpresion, leeSentencias } from './lee.ts';
import { empieza, modo, paso, pasoDe, type Estado } from './pequeno.ts';
import { comoSentencia, comoTexto } from './texto.ts';
import { esValor } from './valores.ts';

const opciones = process.argv.slice(2).filter((a) => a.startsWith('--'));
const [que = '', ...datos] = process.argv
  .slice(2)
  .filter((a) => !a.startsWith('--'));
modo.unaTabla = opciones.includes('--una-tabla');
const ancho = Number(
  opciones.find((o) => /^--\d/u.test(o))?.slice(2) ?? 34,
);
const conCeldas = opciones.includes('--celdas');

function tabla({ entorno, almacen }: Estado): string {
  const lista = [...entorno].map(
    ([n, c]) => `${n}: ${almacen.get(c)?.texto}`,
  );
  if (!conCeldas) return `{${lista.join(', ')}}`;
  const nombres = [...entorno].map(([n, c]) => `${n}→${c}`).join(' ');
  const celdas = [...almacen]
    .map(([c, v]) => `${c}: ${v.texto}`)
    .join('  ');
  return `${nombres.padEnd(8)}${celdas}`;
}

if (opciones.includes('--programa')) programa(empieza(leeSentencias(que)));
else expresion(leeExpresion(que), empieza([]));

function expresion(e: Nodo, estado: Estado): void {
  datos.forEach((dato, i) => {
    const [nombre = '', valor = ''] = dato.split('=');
    estado.entorno.set(nombre, i);
    estado.almacen.set(i, leeExpresion(valor));
  });
  let ahora = e;
  console.log(`  ${comoTexto(ahora)}`);
  while (!esValor(ahora)) {
    const dado = pasoDe(ahora, estado);
    if (dado === undefined)
      return console.log('  atascado: no hay ninguna regla');
    if ('fallo' in dado) return console.log(`→ ${dado.fallo}`);
    ahora = dado.e;
    console.log(`→ ${comoTexto(ahora).padEnd(ancho)}${dado.regla}`);
  }
}

function programa(estado: Estado): void {
  const escribe = (regla: string) => {
    const [s] = estado.resto;
    const texto = s === undefined ? '(nada)' : comoSentencia(s);
    const cabe = texto.length <= ancho - 2;
    const corto = cabe ? texto : `${texto.slice(0, ancho - 3)}…`;
    console.log(
      `${regla.padEnd(17)}${corto.padEnd(ancho)}${tabla(estado)}`.trimEnd(),
    );
  };
  escribe('');
  while (estado.resto.length > 0) {
    const dado = paso(estado);
    if (dado === undefined)
      return console.log('atascado: no hay ninguna regla');
    if (dado.fallo !== undefined) return console.log(dado.fallo);
    escribe(dado.regla);
  }
  if (estado.salida.length > 0)
    console.log(`\nescribe: ${estado.salida.join(' ')}`);
}

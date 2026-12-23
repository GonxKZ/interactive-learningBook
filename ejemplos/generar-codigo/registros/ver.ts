// node ver.ts <qué> <archivo.ir> [registros]
import { readFileSync } from 'node:fs';
import { barrido, intervalosDe } from './barrido.ts';
import { elige, simplifica } from './colorea.ts';
import { escribirInstruccion, leer } from './ir.ts';
import { asigna, usosDe } from './derrama.ts';
import { reparte, type Metodo } from './fusiona.ts';
import { interferencias, lineasDe } from './vivos.ts';

const [que = '', archivo = '', cuantos = '2'] = process.argv.slice(2);
const k = Number(cuantos);
const funcion = leer(readFileSync(archivo, 'utf8'));
const lineas = lineasDe(funcion);
const usos = usosDe(funcion);
const lista = (nombres: Iterable<string>): string =>
  [...nombres].join(' ');
const sitioDe = (sitio: number | 'pila'): string =>
  sitio === 'pila' ? 'pila' : `r${sitio}`;
const enSuSitio = (sitios: Map<string, number | 'pila'>): string =>
  [...sitios]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([nombre, sitio]) => `${nombre}: ${sitioDe(sitio)}`)
    .join('  ');

if (que === 'vivos')
  for (const { instruccion, antes } of lineas)
    console.log(
      escribirInstruccion(instruccion).padEnd(28),
      lista([...antes].toSorted()),
    );
if (que === 'grafo')
  for (const [nombre, vecinos] of interferencias(funcion))
    console.log(nombre.padEnd(5), lista([...vecinos].toSorted()));
if (que === 'colorea') {
  const grafo = interferencias(funcion);
  const apartados = simplifica(grafo, k, usos);
  for (const { nombre, dudoso } of apartados)
    console.log(
      `fuera ${nombre}${dudoso ? ', con demasiados vecinos' : ''}`,
    );
  console.log(enSuSitio(elige(grafo, k, apartados)));
}
if (que === 'entero' || que === 'huecos') {
  const intervalos = intervalosDe(funcion, que === 'huecos');
  const sitios = barrido(intervalos, k);
  for (const { nombre, tramos } of intervalos) {
    const vive = (n: number): boolean =>
      tramos.some(({ desde, hasta }) => desde <= n && n <= hasta);
    const raya = [...Array(2 * lineas.length).keys()].map((n) =>
      vive(n + 1) ? '=' : '.',
    );
    const sitio = sitioDe(sitios.get(nombre) ?? 'pila');
    console.log(nombre.padEnd(5), raya.join(''), sitio);
  }
}
if (que === 'derrama') {
  const asignada = asigna(funcion, k);
  console.log(`a la pila: ${lista(asignada.derramados)}`);
  for (const { nombre, instrucciones } of asignada.funcion.bloques) {
    console.log(`${nombre}:`);
    for (const i of instrucciones)
      console.log(`  ${escribirInstruccion(i)}`);
  }
}
const METODOS: Record<string, Metodo> = {
  imprudente: 'imprudente',
  prudente: 'prudente',
  iterada: 'iterada',
};
const metodo = METODOS[que];
if (metodo !== undefined) {
  const copias = lineas.flatMap(({ instruccion: i }) =>
    i.operacion === 'copia'
      ? [[i.destino ?? '', i.operandos[0] ?? ''] as const]
      : [],
  );
  const grafo = interferencias(funcion);
  const { pasos, sitios } = reparte(grafo, copias, k, metodo);
  for (const paso of pasos) console.log(paso);
  console.log(enSuSitio(sitios));
}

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
const lista = (nombres: Iterable<string>): string => [...nombres].join(' ');

if (que === 'vivos')
  for (const { instruccion, antes } of lineas)
    console.log(escribirInstruccion(instruccion).padEnd(28), lista(antes));
if (que === 'grafo')
  for (const [nombre, vecinos] of interferencias(funcion))
    console.log(nombre.padEnd(6), lista(vecinos));
if (que === 'colorea') {
  const grafo = interferencias(funcion);
  const pila = simplifica(grafo, k, usos);
  for (const { nombre, dudoso } of pila)
    console.log(`fuera ${nombre}${dudoso ? ', aunque tiene demasiados vecinos' : ''}`);
  for (const [nombre, color] of elige(grafo, k, pila))
    console.log(`${nombre} → ${color}`);
}
if (que === 'barrido' || que === 'huecos') {
  const intervalos = intervalosDe(funcion, que === 'huecos');
  for (const { nombre, tramos } of intervalos)
    console.log(nombre.padEnd(6), tramos.map((t) => `${t.desde}-${t.hasta}`).join('  '));
  for (const [nombre, sitio] of barrido(intervalos, k))
    console.log(`${nombre} → ${sitio}`);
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
  const deCada = [...sitios].map(([n, sitio]) => `${n} → ${sitio}`);
  console.log(deCada.join('  '));
}

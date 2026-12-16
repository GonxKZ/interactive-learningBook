/** Un libro pequeño con lo justo para probar el orden de los resultados, con títulos reales. */
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Nombrado } from '../nombrados.ts';

export function nombrado(elemento: Elemento, titulo: string, resto: Partial<Nombrado> = {}): Nombrado {
  return { elemento, titulo, contexto: '', alias: [], datos: [], explica: [], ...resto };
}

export const LIBRO: readonly Nombrado[] = [
  nombrado('termino:tlb', 'TLB', {
    contexto: 'Término, en inglés translation lookaside buffer',
    alias: ['translation lookaside buffer'],
  }),
  nombrado('termino:invalidacion-de-tlb', 'invalidación de TLB', { alias: ['TLB shootdown'] }),
  nombrado('capitulo:tlb', 'Una caché para las traducciones', {
    contexto: 'Capítulo 2·8',
    alias: ['2·8'],
    explica: ['termino:tlb', 'termino:invalidacion-de-tlb'],
  }),
  nombrado('capitulo:medir-la-memoria', 'Medir la TLB y lo demás', { alias: ['2·12'] }),
  nombrado('lamina:lam-tlb', 'La TLB por dentro', { contexto: 'Lámina' }),
  nombrado('seccion:tlb#cuando-no-esta', 'Cuando no está', {
    contexto: '2·8 Una caché para las traducciones',
  }),
  nombrado('termino:tabla-virtual', 'tabla virtual', { alias: ['virtual table'] }),
  nombrado('pieza:lam-objeto#vptr', 'Puntero a la tabla virtual', { alias: ['vptr'] }),
  nombrado('termino:comparticion-falsa', 'compartición falsa', { alias: ['false sharing'] }),
  nombrado('termino:linea-de-cache', 'línea de caché', { alias: ['cache line'] }),
  nombrado('capitulo:cache', 'El muro de memoria', { explica: ['termino:linea-de-cache'] }),
  nombrado('termino:memoria-virtual', 'memoria virtual', { alias: ['virtual memory'] }),
  nombrado('capitulo:memoria-virtual', 'Un espacio de direcciones para cada uno', {
    explica: ['termino:memoria-virtual'],
  }),
  nombrado('capitulo:virtualizacion', 'Máquinas virtuales y contenedores'),
  nombrado('seccion:punteros#punteros-en-c', 'Punteros en C', { contexto: '3·4 Punteros' }),
  nombrado('termino:pila', 'pila', { alias: ['stack'] }),
  nombrado('lamina:lam-swisstable', 'Por dentro de una SwissTable', { contexto: 'Lámina' }),
  nombrado('termino:fila', 'fila', { alias: ['row'] }),
  nombrado(
    'recurso:lamport-1978-time-clocks',
    'Time, Clocks, and the Ordering of Events in a Distributed System',
    {
      contexto: 'Leslie Lamport, 1978',
      datos: ['Leslie Lamport', '1978'],
    },
  ),
  nombrado('recurso:drepper-2007-memory', 'What Every Programmer Should Know About Memory', {
    contexto: 'Ulrich Drepper, 2007',
    datos: ['Ulrich Drepper', '2007'],
  }),
  nombrado('hito:ms-1968-denning-working-set', 'Modelo Working Set y comprensión del thrashing', {
    contexto: 'Historia, 1968',
    datos: ['1968'],
  }),
  nombrado(
    'hito:ms-1967-tomasulo-ooo',
    'Algoritmo de Tomasulo: renombrado de registros y ejecución fuera de orden',
    {
      contexto: 'Historia, 1967',
      datos: ['1967'],
    },
  ),
  nombrado(
    'recurso:tomasulo-1967-multiple-arithmetic-units',
    'An Efficient Algorithm for Exploiting Multiple Arithmetic Units',
    {
      contexto: 'Robert M. Tomasulo, 1967',
      datos: ['Robert M. Tomasulo', '1967'],
    },
  ),
  nombrado('mito:8', 'La memoria virtual es lo mismo que el espacio de intercambio', { alias: ['Mito 8'] }),
];

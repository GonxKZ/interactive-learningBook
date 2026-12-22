/**
 * Contrasta el vector y la lista de la mesa con los de la biblioteca de GCC, grabados con lackey, y guarda en
 * `resultados.json` la huella de cada caso.
 *
 *   node pruebas/lab08/secuencias/generar.ts [casos]
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE } from '#dominio/laboratorios/lab08/comun/asignador.ts';
import { CRECIMIENTOS, OBJETO, ordenDeCreacion } from '#dominio/laboratorios/lab08/secuencias/modelo.ts';
import type { Operacion } from '#dominio/laboratorios/lab08/secuencias/modelo.ts';
import { cerrarContraste } from '../comun/contraste.ts';
import type { AccesoRelativo, OperacionObservada } from '../comun/huella.ts';
import { grabar } from '../comun/lackey.ts';
import type { AccesoGrabado } from '../comun/lackey.ts';
import { SEMILLA, generarCasos } from './casos.ts';
import type { Caso } from './casos.ts';
import { observarMotor, resumirCopia } from './observar.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const casos = generarCasos(Number(process.argv[2] ?? 1000));
const TIPOS = ['anadir', 'meter', 'meter-aqui', 'quitar', 'recorrer', 'apuntar', 'seguir'] as const;
const BYTES_DEL_OBJETO = 24;
/** El montón no llega a ocupar tanto en ningún caso, y la pila está mucho más arriba. */
const MONTON = 1024 * 1024;

const numeroDe = (operacion: Operacion): number => {
  if (operacion.tipo === 'anadir') return operacion.cuantos;
  return 'posicion' in operacion ? operacion.posicion : 0;
};

function cabecera(lista: readonly Caso[]): string {
  let primera = 0;
  let primerValor = 0;
  const filas = lista.map(({ forma, operaciones }) => {
    const { estrategia, crecimiento, reserva, barajada, inicial } = forma;
    const fila = [
      estrategia === 'lista' ? 1 : 0,
      CRECIMIENTOS.indexOf(crecimiento),
      barajada,
      reserva,
      primerValor,
      inicial.length,
      primera,
      operaciones.length,
    ];
    primera += operaciones.length;
    primerValor += inicial.length;
    return `{${fila.join(', ')}}`;
  });
  const operaciones = lista
    .flatMap((caso) => caso.operaciones)
    .map((una) => `{${[TIPOS.indexOf(una.tipo), 'valor' in una ? una.valor : 0, numeroDe(una)].join(', ')}}`);
  return [
    `static const Caso CASOS[] = {${filas.join(',')}};`,
    `static const long VALORES[] = {${lista.flatMap(({ forma }) => forma.inicial).join(',')}};`,
    `static const long CREACION[] = {${lista.flatMap(({ forma }) => ordenDeCreacion(forma)).join(',')}};`,
    `static const Operacion OPERACIONES[] = {${operaciones.join(',')}};`,
  ].join('\n');
}

const { operaciones, salida, simbolos } = await grabar({
  fuente: join(CARPETA, 'programa.cpp'),
  generados: { 'casos.hpp': cabecera(casos) },
  simbolos: ['_ZL6vector', '_ZL4otro', '_ZL5lista', 'copia_empieza', 'copia_acaba'],
  opciones: ['-Wl,--wrap=memmove,--wrap=memcpy'],
});
const lineas = salida.trimEnd().split('\n');
const direccionDe = (simbolo: string): number => simbolos[simbolo] ?? 0;
const [EMPIEZA, ACABA] = [direccionDe('copia_empieza'), direccionDe('copia_acaba')];

/** Los accesos de una operación con las direcciones del motor. Fuera queda lo que no es de la estructura. */
function traducir(
  grabados: readonly AccesoGrabado[],
  objeto: number,
  monton: number,
): readonly AccesoRelativo[] {
  const vistos: AccesoRelativo[] = [];
  let copia: AccesoRelativo[] | null = null;
  for (const { tipo, direccion, bytes } of grabados) {
    if (direccion === EMPIEZA) copia = [];
    else if (direccion === ACABA) {
      vistos.push(...resumirCopia(copia ?? []));
      copia = null;
    } else {
      const enElObjeto = direccion - objeto;
      const enElMonton = direccion - monton;
      const desplazamiento =
        enElObjeto >= 0 && enElObjeto < BYTES_DEL_OBJETO
          ? OBJETO + enElObjeto
          : enElMonton >= 0 && enElMonton < MONTON
            ? BASE + enElMonton
            : null;
      if (desplazamiento !== null) (copia ?? vistos).push({ tipo, desplazamiento, bytes });
    }
  }
  return vistos;
}

let siguiente = 0;
const programa = casos.map(({ forma, operaciones: suyas }, caso) => {
  const [monton = '0', ...resultados] = (lineas[caso] ?? '').split(' ');
  const objeto = direccionDe(
    forma.estrategia === 'lista' ? '_ZL5lista' : forma.crecimiento === 'doble' ? '_ZL6vector' : '_ZL4otro',
  );
  return suyas.map(({ tipo }, orden): OperacionObservada => {
    const accesos = traducir(operaciones[siguiente] ?? [], objeto, Number.parseInt(monton, 16));
    siguiente += 1;
    return {
      accesos,
      resultado: tipo === 'recorrer' || tipo === 'seguir' ? (resultados[orden] ?? '') : 'nada',
    };
  });
});

cerrarContraste({
  carpeta: CARPETA,
  semilla: SEMILLA,
  motor: casos.map(observarMotor),
  programa,
  contar: (caso, orden) => {
    const { forma, operaciones: suyas } = casos[caso] ?? {};
    return `${JSON.stringify({ ...forma, inicial: forma?.inicial.length })} ${JSON.stringify(suyas?.[orden])}`;
  },
});

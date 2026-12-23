/** Qué piezas son distintas después de un paso, aunque ningún suceso hable de ellas. */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import { ponerEnFilaLoGuardado } from './historia.ts';
import { contenido, nodoEn, quienImpide } from './maquina.ts';
import { idDeHilo, idDeNodo } from './textos.ts';
import type { Direccion, Estado, Hilo, Puntero } from './tipos.ts';

const REGISTROS = ['nuevo', 'viejo', 'final', 'siguiente'] as const;

const mismas = (unas: readonly unknown[], otras: readonly unknown[]): boolean =>
  unas.length === otras.length && unas.every((una, orden) => una === otras[orden]);
const nodo = (puntero: Puntero | undefined): readonly IdPieza[] =>
  puntero === undefined || puntero.a === null ? [] : [idDeNodo(puntero.a)];

/** Las del hilo y, si ha cambiado un puntero suyo, los nodos a los que iba y va: cada uno dice quién lo mira. */
function deUnHilo(id: IdPieza, antes: Hilo, ahora: Hilo): readonly IdPieza[] {
  if (antes === ahora) return [];
  return [
    id,
    ...ahora.historia.flatMap((anotada, orden) =>
      anotada === antes.historia[orden] ? [] : [`${id}/operacion-${orden + 1}`],
    ),
    ...REGISTROS.flatMap((registro) => {
      const [era, es] = [antes.registros[registro], ahora.registros[registro]];
      return era === es ? [] : [`${id}/registro-${registro}`, ...nodo(era), ...nodo(es)];
    }),
    ...(mismas(antes.peligros, ahora.peligros) ? [] : [`${id}/peligro`]),
    ...(mismas(antes.cajon, ahora.cajon) ? [] : [`${id}/cajon`]),
  ];
}

/** Un registro que apunta a un nodo liberado, o que ya es otro, lo dice. */
const registrosQueApuntan = ({ marcha }: Estado, direccion: Direccion): readonly IdPieza[] =>
  marcha.flatMap(({ registros }, orden) =>
    REGISTROS.filter((registro) => registros[registro]?.a === direccion).map(
      (registro) => `${idDeHilo(orden + 1)}/registro-${registro}`,
    ),
  );

/** Los punteros de peligro, la cabeza y el final solo dicen de su nodo si está liberado. */
const losQueSabenSiEstaLibre = (
  { marcha, cabeza, final }: Estado,
  direccion: Direccion,
): readonly IdPieza[] => [
  ...marcha.flatMap(({ peligros }, orden) => {
    const id = idDeHilo(orden + 1);
    return peligros.includes(direccion) ? [id, `${id}/peligro`] : [];
  }),
  ...(cabeza.a === direccion ? ['cabeza'] : []),
  ...(final.a === direccion ? ['final'] : []),
];

const haAcabadoAlguna = (antes: Estado, ahora: Estado): boolean =>
  ahora.marcha.some(({ acabadas }, orden) => acabadas !== antes.marcha[orden]?.acabadas);

/** Quién va detrás de quién en la fila. */
const enFila = (estado: Estado): string | undefined =>
  ponerEnFilaLoGuardado(estado)
    ?.map(({ hilo, numero }) => `${hilo}.${numero}`)
    .join(' ');

const esperas = (estado: Estado): string =>
  estado.retirados
    .map((retirado) => `${retirado.direccion}: ${quienImpide(estado, retirado).join(' ')}`)
    .join(', ');

export function loQueCambia(antes: Estado, ahora: Estado): readonly IdPieza[] {
  const nodos = ahora.nodos.filter((uno) => !antes.nodos.includes(uno));
  const roto = ahora.rotura !== antes.rotura;
  return [
    ...new Set([
      ...ahora.marcha.flatMap((suyo, orden) =>
        deUnHilo(idDeHilo(orden + 1), antes.marcha[orden] ?? suyo, suyo),
      ),
      ...(roto && ahora.rotura !== null ? [idDeHilo(ahora.rotura.hilo)] : []),
      ...nodos.flatMap(({ direccion, estado }) => {
        const estaba = nodoEn(antes.nodos, direccion)?.estado;
        const cambia = (estado === 'libre') !== (estaba === 'libre');
        return [
          idDeNodo(direccion),
          ...registrosQueApuntan(ahora, direccion),
          ...(cambia ? losQueSabenSiEstaLibre(ahora, direccion) : []),
        ];
      }),
      ...(ahora.cabeza === antes.cabeza && mismas(contenido(antes), contenido(ahora)) ? [] : ['cabeza']),
      ...(ahora.final === antes.final ? [] : ['final']),
      ...(esperas(antes) === esperas(ahora) ? [] : ['retirados']),
      ...(ahora.epoca === antes.epoca ? [] : ['epoca']),
      ...(roto || haAcabadoAlguna(antes, ahora) || enFila(antes) !== enFila(ahora) ? ['fila'] : []),
    ]),
  ];
}

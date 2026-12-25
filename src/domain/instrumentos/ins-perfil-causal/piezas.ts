import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { acabada, libreEn, momento, parado, pausas, sinPausas, trabajado, tramosDe } from './estado.ts';
import type { Estado, Hilo, Nombre } from './estado.ts';

const ID = { A: 'hilo-a', B: 'hilo-b', C: 'hilo-c' } as const satisfies Record<Nombre, IdPieza>;

export const piezas = ({ hilos }: Estado): readonly IdPieza[] => [
  ...hilos.map(({ nombre }): IdPieza => ID[nombre]),
  'pausas',
  'ronda',
  'perfil',
];

/** Los trozos que aún no ha empezado, y lo que tardará cada uno. */
function loQueLeQueda(hilo: Hilo): string {
  const { trozos, dura } = hilo;
  const quedan = trozos - tramosDe(hilo, 'trabaja').length;
  if (quedan === 0) return '';
  return quedan === 1 ? `; le queda 1 trozo de ${dura} ms` : `; le quedan ${quedan} trozos de ${dura} ms`;
}

function elHilo(estado: Estado, hilo: Hilo): PiezaViva {
  const { acabado, dura, nombre, trozos } = hilo;
  const quieto = parado(hilo);
  const llevado = `${trabajado(hilo)} ms de trabajo${quieto > 0 ? ` y ${quieto} parado` : ''}`;
  const perdona = estado.perdon?.a === nombre ? ` De cada trozo se le perdonan ${estado.perdon.ms} ms.` : '';
  return {
    id: ID[nombre],
    padre: null,
    nombre: `El hilo ${nombre}`,
    valor: acabado ? `${llevado}; ha acabado en el ms ${libreEn(hilo)}` : `${llevado}${loQueLeQueda(hilo)}`,
    explicacion: `En cada ronda ejecuta ${trozos} ${trozos === 1 ? 'trozo' : 'trozos'} de ${dura} ms.${perdona}`,
    partes: [],
    relaciones: [
      { tipo: 'espera', hacia: 'ronda', explicacion: 'No empieza otra hasta que acaban todos.' },
      ...(perdona === ''
        ? []
        : [
            {
              tipo: 'controla',
              hacia: 'pausas',
              explicacion: 'Cada trozo que acaba hace que se paren los demás.',
            } as const,
          ]),
    ],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const hilo = estado.hilos.find(({ nombre }) => ID[nombre] === id);
  if (hilo !== undefined) return elHilo(estado, hilo);
  if (id === 'pausas')
    return {
      id,
      padre: null,
      nombre: 'Las pausas',
      valor: `${pausas(estado)} ms`,
      explicacion:
        estado.perdon === null
          ? 'En esta ronda no se perdona tiempo a nadie, y nadie se para.'
          : `Lo que se le ha perdonado al hilo ${estado.perdon.a}. Al final se descuenta de lo que haya durado la ronda.`,
      partes: [],
      relaciones: [{ tipo: 'controla', hacia: 'ronda', explicacion: 'La alargan, y luego se le restan.' }],
    };
  if (id === 'ronda') {
    const fin = acabada(estado);
    const total = pausas(estado);
    return {
      id,
      padre: null,
      nombre: 'La ronda',
      valor: fin
        ? `${momento(estado)} ms${total > 0 ? `, y ${sinPausas(estado)} sin las pausas` : ''}`
        : `contada hasta el ms ${momento(estado)}`,
      explicacion: 'Dura lo que tarda el último hilo en acabar.',
      partes: [],
      relaciones: [],
    };
  }
  if (id === 'perfil') {
    const total = estado.hilos.reduce((cuanto, uno) => cuanto + trabajado(uno), 0);
    const cifras = estado.hilos.map((uno) => ({
      nombre: uno.nombre,
      valor: `${total === 0 ? 0 : Math.round((100 * trabajado(uno)) / total)} %`,
      categoria: 'ilustracion' as const,
    }));
    return {
      id,
      padre: null,
      nombre: 'Lo que diría un perfil por muestreo',
      valor:
        total === 0 ? 'todavía nada' : cifras.map(({ nombre, valor }) => `${nombre}, ${valor}`).join('; '),
      cifras: total === 0 ? [] : cifras,
      explicacion:
        'La parte del tiempo de procesador que se ha llevado la función de cada hilo. Los ratos en que un hilo está parado o esperando no cuentan.',
      partes: [],
      relaciones: [],
      termino: 'perfil-por-muestreo',
    };
  }
  return null;
}

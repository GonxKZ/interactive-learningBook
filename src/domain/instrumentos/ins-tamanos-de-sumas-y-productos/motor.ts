/** Colocar en la memoria las partes de un tipo, una a una, y ver cuánto acaba midiendo. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { alineacionDe, disposicionDe, MIDE, partesDe, tamanoDe } from './disposicion.ts';
import type { Accion, Configuracion, Estado, Suceso, Trozo } from './estado.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { narrar } from './textos.ts';

const DESCRIBE: Readonly<Record<Exclude<Trozo['clase'], 'parte'>, string>> = {
  indice: 'Se pone el índice',
  bandera: 'Se pone el byte que dice si hay algo',
  final: 'Se rellena el final',
};

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tamanos-de-sumas-y-productos',
  iniciar: ({ forma, partes, escala }) => ({ forma, partes, escala, puestos: 0 }),
  reducir: (estado) => {
    const trozo = disposicionDe(estado)[estado.puestos];
    if (trozo === undefined) return { estado, sucesos: [{ tipo: 'acabado' }] };
    return {
      estado: { ...estado, puestos: estado.puestos + 1 },
      sucesos: [{ tipo: 'puesto', trozo, forma: estado.forma, primero: estado.puestos === 0 }],
    };
  },
  siguiente: (estado) => (estado.puestos < disposicionDe(estado).length ? { tipo: 'poner' } : null),
  describir: (_, estado) => {
    const trozo = disposicionDe(estado)[estado.puestos];
    if (trozo === undefined) return 'Ya está todo puesto';
    return trozo.clase === 'parte' ? `Se pone el \`${trozo.tipo}\`` : DESCRIBE[trozo.clase];
  },
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'cada parte empieza en un múltiplo de su alineación',
      seCumple: (estado) =>
        disposicionDe(estado).every(
          (trozo) => trozo.clase !== 'parte' || trozo.desde % MIDE[trozo.tipo].alineacion === 0,
        ),
    },
    {
      nombre: 'el total es múltiplo de la alineación y cabe todo',
      seCumple: (estado) =>
        tamanoDe(estado) % alineacionDe(estado) === 0 &&
        disposicionDe(estado).every(({ desde, mide }) => desde + mide <= tamanoDe(estado)),
    },
    {
      nombre: 'en un producto, dos partes no comparten ningún byte',
      seCumple: (estado) => {
        const partes = disposicionDe(estado).filter(({ clase }) => clase === 'parte');
        return partes.every((una, i) =>
          partes
            .slice(i + 1)
            .every((otra) => una.desde + una.mide <= otra.desde || otra.desde + otra.mide <= una.desde),
        );
      },
      // En una suma están todas en el mismo sitio, y de eso trata.
      exigible: (estado) =>
        estado.forma === 'struct' || estado.forma === 'tuple' || partesDe(estado).length === 1,
    },
  ],
};

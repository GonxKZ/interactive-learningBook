/** Contar los valores de un tipo, de dentro afuera. En un producto se multiplica y en una suma se suma. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { leer } from './leer.ts';
import { examinar, porHacer, PRIMER_NIVEL } from './piezas.ts';
import { narrar } from './textos.ts';
import { cuantos, cuenta, enCifras, escribir, valores } from './tipos.ts';

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-contar-valores-de-un-tipo',
  iniciar: ({ texto }) => {
    const leido = leer(texto);
    // Lo que no se entiende no llega hasta aquí: el campo en el que se escribe dice qué le pasa.
    return { texto, tipo: 'tipo' in leido ? leido.tipo : { clase: 'suelto', nombre: 'bool' }, contados: 0 };
  },
  reducir: (estado) => {
    const siguiente = porHacer(estado)[estado.contados];
    if (siguiente === undefined) return { estado, sucesos: [{ tipo: 'acabado' }] };
    return {
      estado: { ...estado, contados: estado.contados + 1 },
      sucesos: [
        {
          tipo: 'contado',
          clase: siguiente.clase,
          escrito: escribir(siguiente),
          cuenta: cuenta(siguiente),
          total: enCifras(cuantos(siguiente)),
          lugar: estado.contados,
        },
      ],
    };
  },
  siguiente: (estado) => (estado.contados < porHacer(estado).length ? { tipo: 'contar' } : null),
  describir: (_, estado) => {
    const siguiente = porHacer(estado)[estado.contados];
    return siguiente === undefined ? 'Ya está todo contado' : `Se cuenta \`${escribir(siguiente)}\``;
  },
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'se cuenta el tipo que se ha escrito, y no más de lo que hay',
      seCumple: (estado) => {
        const leido = leer(estado.texto);
        return (
          'tipo' in leido &&
          escribir(leido.tipo) === escribir(estado.tipo) &&
          estado.contados >= 0 &&
          estado.contados <= porHacer(estado).length
        );
      },
    },
    {
      nombre: 'los valores que se enseñan son los que dice la cuenta, y todos distintos',
      seCumple: ({ tipo }) => {
        const todos = cuantos(tipo) <= 256n ? valores(tipo) : [];
        return (
          todos.length === 0 ||
          (BigInt(todos.length) === cuantos(tipo) && new Set(todos).size === todos.length)
        );
      },
    },
  ],
};

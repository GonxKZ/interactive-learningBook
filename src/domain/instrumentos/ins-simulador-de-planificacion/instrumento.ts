/** Un procesador, varios trabajos y ocho maneras de decidir a quién le toca. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenas.ts';
import { alternativas, avanzar, iniciar, siguiente } from './maquina.ts';
import type { Accion, Configuracion, Estado, Suceso } from './maquina.ts';
import { examinar, piezas, piezasDe } from './piezas.ts';
import { describir, enMs, narrar } from './textos.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-simulador-de-planificacion',
  iniciar,
  reducir: avanzar,
  siguiente,
  alternativas,
  describir,
  reloj: { momento: ({ ahora }) => ahora, describir: enMs },
  narrar: (suceso) => {
    const afectadas = piezasDe(suceso);
    return { texto: narrar(suceso), ...(afectadas.length === 0 ? {} : { piezas: afectadas }) };
  },
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'los ratos de unos y otros llenan el tiempo que ha pasado, sin huecos ni solapes',
      seCumple: ({ tramos, ahora }) => {
        let hasta = 0;
        for (const tramo of tramos) {
          if (tramo.desde !== hasta) return false;
          ({ hasta } = tramo);
        }
        return hasta === ahora;
      },
    },
    {
      nombre: 'cada trabajo ha corrido lo que dicen sus ratos, y nunca más de lo que necesita',
      seCumple: ({ trabajos, tramos }) =>
        trabajos.every(({ nombre, hecho, dura }) => {
          const ratos = tramos.filter(({ clase, quien }) => clase === 'corre' && quien === nombre);
          return hecho <= dura && ratos.reduce((suma, { desde, hasta }) => suma + hasta - desde, 0) === hecho;
        }),
    },
  ],
};

const ficha: FichaDeMesa = {
  id: 'ins-simulador-de-planificacion',
  titulo: 'A quién le toca',
  resumen:
    'Unos trabajos comparten un procesador y una política decide cuál corre. Se ve quién corre en cada momento, quién espera y dónde, y cuánto tarda cada uno en empezar y en acabar.',
  representa: [
    'Las políticas siguen las reglas de OSTEP: por orden de llegada, el más corto primero, al que menos le quede, por turnos, varias colas con cupo e impulso, sorteo y pasos.',
    'El planificador solo decide cuando pasa algo: alguien acaba, espera, agota su turno o llega.',
    'Un trabajo que espera al disco no puede correr aunque el procesador esté libre.',
  ],
  omite: [
    'Los trabajos dicen de antemano cuánto duran para que se pueda dibujar. Solo dos políticas lo miran, la del más corto y la del que menos le queda, y por eso ninguna de las dos se puede usar tal cual en un sistema.',
    'Hay un solo procesador, y el disco contesta a todos a la vez sin hacer cola.',
    'Cambiar de trabajo cuesta siempre lo mismo. Las cachés que se quedan frías no se cuentan.',
    'El sorteo sale de una semilla fija, para que la misma escena dé siempre el mismo resultado.',
  ],
  fuentes: [
    { recurso: '03-libro-2023-ostep-07-cpu-sched', lugar: '§7.2 a §7.8, figuras 7.1 a 7.9' },
    { recurso: '03-libro-2023-ostep-08-cpu-sched-mlfq', lugar: '§8.1 a §8.4, figuras 8.2 a 8.5' },
    { recurso: '03-libro-2023-ostep-09-cpu-sched-lottery', lugar: '§9.1, §9.4 y §9.6, figura 9.3' },
  ],
};

export const mesaDePlanificacion: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesaDePlanificacion);

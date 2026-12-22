import type { Escenario, Final } from '../../laboratorios/nucleo/motor.ts';
import { tiempo } from './textos.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const KIB = 1024;
const MIB = 1024 * KIB;

/** Lo que se paga por envío, redondeado: las copias pequeñas de `cruzar-el-bus` cuestan entre 4,2 y 6,5 µs. */
const ARRANQUE = 5_000;

/** Lo que cabe en un PCIe 4.0 de 8 carriles: con eso, calcular tarda lo mismo que copiar. */
const AL_RITMO_DEL_CABLE = 15.75;

const ESTE_ORDENADOR = { generacion: 4, carriles: 8 } as const;

const dura = ({ estado }: Final<Estado>): number => estado.momento;

const copiando = ({ ocupado }: Estado): number => ocupado.arranque + ocupado.viaje;

export const escenas: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'que-manda',
    titulo: 'Los mismos bytes, en uno o en dieciséis envíos',
    invitacion:
      'Son 64 KiB en los dos casos. Mira en cada envío cuánto se va en ponerlo en marcha y cuánto en el cable.',
    configuracion: {
      total: 64 * KIB,
      lote: 4 * KIB,
      enlace: ESTE_ORDENADOR,
      arranque: ARRANQUE,
      calculo: null,
      solapar: false,
    },
    comparar: {
      rotulos: ['De 4 KiB en 4 KiB', 'Todo de una vez'],
      configuracion: {
        total: 64 * KIB,
        lote: 64 * KIB,
        enlace: ESTE_ORDENADOR,
        arranque: ARRANQUE,
        calculo: null,
        solapar: false,
      },
    },
    horizonte: 32,
    fotogramas: [0, 1, 2, 31],
    prediccion: {
      pregunta: '¿Cuánto más tardan los dieciséis envíos pequeños que el grande?',
      opciones: ['Casi lo mismo, porque son los mismos bytes', 'El doble', 'Unas nueve veces más'],
      segun: 'las-dos-historias',
      correcta: ([muchos, uno]) => {
        const veces = dura(muchos) / dura(uno);
        if (veces < 1.5) return 0;
        return veces < 5 ? 1 : 2;
      },
      explicacion: ([muchos, uno]) =>
        `Los dieciséis tardan ${tiempo(dura(muchos))}, y el grande, ${tiempo(dura(uno))}. Los bytes pasan por el cable en ${tiempo(dura(uno) - ARRANQUE)}, vayan como vayan. Lo demás se va en poner en marcha un envío, y aquí se paga dieciséis veces.`,
    },
  },
  {
    id: 'dieciseis-u-ocho',
    titulo: 'Más carriles o carriles más rápidos',
    invitacion:
      'Una tarjeta va en una ranura PCIe 3.0 de 16 carriles, y la otra, en una PCIe 4.0 de 8. Las dos reciben 256 MiB.',
    configuracion: {
      total: 256 * MIB,
      lote: 64 * MIB,
      enlace: { generacion: 3, carriles: 16 },
      arranque: ARRANQUE,
      calculo: null,
      solapar: false,
    },
    comparar: {
      rotulos: ['PCIe 3.0 de 16 carriles', 'PCIe 4.0 de 8 carriles'],
      configuracion: {
        total: 256 * MIB,
        lote: 64 * MIB,
        enlace: ESTE_ORDENADOR,
        arranque: ARRANQUE,
        calculo: null,
        solapar: false,
      },
    },
    horizonte: 16,
    fotogramas: [0, 1, 7],
    prediccion: {
      pregunta: '¿Cuál acaba antes?',
      opciones: ['La de 16 carriles', 'La de la generación nueva', 'Las dos a la vez'],
      segun: 'las-dos-historias',
      correcta: ([ancha, nueva]) => {
        if (dura(ancha) === dura(nueva)) return 2;
        return dura(ancha) < dura(nueva) ? 0 : 1;
      },
      explicacion: ([ancha]) =>
        `Las dos tardan ${tiempo(dura(ancha))}. Cada carril de la cuarta generación lleva el doble que uno de la tercera, y hay la mitad. Por eso «PCIe 4.0» a secas no dice cuánto da.`,
    },
  },
  {
    id: 'solapar',
    titulo: 'Copiar mientras se calcula',
    invitacion:
      'Son ocho lotes, y calcular con uno lleva casi lo mismo que traerlo. Mira qué hace el cable mientras la tarjeta calcula.',
    configuracion: {
      total: 128 * MIB,
      lote: 16 * MIB,
      enlace: ESTE_ORDENADOR,
      arranque: ARRANQUE,
      calculo: AL_RITMO_DEL_CABLE,
      solapar: false,
    },
    comparar: {
      rotulos: ['Por turnos, con un búfer', 'A la vez, con dos'],
      configuracion: {
        total: 128 * MIB,
        lote: 16 * MIB,
        enlace: ESTE_ORDENADOR,
        arranque: ARRANQUE,
        calculo: AL_RITMO_DEL_CABLE,
        solapar: true,
      },
    },
    horizonte: 40,
    fotogramas: [0, 4, 8, 20],
    prediccion: {
      pregunta: '¿Cuánto tiempo se ahorra al hacer las dos cosas a la vez?',
      opciones: ['Nada', 'Algo menos de la mitad', 'La mitad justa'],
      segun: 'las-dos-historias',
      correcta: ([turnos, aLaVez]) => {
        const ahorro = 1 - dura(aLaVez) / dura(turnos);
        if (ahorro < 0.1) return 0;
        return ahorro < 0.495 ? 1 : 2;
      },
      explicacion: ([turnos, aLaVez]) =>
        `Por turnos son ${tiempo(dura(turnos))}, y a la vez, ${tiempo(dura(aLaVez))}. No llega a la mitad porque la primera copia no tiene ningún cálculo con el que solaparse, y el último cálculo no tiene ninguna copia. Con más lotes, esas dos puntas pesan menos, pero cada lote paga también su arranque.`,
    },
  },
  {
    id: 'manda-el-calculo',
    titulo: 'Un cable el doble de rápido',
    invitacion:
      'Aquí se hace mucho con cada byte, y la tarjeta calcula cuatro veces más despacio de lo que llegan los datos. Una de las dos tiene un cable con el doble de carriles.',
    configuracion: {
      total: 128 * MIB,
      lote: 16 * MIB,
      enlace: ESTE_ORDENADOR,
      arranque: ARRANQUE,
      calculo: 4,
      solapar: true,
    },
    comparar: {
      rotulos: ['Con 8 carriles', 'Con 16 carriles'],
      configuracion: {
        total: 128 * MIB,
        lote: 16 * MIB,
        enlace: { generacion: 4, carriles: 16 },
        arranque: ARRANQUE,
        calculo: 4,
        solapar: true,
      },
    },
    horizonte: 40,
    fotogramas: [0, 4, 8, 20],
    prediccion: {
      pregunta: '¿Cuánto antes acaba la que tiene el cable el doble de rápido?',
      opciones: ['En la mitad de tiempo', 'Una cuarta parte antes', 'Casi al mismo tiempo'],
      segun: 'las-dos-historias',
      correcta: ([ocho, dieciseis]) => {
        const queda = dura(dieciseis) / dura(ocho);
        if (queda < 0.6) return 0;
        return queda < 0.9 ? 1 : 2;
      },
      explicacion: ([ocho, dieciseis]) =>
        `Tardan ${tiempo(dura(ocho))} y ${tiempo(dura(dieciseis))}. Los datos ya llegaban antes de que hicieran falta. Un cable mejor solo adelanta la primera copia, porque desde entonces manda el cálculo.`,
    },
  },
  {
    id: 'lote-que-compensa',
    titulo: 'El tamaño de los lotes',
    invitacion:
      'Son 16 MiB, y la tarjeta puede copiar mientras calcula. Tal como está, va todo en un lote. Cambia el reparto y busca con cuál acaba antes.',
    configuracion: {
      total: 16 * MIB,
      lote: 16 * MIB,
      enlace: ESTE_ORDENADOR,
      arranque: ARRANQUE,
      calculo: AL_RITMO_DEL_CABLE,
      solapar: true,
    },
    // Con 64 lotes, cada uno se manda, se espera, se calcula y se vuelve a esperar.
    horizonte: 260,
    fotogramas: [0, 1, 2, 4],
    prediccion: {
      pregunta: '¿Qué parte del tiempo está parado el cable si va todo en un lote?',
      opciones: ['Ninguna, porque la tarjeta puede copiar mientras calcula', 'La mitad', 'Casi todo'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const parado = 1 - copiando(estado) / estado.momento;
        if (parado < 0.1) return 0;
        return parado < 0.75 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `La copia dura ${tiempo(copiando(estado))}, y el cálculo, ${tiempo(estado.ocupado.calculo)}. Con un solo lote no hay nada que copiar mientras se calcula. Tener dos búferes no sirve si no hay con qué llenar el segundo.`,
    },
  },
];

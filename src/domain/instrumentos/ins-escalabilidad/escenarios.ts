import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { ajuste, rinden } from './estado.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { cifra, coeficiente } from './narracion.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

/** Lo que ha dado `leyes-del-rendimiento/hilos`, paso «totales», con entre uno y ocho hilos. */
export const MEDIDOS = [1, 1.73, 2.29, 2.43, 2.41, 2.37, 2.28, 2.21] as const;

const CON_CUATRO = ajuste(MEDIDOS.slice(0, 4));
const CON_TODOS = ajuste(MEDIDOS);

const TURNOS: Configuracion = { trabajo: 'fijo', sigma: 50, kappa: 0, hasta: 16, medidos: [] };
const REPARTO: Configuracion = { trabajo: 'fijo', sigma: 100, kappa: 0, hasta: 16, medidos: [] };

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'ponerse-de-acuerdo',
    titulo: 'De ocho hilos a dieciséis',
    invitacion:
      'En los dos programas hay una parte de cada pedido, la vigésima, que se hace por turnos. En el segundo los hilos escriben además en los mismos sitios, y cada hilo tiene que enterarse de lo que ha cambiado cada uno de los otros. Enterarse de lo de uno cuesta un cincuentavo de pedido.',
    configuracion: TURNOS,
    comparar: {
      rotulos: ['Solo turnos', 'Turnos y acuerdo'],
      configuracion: { ...TURNOS, kappa: 20 },
    },
    horizonte: 15,
    fotogramas: [0, 6, 15],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué le pasa al segundo programa si se pasa de ocho hilos a dieciséis?',
      opciones: ['Rinde más', 'Rinde lo mismo', 'Rinde menos'],
      correcta: ([, segundo]) => {
        const cambia = rinden(segundo.estado, 16) - rinden(segundo.estado, 8);
        if (Math.abs(cambia) < 0.01) return 1;
        return cambia > 0 ? 0 : 2;
      },
      explicacion: ([primero, segundo]) =>
        `Con ocho rinde como ${cifra(rinden(segundo.estado, 8))}, y con dieciséis, como ${cifra(
          rinden(segundo.estado, 16),
        )}. El primero pasa de ${cifra(rinden(primero.estado, 8))} a ${cifra(
          rinden(primero.estado, 16),
        )}. Los turnos hacen que cada hilo sirva de menos. El acuerdo crece con las parejas, y llega un momento en que un hilo nuevo quita más de lo que trae.`,
    },
  },
  {
    id: 'el-mismo-tiempo',
    titulo: 'El mismo trabajo, o el mismo tiempo',
    invitacion:
      'Una décima parte del programa no se puede repartir. En la primera historia el trabajo es siempre el mismo y se busca acabar antes. En la segunda se tarda siempre lo mismo, y cada hilo nuevo trae su propia parte repartible.',
    configuracion: REPARTO,
    comparar: {
      rotulos: ['El mismo trabajo', 'El mismo tiempo'],
      configuracion: { ...REPARTO, trabajo: 'crece' },
    },
    horizonte: 15,
    fotogramas: [0, 7, 15],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuánto trabajo sale por segundo en la segunda con dieciséis hilos, al lado de la primera?',
      opciones: ['El mismo', 'Más, sin llegar al doble', 'Más del doble'],
      correcta: ([fijo, crece]) => {
        const veces = rinden(crece.estado, 16) / rinden(fijo.estado, 16);
        if (veces < 1.01) return 0;
        return veces < 2 ? 1 : 2;
      },
      explicacion: ([fijo, crece]) =>
        `La primera rinde como ${cifra(rinden(fijo.estado, 16))} y la segunda como ${cifra(
          rinden(crece.estado, 16),
        )}. En la primera, la parte que se reparte se queda en nada y lo que se nota es la otra. En la segunda, la parte que no se reparte dura siempre lo mismo y cada vez pesa menos.`,
    },
  },
  {
    id: 'cuatro-puntos',
    titulo: 'Adivinar ocho hilos con cuatro',
    invitacion:
      'Los puntos son lo que rinde el programa de los totales, medido con entre uno y ocho hilos. La primera curva se ha ajustado solo a los cuatro primeros. La segunda ha visto los ocho.',
    configuracion: { trabajo: 'fijo', ...CON_CUATRO, hasta: 8, medidos: MEDIDOS },
    comparar: {
      rotulos: ['Con cuatro puntos', 'Con los ocho'],
      configuracion: { trabajo: 'fijo', ...CON_TODOS, hasta: 8, medidos: MEDIDOS },
    },
    horizonte: 7,
    fotogramas: [0, 3, 7],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuánto falla con ocho hilos la curva que solo ha visto cuatro puntos?',
      opciones: ['Promete mucho más de lo medido', 'Promete mucho menos', 'Se aparta menos de 0,2'],
      correcta: ([cuatro]) => {
        const falla = rinden(cuatro.estado, 8) - (cuatro.estado.medidos[7] ?? 0);
        if (Math.abs(falla) < 0.2) return 2;
        return falla > 0 ? 0 : 1;
      },
      explicacion: ([cuatro, todos]) =>
        `Con ocho hilos se midió ${cifra(cuatro.estado.medidos[7] ?? 0)}. La primera curva dice ${cifra(
          rinden(cuatro.estado, 8),
        )}, con κ = ${coeficiente(cuatro.estado.kappa)}, y la segunda, ${cifra(rinden(todos.estado, 8))}, con κ = ${coeficiente(
          todos.estado.kappa,
        )}. Con tres o cuatro hilos ya se nota cuánto se tuerce la curva, y con eso se sabe dónde acabará bajando.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Ajusta tú la curva',
    invitacion:
      'Aquí están otra vez los ocho puntos medidos, y una curva que cree que los hilos no se estorban. Mueve σ y κ hasta que la curva pase por ellos. Cuando te canses, pide que los busque el programa y compara.',
    configuracion: { trabajo: 'fijo', sigma: 0, kappa: 0, hasta: 8, medidos: MEDIDOS },
    horizonte: 7,
    fotogramas: [0, 7],
  },
];

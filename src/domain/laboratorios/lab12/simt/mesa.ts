/**
 * Mesa SIMT: de la rejilla al hilo, y qué pasa cuando los 32 carriles de un warp no quieren hacer lo
 * mismo.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { CARRILES } from '../comun/bancos.ts';
import { cicloDe, emitidasDe, ocupadasDe } from './maquina.ts';
import { conKernel, motorSimt } from './motor.ts';
import type { AccionSimt, ConfiguracionSimt, EstadoSimt, SucesoSimt } from './motor.ts';

type EscenaSimt = Escenario<ConfiguracionSimt, EstadoSimt, AccionSimt>;

const emitidas = ({ estado }: Final<EstadoSimt>): number => emitidasDe(estado.ejecucion);

const perdidas = ({ estado }: Final<EstadoSimt>): number =>
  emitidasDe(estado.ejecucion) * CARRILES - ocupadasDe(estado.ejecucion);

const ciclos = ({ estado }: Final<EstadoSimt>): number => cicloDe(estado.ejecucion);

const warps = ({ estado }: Final<EstadoSimt>): number => estado.ejecucion.warps.length;

/** Cuántas veces emitió el warp la única línea que contiene `texto`, y cuántos carriles la ejecutaron la última vez. */
const vecesDe = ({ estado }: Final<EstadoSimt>, texto: string): number => {
  const linea = estado.configuracion.fuente.split('\n').findIndex((una) => una.includes(texto)) + 1;
  const cual = estado.ejecucion.programa.findIndex(({ lugar }) => lugar.linea === linea);
  return estado.ejecucion.cuentas[cual]?.emitidas ?? 0;
};

const enCiclos = (cuantos: number): string => `${cuantos} ciclos`;

const deLaRejillaAlHilo: EscenaSimt = {
  id: 'de-la-rejilla-al-hilo',
  titulo: 'De la rejilla al hilo',
  invitacion:
    'Tres bloques de 40 hilos hacen 120 hilos, y cada warp lleva 32. Cada hilo escribe su número. Mira en qué warp y en qué carril va cada uno.',
  configuracion: conKernel('numerar', { bloques: 3, hilosPorBloque: 40, datos: { tipo: 'ceros' } }),
  horizonte: 40,
  fotogramas: [0, 1, 6, 12],
  prediccion: {
    pregunta: '¿Cuántos warps hacen falta para los tres bloques de 40 hilos?',
    opciones: ['Cuatro', 'Seis', 'Ciento veinte'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      if (warps(final) === 4) return 0;
      return warps(final) === 6 ? 1 : 2;
    },
    explicacion: ([final]) =>
      `Cuatro bastarían si un warp pudiera llevar hilos de dos bloques, y no puede. Cada bloque llena un warp y le sobran 8 hilos, que ocupan otro casi vacío: ${warps(final)} warps en total. Esos 24 carriles sin hilo se pierden en todas las instrucciones, y al acabar son ${perdidas(final)} ranuras. Por eso los bloques se hacen de 32, 64 o 128 hilos.`,
  },
};

const unaOrden: EscenaSimt = {
  id: 'una-orden-para-treinta-y-dos',
  titulo: 'Una orden para treinta y dos',
  invitacion:
    'Los 32 hilos elevan al cuadrado su dato. El kernel tiene tres sentencias. Sigue una por una y fíjate en las variables de cada carril.',
  configuracion: conKernel('cuadrados'),
  horizonte: 10,
  fotogramas: [0, 1, 3],
  prediccion: {
    pregunta: '¿Cuántas instrucciones emite el warp para que los 32 hilos acaben?',
    opciones: ['Tres', 'Treinta y dos', 'Noventa y seis'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      if (emitidas(final) < CARRILES) return 0;
      return emitidas(final) === CARRILES ? 1 : 2;
    },
    explicacion: ([final]) =>
      `El warp emite ${emitidas(final)}, una por sentencia, y cada una vale para sus 32 carriles. Los hilos hacen ${ocupadasDe(final.estado.ejecucion)} operaciones entre todos, con datos distintos, porque cada carril tiene sus propias variables.`,
  },
};

const paresEImpares: EscenaSimt = {
  id: 'pares-e-impares',
  titulo: 'Pares e impares',
  invitacion:
    'En los dos kernels, la mitad de los hilos va por el `if` y la otra mitad por el `else`. En el primero se alternan dentro de cada warp. En el segundo, cada warp va entero por un lado.',
  configuracion: conKernel('pares', { hilosPorBloque: 64 }),
  comparar: {
    rotulos: ['Alternados en cada warp', 'Un warp por cada lado'],
    configuracion: conKernel('mitades', { hilosPorBloque: 64 }),
  },
  horizonte: 40,
  fotogramas: [0, 4, 8, 14],
  prediccion: {
    pregunta: '¿Qué kernel pierde ranuras?',
    opciones: ['El que alterna dentro de cada warp', 'El que manda cada warp por un lado', 'Los dos igual'],
    segun: 'las-dos-historias',
    correcta: ([alternados, enteros]) => {
      if (perdidas(alternados) > perdidas(enteros)) return 0;
      return perdidas(alternados) < perdidas(enteros) ? 1 : 2;
    },
    explicacion: ([alternados, enteros]) =>
      `Un warp solo emite una instrucción cada vez. Si sus carriles se reparten entre el \`if\` y el \`else\`, tiene que emitir los dos lados, y en cada uno va medio vacío: ${emitidas(alternados)} instrucciones y ${perdidas(alternados)} ranuras perdidas. Cuando cada warp va entero por un lado, ninguno emite lo que no le toca: ${emitidas(enteros)} instrucciones y ${perdidas(enteros)} perdidas. Lo que cuesta es que los 32 de un mismo warp no estén de acuerdo.`,
  },
};

const elBucleDelMasLento: EscenaSimt = {
  id: 'el-bucle-del-mas-lento',
  titulo: 'El bucle del más lento',
  invitacion:
    'Cada hilo da tantas vueltas como dice su dato: dos todos, menos el del carril 5, que da doce. Mira quién trabaja a partir de la tercera.',
  configuracion: conKernel('vueltas', { datos: { tipo: 'uno-largo' } }),
  horizonte: 60,
  fotogramas: [0, 10, 14, 40],
  prediccion: {
    pregunta: '¿Cuántas veces emite el warp el cuerpo del bucle?',
    opciones: ['Dos, como casi todos', 'Doce, como el más lento', 'Setenta y cuatro, la suma de todos'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const veces = vecesDe(final, 'suma +=');
      if (veces === 2) return 0;
      return veces === 12 ? 1 : 2;
    },
    explicacion: ([final]) =>
      `El warp repite el cuerpo ${vecesDe(final, 'suma +=')} veces, y 31 carriles esperan durante diez de ellas a que salga el del carril 5. De ${emitidas(final) * CARRILES} ranuras se pierden ${perdidas(final)}. Un solo hilo largo basta para que su warp entero tarde lo que él.`,
  },
};

const juntarALosIguales: EscenaSimt = {
  id: 'juntar-a-los-iguales',
  titulo: 'Juntar a los iguales',
  invitacion:
    'Son 128 hilos que dan de 0 a 15 vueltas cada uno. Las dos historias tienen los mismos números: en la primera están revueltos y en la segunda, ordenados de menor a mayor.',
  configuracion: conKernel('vueltas', { hilosPorBloque: 128 }),
  comparar: {
    rotulos: ['Revueltos', 'Ordenados'],
    configuracion: conKernel('vueltas', { hilosPorBloque: 128, datos: { tipo: 'ordenados', semilla: 12 } }),
  },
  horizonte: 250,
  fotogramas: [0, 40, 120],
  prediccion: {
    pregunta: '¿Qué cambia en las instrucciones emitidas al ordenar los datos?',
    opciones: ['Nada: las vueltas son las mismas', 'Bajan', 'Suben'],
    segun: 'las-dos-historias',
    correcta: ([revueltos, ordenados]) => {
      if (emitidas(revueltos) === emitidas(ordenados)) return 0;
      return emitidas(ordenados) < emitidas(revueltos) ? 1 : 2;
    },
    explicacion: ([revueltos, ordenados]) =>
      `Los hilos dan las mismas vueltas en total, pero cada warp dura lo que su hilo más largo. Con los datos revueltos, casi todos los warps llevan alguno muy largo: ${emitidas(revueltos)} instrucciones. Al ordenarlos, los cortos van con los cortos y sus warps acaban pronto: ${emitidas(ordenados)}. Ordenar también cuesta, así que compensa cuando el trabajo que se ahorra es mayor.`,
  },
};

const esperarseUnosAOtros: EscenaSimt = {
  id: 'esperarse-unos-a-otros',
  titulo: 'Esperarse unos a otros',
  invitacion:
    'El hilo 0 da vueltas hasta que alguien ponga un 1 en `listo`. Los que tienen que ponerlo van en su mismo warp. Las dos historias ejecutan el mismo kernel.',
  configuracion: conKernel('aviso', { datos: { tipo: 'ceros' }, planificacion: 'pila' }),
  comparar: {
    rotulos: ['Con una pila por warp, hasta Pascal', 'Con un contador por hilo, desde Volta'],
    configuracion: conKernel('aviso', { datos: { tipo: 'ceros' }, planificacion: 'por-hilo' }),
  },
  horizonte: 20,
  fotogramas: [0, 2, 4],
  prediccion: {
    pregunta: '¿Acaba el kernel?',
    opciones: ['En las dos', 'Solo desde Volta', 'En ninguna'],
    segun: 'las-dos-historias',
    correcta: ([pila, porHilo]) => {
      const acaba = ({ estado }: Final<EstadoSimt>): boolean => estado.ejecucion.parada === null;
      if (!acaba(porHilo)) return 2;
      return acaba(pila) ? 0 : 1;
    },
    explicacion: () =>
      'Con la pila, el warp sigue con el grupo del hilo 0 hasta que salga del bucle, y los que tienen que avisarle esperan debajo. Nadie avanza. Desde Volta cada hilo guarda por dónde va, y el warp deja pasar a los demás aunque el hilo 0 siga dando vueltas: uno escribe el 1 y el hilo 0 sale. El warp emite igual una sola instrucción cada vez, así que esperar de esta manera sigue siendo caro.',
  },
};

const latenciaOculta: EscenaSimt = {
  id: 'latencia-oculta',
  titulo: 'La espera que no se ve',
  invitacion:
    'Cada hilo sigue una cadena de cuatro lecturas, y cada dato tarda 20 ciclos en llegar. En la primera historia el SM tiene un warp; en la segunda, ocho.',
  configuracion: conKernel('cadena', { datos: { tipo: 'cadena' }, latencia: 20 }),
  comparar: {
    rotulos: ['Un warp', 'Ocho warps en dos bloques'],
    configuracion: conKernel('cadena', {
      datos: { tipo: 'cadena' },
      latencia: 20,
      bloques: 2,
      hilosPorBloque: 128,
    }),
  },
  horizonte: 150,
  fotogramas: [0, 4, 30],
  prediccion: {
    pregunta: '¿Cuánto más tarda la segunda historia, que hace ocho veces más trabajo?',
    opciones: ['Ocho veces más', 'Cuatro veces más', 'Menos del doble'],
    segun: 'las-dos-historias',
    correcta: ([uno, ocho]) => {
      const veces = ciclos(ocho) / ciclos(uno);
      if (veces < 2) return 2;
      return veces < 6 ? 1 : 0;
    },
    explicacion: ([uno, ocho]) =>
      `Con un warp, el SM pasa casi todo el tiempo esperando a la memoria: ${enCiclos(ciclos(uno))}. Con ocho warps, cuatro en cada SM, mientras uno espera emite otro: ${enCiclos(ciclos(ocho))}. Cada lectura tarda lo mismo que antes, pero la espera queda tapada por el trabajo de los demás. Por eso una GPU pide muchos más hilos de los que puede ejecutar a la vez.`,
  },
};

const arbolDeReduccion: EscenaSimt = {
  id: 'arbol-de-reduccion',
  titulo: 'El árbol de la reducción',
  invitacion:
    'Los 32 hilos suman sus números por parejas en la memoria compartida. En cada vuelta queda la mitad de las sumas, y todos se esperan antes de la siguiente.',
  configuracion: conKernel('sumar'),
  horizonte: 60,
  fotogramas: [0, 5, 14, 31],
  prediccion: {
    pregunta: '¿Cuántas ranuras de cada 100 se aprovechan en la línea que suma?',
    opciones: ['Casi 100', 'Unas 50', 'Unas 20'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const cual = estado.ejecucion.programa.findIndex(({ lugar }) =>
        estado.configuracion.fuente.slice(lugar.desde, lugar.hasta).startsWith('m[i] +='),
      );
      const { emitidas: veces, ocupadas } = estado.ejecucion.cuentas[cual] ?? { emitidas: 1, ocupadas: 0 };
      const parte = ocupadas / (veces * CARRILES);
      if (parte > 0.75) return 0;
      return parte > 0.35 ? 1 : 2;
    },
    explicacion: ([{ estado }]) =>
      `Trabajan 16 carriles, luego 8, 4, 2 y 1: 31 sumas en 5 instrucciones, que tienen 160 ranuras. El total sale bien, ${estado.ejecucion.global[1]?.[0] ?? 0}, y se ha llegado en 5 pasos en lugar de 31. Pero más de la mitad del warp mira desde la primera suma. Por eso se suma primero un trozo largo en cada hilo y el árbol se deja para el final.`,
  },
};

const libre: EscenaSimt = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Elige un kernel o escribe el tuyo, cambia los datos y las dimensiones, y mira qué carriles trabajan en cada línea.',
  configuracion: conKernel('collatz'),
  horizonte: 150,
  fotogramas: [0, 10, 40],
};

export const mesaSimt: Mesa<ConfiguracionSimt, EstadoSimt, AccionSimt, SucesoSimt> = {
  ficha: {
    id: 'lab12/simt',
    titulo: 'Treinta y dos hilos que van juntos',
    resumen:
      'Un warp emite una sola instrucción para 32 hilos. Aquí se ejecuta un kernel de verdad, sentencia a sentencia, y se ve qué carriles trabajan en cada una y cuáles van vacíos.',
    representa: [
      'La rejilla se reparte en bloques y cada bloque va entero a un SM. Sus hilos se agrupan de 32 en 32, por orden, en warps.',
      'Cada instrucción lleva una máscara con los carriles que la ejecutan. Cuando un salto separa al warp, emite los dos caminos, uno detrás de otro.',
      'Los carriles que se separan vuelven a ir juntos en el primer sitio por el que pasan todos los caminos, sin contar los que acaban en `return`.',
      'Hasta Pascal, un warp acababa con un camino antes de empezar el otro. Desde Volta cada hilo tiene su contador de programa, y los caminos pueden alternarse.',
      'Mientras un warp espera a la memoria, el SM emite instrucciones de otros warps.',
    ],
    omite: [
      'Aquí se emite una sentencia cada vez. El compilador convierte cada una en varias instrucciones, y si un `if` es corto puede quitar el salto y ejecutar los dos lados con predicados.',
      'Un SM de verdad tiene cuatro planificadores y emite hasta cuatro instrucciones por ciclo. El de la mesa emite una, y solo hay dos SM con sitio para dos bloques cada uno.',
      'El orden en que se atiende a los warps y a los caminos de un salto no está documentado. La mesa reparte los warps por turno y empieza por el lado del `if`. Con una pila que empezara por el otro, el kernel de «Esperarse unos a otros» acabaría por casualidad.',
      'La espera a la memoria es siempre la misma y se elige en cada escena. En una GPU son cientos de ciclos y depende de cuántos pidan a la vez.',
      'Los enteros son de 32 bits, como en CUDA, pero la mesa se para cuando un hilo divide entre cero o se sale de un vector. Una GPU puede seguir con un resultado cualquiera.',
    ],
    fuentes: [
      { recurso: '17-2008-lindholm-nvidia-tesla-ieee', lugar: '«SIMT architecture»' },
      { recurso: '17-2017-nvidia-volta-v100-whitepaper', lugar: '«Independent Thread Scheduling», p. 31-34' },
      { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: 'p. 25-27 y 169-170' },
      { recurso: '17-2018-lin-warp-level-primitives', lugar: 'planificación independiente' },
      { recurso: '17-2007-harris-reduction-cuda', lugar: 'reducción en árbol dentro de un bloque' },
    ],
  },
  motor: motorSimt,
  escenarios: [
    deLaRejillaAlHilo,
    unaOrden,
    paresEImpares,
    elBucleDelMasLento,
    juntarALosIguales,
    esperarseUnosAOtros,
    latenciaOculta,
    arbolDeReduccion,
    libre,
  ],
};

export default registrar(mesaSimt);

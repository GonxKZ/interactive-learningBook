/**
 * Mesa SIMT: cómo ejecuta una GPU el mismo kernel en muchos hilos, con una instrucción por warp y una
 * máscara que dice qué carriles la siguen.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { CARRILES } from '../comun/bancos.ts';
import { KERNELS } from './kernels.ts';
import type { IdKernel } from './kernels.ts';
import { cicloDe, lanzadasDe, ocupadasDe } from './maquina.ts';
import { contar } from './mascara.ts';
import { motorDeSimt } from './motor.ts';
import type { AccionDeSimt, ConfiguracionDeSimt, EstadoDeSimt, SucesoDeSimt } from './motor.ts';

type EscenaDeSimt = Escenario<ConfiguracionDeSimt, EstadoDeSimt, AccionDeSimt>;
type FinalDeSimt = Final<EstadoDeSimt>;

const SEMILLA = 12;

const con = (
  kernel: IdKernel,
  cambios: Partial<Omit<ConfiguracionDeSimt, 'fuente'>> = {},
): ConfiguracionDeSimt => ({
  fuente: KERNELS[kernel],
  hilosPorBloque: CARRILES,
  bloques: 1,
  sms: 1,
  planificacion: 'por-hilo',
  latencia: 0,
  datos: 'azar',
  semilla: SEMILLA,
  ...cambios,
});

const lanzadas = ({ estado }: FinalDeSimt): number => lanzadasDe(estado.ejecucion);
const ciclos = ({ estado }: FinalDeSimt): number => cicloDe(estado.ejecucion);
const aprovechado = ({ estado }: FinalDeSimt): number =>
  Math.round((100 * ocupadasDe(estado.ejecucion)) / (lanzadasDe(estado.ejecucion) * CARRILES));
const seBloquea = ({ estado }: FinalDeSimt): boolean => estado.ejecucion.parada?.tipo === 'bloqueo';

const deLaRejillaAlHilo: EscenaDeSimt = {
  id: 'de-la-rejilla-al-hilo',
  titulo: 'De la rejilla al hilo',
  invitacion:
    'El kernel pide 3 bloques de 40 hilos: 120 en total. Cada hilo calcula su número y lo guarda. Mira cómo se reparten los bloques entre los dos SM, y cada bloque en warps.',
  configuracion: con('numerar', { hilosPorBloque: 40, bloques: 3, sms: 2, datos: 'ceros' }),
  horizonte: 20,
  fotogramas: [0, 4, 12],
  prediccion: {
    pregunta: '¿Cuántos warps hacen falta para esos 120 hilos?',
    opciones: ['Cuatro, porque 4 × 32 son 128', 'Seis', 'Ciento veinte, uno por hilo'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const { length } = estado.ejecucion.warps;
      if (length === 4) return 0;
      return length < 120 ? 1 : 2;
    },
    explicacion: ([{ estado }]) => {
      const { warps } = estado.ejecucion;
      return `Un warp no mezcla hilos de dos bloques. Cada bloque de 40 llena un warp de 32 y le quedan ${contar(warps[1]?.hilos ?? 0)} hilos para otro, así que son ${warps.length} warps. A cada uno de los tres que van a medias le sobran 24 carriles, que no hacen nada en todo el kernel.`;
    },
  },
};

const unaOrdenParaTreintaYDos: EscenaDeSimt = {
  id: 'una-orden-para-treinta-y-dos',
  titulo: 'Treinta y dos cuadrados',
  invitacion:
    'Cada hilo lee su número, lo eleva al cuadrado y lo guarda. El kernel tiene tres sentencias y lo ejecutan 32 hilos.',
  configuracion: con('cuadrados'),
  horizonte: 10,
  fotogramas: [0, 1, 3],
  prediccion: {
    pregunta: '¿Cuántas instrucciones lanza el warp para que acaben los 32 hilos?',
    opciones: ['Tres', 'Treinta y dos', 'Noventa y seis'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      if (lanzadas(final) < 32) return 0;
      return lanzadas(final) < 96 ? 1 : 2;
    },
    explicacion: ([final]) =>
      `El warp lanza ${lanzadas(final)}, y cada una vale para los 32 carriles. Se hacen 96 operaciones, pero la GPU solo decide ${lanzadas(final)} veces qué toca hacer. Cada carril usa sus propias variables: por eso la misma orden da 32 resultados distintos.`,
  },
};

const paresEImpares: EscenaDeSimt = {
  id: 'pares-e-impares',
  titulo: 'Pares e impares',
  invitacion:
    'En las dos historias, la mitad de los hilos entra en el `if` y la otra mitad en el `else`. En una los separa el número del hilo, par o impar; en la otra, el warp en el que están.',
  configuracion: con('pares', { hilosPorBloque: 64 }),
  comparar: {
    rotulos: ['Pares e impares', 'Un warp entero cada uno'],
    configuracion: con('mitades', { hilosPorBloque: 64 }),
  },
  horizonte: 30,
  fotogramas: [0, 6, 14],
  prediccion: {
    pregunta: '¿Qué kernel lanza más instrucciones?',
    opciones: ['El de pares e impares', 'El que separa warps enteros', 'Los dos las mismas'],
    segun: 'las-dos-historias',
    correcta: ([mezclados, enteros]) => {
      if (lanzadas(mezclados) === lanzadas(enteros)) return 2;
      return lanzadas(mezclados) > lanzadas(enteros) ? 0 : 1;
    },
    explicacion: ([mezclados, enteros]) =>
      `Con pares e impares, cada warp pasa por el \`if\` y por el \`else\`, y en cada rama la mitad de los carriles mira: ${lanzadas(mezclados)} instrucciones, con el ${aprovechado(mezclados)} % de las ranuras ocupadas. Si cada warp va entero por una rama, lanza solo la suya: ${lanzadas(enteros)}, y no se pierde ni una ranura. Un \`if\` cuesta cuando separa a los carriles de un mismo warp.`,
  },
};

const elBucleDelMasLento: EscenaDeSimt = {
  id: 'el-bucle-del-mas-lento',
  titulo: 'Un hilo con más vueltas',
  invitacion:
    'Cada hilo da tantas vueltas como dice su dato. A 31 les tocan 2, y al hilo 5 le tocan 12. Sigue la máscara vuelta a vuelta.',
  configuracion: con('vueltas', { datos: 'uno-largo' }),
  horizonte: 60,
  fotogramas: [0, 12, 30],
  prediccion: {
    pregunta: '¿Cuántas vueltas del bucle lanza el warp?',
    opciones: ['Dos, las de casi todos', 'Doce, las del más lento', 'Setenta y cuatro, las de todos sumadas'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const vueltas = vueltasDelBucle(estado);
      if (vueltas === 2) return 0;
      return vueltas < 74 ? 1 : 2;
    },
    explicacion: ([final]) =>
      `El warp no sale del bucle hasta que acaba el último: ${vueltasDelBucle(final.estado)} vueltas. Desde la tercera solo trabaja el carril 5, y los otros 31 esperan. En todo el kernel se aprovecha el ${aprovechado(final)} % de las ranuras.`,
  },
};

/** Veces que se ha lanzado el cuerpo del bucle de `vueltas`: la sentencia que acumula la suma. */
function vueltasDelBucle({ ejecucion, encargo }: EstadoDeSimt): number {
  const cuerpo = ejecucion.programa.findIndex(({ lugar }) =>
    encargo.fuente.slice(lugar.desde, lugar.hasta).startsWith('suma +='),
  );
  return ejecucion.cuentas[cuerpo]?.lanzadas ?? 0;
}

const juntarALosIguales: EscenaDeSimt = {
  id: 'juntar-a-los-iguales',
  titulo: 'Los mismos datos, en otro orden',
  invitacion:
    'Los mismos 64 datos, primero revueltos y después ordenados de menor a mayor. Cada hilo da las vueltas que dice su dato, y en total son las mismas.',
  configuracion: con('vueltas', { hilosPorBloque: 64 }),
  comparar: {
    rotulos: ['Revueltos', 'Ordenados'],
    configuracion: con('vueltas', { hilosPorBloque: 64, datos: 'ordenados' }),
  },
  horizonte: 110,
  fotogramas: [0, 30, 80],
  prediccion: {
    pregunta: '¿Se lanzan menos instrucciones con los datos ordenados?',
    opciones: ['Sí, menos', 'No, las mismas', 'No, más'],
    segun: 'las-dos-historias',
    correcta: ([revueltos, ordenados]) => {
      if (lanzadas(ordenados) === lanzadas(revueltos)) return 1;
      return lanzadas(ordenados) < lanzadas(revueltos) ? 0 : 2;
    },
    explicacion: ([revueltos, ordenados]) =>
      `Con los datos revueltos, en cada warp hay algún hilo de muchas vueltas y los demás lo esperan: ${lanzadas(revueltos)} instrucciones y el ${aprovechado(revueltos)} % de las ranuras ocupadas. Al ordenar, los de pocas vueltas van juntos en un warp, que acaba pronto: ${lanzadas(ordenados)} instrucciones y el ${aprovechado(ordenados)} %. El trabajo de los hilos es el mismo. En un programa de verdad hay que contar también lo que cuesta ordenar.`,
  },
};

const esperarseUnosAOtros: EscenaDeSimt = {
  id: 'esperarse-unos-a-otros',
  titulo: 'Esperarse unos a otros',
  invitacion:
    'El hilo 0 da vueltas hasta que los otros le avisen, y después los avisa él. Los otros 31 van en su mismo warp, por la otra rama del `if`: avisan y se quedan esperando la respuesta.',
  configuracion: con('relevo', { datos: 'ceros', planificacion: 'pila' }),
  comparar: {
    rotulos: ['Con pila, hasta Pascal', 'Por hilo, desde Volta'],
    configuracion: con('relevo', { datos: 'ceros' }),
  },
  horizonte: 30,
  fotogramas: [0, 2, 4],
  prediccion: {
    pregunta: '¿En cuál de las dos GPU acaba el kernel?',
    opciones: ['En las dos', 'Solo en la que planifica por hilo', 'En ninguna'],
    segun: 'las-dos-historias',
    correcta: ([pila, porHilo]) => {
      if (seBloquea(pila)) return seBloquea(porHilo) ? 2 : 1;
      return 0;
    },
    explicacion: ([pila]) =>
      `Con la pila, el warp tiene un solo contador de programa y no pasa a la otra rama hasta acabar la que ha empezado. Aquí ninguna de las dos puede acabar sola, así que da igual por cuál empiece: se queda dando vueltas después de ${lanzadas(pila)} instrucciones. Desde Volta cada hilo guarda su propio contador, y el warp puede dejar la rama que da vueltas y ejecutar la otra. En la RTX 4070 Laptop de la máquina del libro, este kernel acaba.`,
  },
};

const latenciaOculta: EscenaDeSimt = {
  id: 'latencia-oculta',
  titulo: 'Un warp o cuatro',
  invitacion:
    'Cada hilo sigue cuatro enlaces de una lista, y cada dato tarda 100 ciclos en llegar de la memoria global. Una historia lleva 32 hilos y la otra 128, en el mismo SM. Fíjate en los ciclos en los que no se lanza nada.',
  configuracion: con('cadena', { latencia: 100, datos: 'cadena' }),
  comparar: {
    rotulos: ['32 hilos', '128 hilos'],
    configuracion: con('cadena', { latencia: 100, datos: 'cadena', hilosPorBloque: 64, bloques: 2 }),
  },
  horizonte: 80,
  fotogramas: [0, 5, 14],
  prediccion: {
    pregunta: '¿Cuánto más tarda la GPU en hacer cuatro veces más trabajo?',
    opciones: ['Lo mismo, o casi', 'El doble', 'Cuatro veces más'],
    segun: 'las-dos-historias',
    correcta: ([pocos, muchos]) => {
      const veces = ciclos(muchos) / ciclos(pocos);
      if (veces < 1.2) return 0;
      return veces < 3 ? 1 : 2;
    },
    explicacion: ([pocos, muchos]) =>
      `Con un warp, el SM pasa casi todo el tiempo esperando: ${ciclos(pocos)} ciclos para ${lanzadas(pocos)} instrucciones. Con cuatro, mientras uno espera su dato lanza otro, y el mismo hueco se llena de trabajo: ${ciclos(muchos)} ciclos para ${lanzadas(muchos)}. Cada lectura sigue tardando 100 ciclos. La GPU no la acorta: tiene otra cosa que hacer mientras llega.`,
  },
};

const arbolDeReduccion: EscenaDeSimt = {
  id: 'arbol-de-reduccion',
  titulo: 'Sumar por parejas',
  invitacion:
    'Los 32 hilos suman sus números por parejas en la memoria compartida, y la barrera los junta antes de cada vuelta. Lee la condición del `if` y piensa quién la cumple la última vez.',
  configuracion: con('sumar'),
  horizonte: 40,
  fotogramas: [0, 6, 20],
  prediccion: {
    pregunta: '¿Cuántos carriles suman en la última vuelta?',
    opciones: ['Uno', 'Dieciséis', 'Los 32'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const ultima = Math.min(...sumanEnCadaVuelta(estado));
      if (ultima === 1) return 0;
      return ultima === 16 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const vueltas = sumanEnCadaVuelta(final.estado);
      const sumas = vueltas.reduce((total, cuantos) => total + cuantos, 0);
      return `En las ${vueltas.length} vueltas suman ${vueltas.slice(0, -1).join(', ')} y ${vueltas.at(-1) ?? 0} carriles: ${sumas} sumas para juntar 32 números. Las vueltas son pocas, pero todas cuestan lo mismo al warp, aunque en la última trabaje un solo carril. Se aprovecha el ${aprovechado(final)} % de las ranuras.`;
    },
  },
};

/** Carriles que suman en cada vuelta del árbol. Son los que cumplen `i < s`, con s = 16, 8, 4, 2 y 1. */
function sumanEnCadaVuelta({ ejecucion, encargo }: EstadoDeSimt): readonly number[] {
  const suma = ejecucion.programa.findIndex(({ lugar }) =>
    encargo.fuente.slice(lugar.desde, lugar.hasta).startsWith('m[i] +='),
  );
  const { lanzadas: vueltas = 0, ocupadas = 0 } = ejecucion.cuentas[suma] ?? {};
  // Cada vuelta tiene la mitad que la anterior, así que el total y su número bastan para saberlas.
  const primera = Math.round(ocupadas / (2 - 2 ** (1 - vueltas)));
  return Array.from({ length: vueltas }, (_, vuelta) => primera / 2 ** vuelta);
}

const libre: EscenaDeSimt = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Escribe tu propio kernel o cambia uno de los que hay: los bloques, los hilos, los datos, lo que tarda la memoria y la forma de planificar. Este cuenta los pasos que tarda cada número en llegar a 1 y tiene un `if` dentro de un `while`.',
  configuracion: con('collatz'),
  horizonte: 110,
  fotogramas: [0, 20, 60],
};

export const mesaDeSimt: Mesa<ConfiguracionDeSimt, EstadoDeSimt, AccionDeSimt, SucesoDeSimt> = {
  ficha: {
    id: 'lab12/simt',
    titulo: 'Treinta y dos hilos que van juntos',
    resumen:
      'Un kernel se escribe para un hilo y lo ejecutan miles, de 32 en 32. Aquí se ejecuta instrucción a instrucción y se ve qué carriles trabajan en cada una y cuáles esperan.',
    representa: [
      'Los hilos de un bloque se agrupan en warps de 32, y cada warp lanza una sola instrucción para los carriles que están en ella.',
      'Cuando una condición separa a los carriles, el warp recorre los dos caminos, uno detrás de otro, con la máscara de los que van por cada uno.',
      'Los carriles que se separan se vuelven a juntar en el primer punto por el que pasan todos sus caminos, sin contar los que se van antes con un `return`. En la RTX 4070 Laptop de la máquina del libro leímos qué carriles estaban activos en cada sentencia, y son los mismos en los 311 kernels probados en los que nadie sale de un bucle a medias ni hay un atómico dentro de uno.',
      'Hasta Pascal, un warp tiene un solo contador de programa y acaba una rama antes de empezar la otra. Desde Volta cada hilo tiene el suyo, y el warp puede alternar.',
      'Mientras un warp espera un dato de la memoria global, el SM lanza instrucciones de otro.',
    ],
    omite: [
      'Una sentencia del kernel no es una instrucción de la GPU: el compilador saca varias de cada una, quita otras y desenrolla bucles. Las cuentas de la mesa son de sentencias.',
      'Si las ramas de un `if` son cortas, nvcc quita el salto. Todos los carriles calculan las dos, cada uno se queda con la suya, y separar por warps enteros no ahorra nada. Los kernels de «Pares e impares» llevan divisiones, que son largas, y conservan el salto.',
      'Con `break`, `continue` o `return` dentro de un bucle, nvcc reúne a los carriles donde le conviene, y la mesa, donde dice la regla. Los resultados son los mismos, pero en 42 de 147 kernels probados alguna sentencia se ejecutó con otra compañía. Le pasa a `buscar`: en la tarjeta, los que encuentran algo se esperan y salen juntos.',
      'Con un atómico dentro de un bucle, la tarjeta deja de esperar a que los carriles se junten a la salida, y siguen repartidos en grupos. Pasó en 63 de 71 kernels probados. En la mesa se juntan siempre.',
      'Un SM de verdad tiene cuatro planificadores, cada uno con sus warps, y puede lanzar cuatro instrucciones por ciclo. El de la mesa lanza una y admite dos bloques.',
      'El orden de los turnos no está documentado. Entre warps, lo medido en esa tarjeta depende del kernel: unas veces pasa siempre el del bloque más antiguo, y otras se alternan. En la mesa se turnan.',
      'NVIDIA tampoco dice qué rama va primero ni cuándo se deja una por otra. En esa tarjeta va antes la que tiene menos carriles, y acaba antes de que empiece la otra. Solo se alternan si en el bucle hay un atómico, o se lee o se escribe un vector `volatile`. Con la planificación por hilo, la mesa hace lo mismo. Si van los mismos por las dos, o con la pila, empieza por la que cumple la condición.',
      'La latencia es la misma para todas las lecturas, y la elige la escena. En la GPU depende de la caché y de lo ocupada que esté la memoria, y suele ser de cientos de ciclos.',
      'Si a una barrera llega solo una parte de los hilos del bloque, CUDA no dice qué pasa. En la tarjeta, unos kernels acaban y otros se cuelgan. La mesa se para y lo dice.',
      'La planificación con pila no la hemos podido medir, porque la máquina del libro no tiene una GPU anterior a Volta. Sale de lo que cuenta NVIDIA.',
      'Si varios carriles escriben a la vez en el mismo elemento, queda el del número más bajo, y los atómicos de un warp van por orden de carril. Es lo que hace siempre esa tarjeta, pero la guía de CUDA no lo promete: un programa no puede contar con ello.',
      'Separarse también cuesta, y la mesa no lo cuenta. En esa tarjeta, un warp tarda en `vueltas` unos 80 ciclos más si un solo carril da 12 vueltas y los demás 2 que si todos dan 12, y unos 195 más si cada uno da las suyas, de 1 a 12. Las instrucciones que lanza la mesa son las mismas.',
    ],
    fuentes: [
      {
        recurso: '17-2026-nvidia-cuda-programming-guide-13-5',
        lugar: 'p. 25-27, 169-170, 635 y 638 del PDF',
      },
      { recurso: '17-2017-nvidia-volta-v100-whitepaper', lugar: 'p. 31-34' },
      { recurso: '17-2007-harris-reduction-cuda', lugar: 'la reducción por parejas' },
    ],
  },
  motor: motorDeSimt,
  escenarios: [
    deLaRejillaAlHilo,
    unaOrdenParaTreintaYDos,
    paresEImpares,
    elBucleDelMasLento,
    juntarALosIguales,
    esperarseUnosAOtros,
    latenciaOculta,
    arbolDeReduccion,
    libre,
  ],
};

export default registrar(mesaDeSimt);

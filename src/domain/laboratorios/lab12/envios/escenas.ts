/** Las escenas de la mesa `envios`. Cada respuesta y cada cifra de las explicaciones salen de los finales. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { porcentaje, tiempo } from '../comun/cifras.ts';
import { aLaVez, delProcesador, ocupado } from './cuentas.ts';
import type { AccionDeEnvios } from './motor.ts';
import { repartir } from './programa.ts';
import type { Plan } from './programa.ts';
import type { EstadoDeEnvios } from './simulacion.ts';

type Escena = Escenario<Plan, EstadoDeEnvios, AccionDeEnvios>;
type Acabada = Final<EstadoDeEnvios>;

const KIB = 2 ** 10;
const MIB = 2 ** 20;

const total = ({ estado }: Acabada): number => estado.ahora;
const enTotal = (final: Acabada): string => tiempo(total(final));

/** Un plan con sus trozos repartidos por turnos entre unos cuantos streams. */
const plan = (streams: number, resto: Omit<Plan, 'streams'>): Plan => ({
  ...resto,
  streams: repartir(resto.trozos, streams),
});

const unSoloTrozo = plan(1, {
  memoria: 'fijada',
  bytes: 16 * MIB,
  trozos: 1,
  calculo: 'ligero',
  espera: 'al-final',
  usar: false,
});

const irCalcularVolver: Escena = {
  id: 'ir-calcular-volver',
  titulo: 'Ir, calcular y volver',
  invitacion:
    'Se suben 16 MiB a la GPU, se hacen 16 multiplicaciones y sumas con cada número y se bajan. Deja correr el programa y mira en qué se va el tiempo.',
  configuracion: unSoloTrozo,
  horizonte: 20,
  fotogramas: [0, 5, 10],
  prediccion: {
    pregunta: '¿Qué parte del tiempo pasa la GPU haciendo cuentas?',
    opciones: ['Más de la mitad', 'Entre la décima parte y la mitad', 'Menos de la décima parte'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const parte = ocupado(final.estado, 'calculo') / total(final);
      if (parte > 0.5) return 0;
      return parte > 0.1 ? 1 : 2;
    },
    explicacion: ([final]) =>
      `Las cuentas duran ${tiempo(ocupado(final.estado, 'calculo'))} de ${enTotal(final)}, el ${porcentaje(ocupado(final.estado, 'calculo') / total(final))}. Subir los datos cuesta ${tiempo(ocupado(final.estado, 'ida'))} y bajarlos, ${tiempo(ocupado(final.estado, 'vuelta'))}: por el bus PCIe caben unos 13 GB cada segundo, y la GPU lee su propia memoria unas diecisiete veces más deprisa. Cuesta creerlo porque los anuncios hablan de lo rápido que calcula.`,
  },
};

const mientrasUnaCalcula: Escena = {
  id: 'mientras-una-calcula',
  titulo: 'Mientras una calcula, otra sube',
  invitacion:
    'Los mismos 16 MiB, en cuatro trozos y con un kernel mucho más largo. En la primera historia todos los trozos van al mismo stream; en la segunda, cada uno tiene el suyo.',
  configuracion: plan(1, {
    memoria: 'fijada',
    bytes: 16 * MIB,
    trozos: 4,
    calculo: 'pesado',
    espera: 'al-final',
    usar: false,
  }),
  comparar: {
    rotulos: ['Un stream', 'Cuatro streams'],
    configuracion: plan(4, {
      memoria: 'fijada',
      bytes: 16 * MIB,
      trozos: 4,
      calculo: 'pesado',
      espera: 'al-final',
      usar: false,
    }),
  },
  horizonte: 60,
  fotogramas: [0, 16, 26, 37],
  prediccion: {
    pregunta: '¿Cuánto tarda la versión con cuatro streams?',
    opciones: [
      'Lo mismo: hay que mover y calcular los mismos datos',
      'Algo más de la mitad',
      'La cuarta parte',
    ],
    segun: 'las-dos-historias',
    correcta: ([uno, cuatro]) => {
      const fraccion = total(cuatro) / total(uno);
      if (fraccion > 0.9) return 0;
      return fraccion > 0.35 ? 1 : 2;
    },
    explicacion: ([uno, cuatro]) =>
      `Con un stream tarda ${enTotal(uno)}, y con cuatro, ${enTotal(cuatro)}. Los trozos de streams distintos pueden solaparse, pero solo hay tres sitios donde trabajar: un motor que sube, los SM y un motor que baja. Cada uno sigue teniendo que hacer todo lo suyo, así que el total no baja de lo que tarda el más ocupado, ${tiempo(Math.max(ocupado(cuatro.estado, 'ida'), ocupado(cuatro.estado, 'vuelta')))}. Durante ${tiempo(aLaVez(cuatro.estado, 3))} trabajan los tres a la vez.`,
  },
};

const unaCopia = (memoria: Plan['memoria']): Plan =>
  plan(1, { memoria, bytes: 4 * MIB, trozos: 1, calculo: 'ligero', espera: 'al-final', usar: false });

/** Cuánto pasa dentro de las llamadas que copian, sin contar lo que espera al final. */
const enLasCopias = ({ estado }: Acabada): number =>
  estado.ratos
    .filter(({ orden }) => {
      const suya = estado.programa[orden];
      return suya?.tipo === 'encolar' && suya.fase !== 'calculo';
    })
    .reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);

const laCopiaEscondida: Escena = {
  id: 'la-copia-escondida',
  titulo: 'La copia escondida',
  invitacion:
    'El mismo programa, con 4 MiB. En la primera historia la memoria se pidió con `cudaMallocHost`, que la deja fijada; en la segunda, con `malloc`. Mira qué hace el procesador durante cada copia.',
  configuracion: unaCopia('fijada'),
  comparar: { rotulos: ['Memoria fijada', 'Memoria de `malloc`'], configuracion: unaCopia('paginable') },
  horizonte: 60,
  fotogramas: [0, 5, 10],
  prediccion: {
    pregunta: '¿Cuándo vuelve la llamada a `cudaMemcpyAsync` si la memoria es de `malloc`?',
    opciones: [
      'Enseguida, como con la fijada: para eso se llama Async',
      'Cuando el procesador ha pasado los datos por otra memoria',
    ],
    segun: 'las-dos-historias',
    correcta: ([fijada, corriente]) => (enLasCopias(corriente) > 10 * enLasCopias(fijada) ? 1 : 0),
    explicacion: ([fijada, corriente]) =>
      `Con memoria fijada las dos llamadas que copian cuestan ${tiempo(enLasCopias(fijada))} en total. Con la de \`malloc\`, ${tiempo(enLasCopias(corriente))}. El sistema operativo puede cambiar de sitio las páginas de \`malloc\`, así que la GPU no puede leerlas por su cuenta: el procesador las copia de MiB en MiB a unos búferes fijados del controlador, y no vuelve hasta que termina. El total apenas cambia, de ${enTotal(fijada)} a ${enTotal(corriente)}. Lo que se pierde es el procesador, que pasa ${tiempo(delProcesador(corriente.estado).llena + delProcesador(corriente.estado).vacia)} copiando. La documentación de CUDA reconoce que el nombre engaña.`,
  },
};

const enTrozos = (trozos: number): Plan =>
  plan(4, { memoria: 'fijada', bytes: 64 * KIB, trozos, calculo: 'ligero', espera: 'al-final', usar: false });

const trozosDemasiadoPequenos: Escena = {
  id: 'trozos-demasiado-pequenos',
  titulo: 'Trozos demasiado pequeños',
  invitacion:
    'Partir el trabajo servía para solaparlo. Aquí se parten 64 KiB en 8 trozos de 8 KiB, y en la otra historia van enteros. Fíjate en lo que tarda cada llamada y en lo que tarda cada copia.',
  configuracion: enTrozos(8),
  comparar: { rotulos: ['8 trozos', '1 trozo'], configuracion: enTrozos(1) },
  horizonte: 90,
  fotogramas: [0, 10, 73],
  prediccion: {
    pregunta: '¿Cuál de las dos acaba antes?',
    opciones: ['La de 8 trozos, porque se solapan', 'La de un trozo', 'Más o menos a la vez'],
    segun: 'las-dos-historias',
    correcta: ([muchos, uno]) => {
      const fraccion = total(muchos) / total(uno);
      if (fraccion < 0.9) return 0;
      return fraccion > 1.1 ? 1 : 2;
    },
    explicacion: ([muchos, uno]) =>
      `Entero tarda ${enTotal(uno)}; en 8 trozos, ${enTotal(muchos)}. Cada trozo necesita tres llamadas de unos 2 µs, y mover 8 KiB cuesta casi la mitad que mover 64 KiB, porque buena parte es lo que tarda en arrancar. El procesador pasa ${tiempo(delProcesador(muchos.estado).llama)} encolando y la GPU va siempre por delante de él. Partir ayuda mientras cada trozo tarde bastante más que las llamadas que lo encolan.`,
  },
};

const conResultados = (espera: Plan['espera']): Plan =>
  plan(4, { memoria: 'fijada', bytes: 16 * MIB, trozos: 4, calculo: 'pesado', espera, usar: true });

const esperarDeMas: Escena = {
  id: 'esperar-de-mas',
  titulo: 'Esperar de más',
  invitacion:
    'Cuatro trozos en cuatro streams, y el procesador suma cada resultado. En la primera historia, el bucle espera a cada trozo antes de encolar el siguiente. En la segunda los encola todos y después espera el evento de cada uno.',
  configuracion: conResultados('cada-trozo'),
  comparar: {
    rotulos: ['Esperar dentro del bucle', 'Un evento por trozo'],
    configuracion: conResultados('por-evento'),
  },
  horizonte: 80,
  fotogramas: [0, 11, 44],
  prediccion: {
    pregunta: '¿Cuánto tiempo trabajan a la vez dos motores en la que espera dentro del bucle?',
    opciones: ['Casi todo, porque hay cuatro streams', 'Alrededor de la mitad', 'Nada'],
    segun: 'las-dos-historias',
    correcta: ([bucle]) => {
      const parte = aLaVez(bucle.estado, 2) / total(bucle);
      if (parte > 0.75) return 0;
      return parte > 0.1 ? 1 : 2;
    },
    explicacion: ([bucle, eventos]) =>
      `Dos motores a la vez trabajan ${tiempo(aLaVez(bucle.estado, 2))}. Cuando el procesador espera al primer trozo, el segundo todavía no está en ninguna cola, y la GPU no puede adelantar lo que no sabe. Los cuatro streams no sirven de nada y el programa tarda ${enTotal(bucle)}. Con un evento detrás de cada trozo, la GPU lo tiene todo encolado desde el principio y tarda ${enTotal(eventos)}.`,
  },
};

const usarAntesDeTiempo: Escena = {
  id: 'usar-antes-de-tiempo',
  titulo: 'Usar lo que no ha llegado',
  invitacion:
    'Las llamadas han vuelto todas, así que el programa se pone a sumar los resultados sin esperar a nada. Mira dónde está cada trozo cuando se suma.',
  configuracion: conResultados('ninguna'),
  comparar: {
    rotulos: ['Sin esperar', 'Con un evento por trozo'],
    configuracion: conResultados('por-evento'),
  },
  horizonte: 80,
  fotogramas: [0, 12, 41],
  prediccion: {
    pregunta: '¿Cuántos de los cuatro resultados habían llegado cuando se sumaron sin esperar?',
    opciones: ['Los cuatro', 'Alguno', 'Ninguno'],
    segun: 'las-dos-historias',
    correcta: ([sin]) => {
      const buenos = sin.estado.usos.filter(({ aTiempo }) => aTiempo).length;
      if (buenos === sin.estado.usos.length) return 0;
      return buenos > 0 ? 1 : 2;
    },
    explicacion: ([sin, con]) =>
      `Habían llegado ${String(sin.estado.usos.filter(({ aTiempo }) => aTiempo).length)} de ${String(sin.estado.usos.length)}. Que una llamada vuelva quiere decir que la orden está en la cola, y nada más. Las sumas salen con lo que había antes en esa memoria, y CUDA no da ningún error. Esperar el evento de cada trozo cuesta ${tiempo(Math.max(0, total(con) - total(sin)))} más en total y da el resultado bueno.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Cambia el tamaño, los trozos, la memoria, el kernel y la forma de esperar. Con el programa en marcha, pasa a otro stream los trozos que aún no estén encolados o mete una espera.',
  configuracion: plan(2, {
    memoria: 'fijada',
    bytes: 16 * MIB,
    trozos: 4,
    calculo: 'pesado',
    espera: 'por-evento',
    usar: true,
  }),
  horizonte: 400,
  fotogramas: [0],
};

export const ESCENAS = [
  irCalcularVolver,
  mientrasUnaCalcula,
  laCopiaEscondida,
  trozosDemasiadoPequenos,
  esperarDeMas,
  usarAntesDeTiempo,
  libre,
] as const;

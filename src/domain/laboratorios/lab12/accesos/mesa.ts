/**
 * Mesa de los accesos: cuántos sectores de 32 bytes viajan desde la memoria global para servir la carga
 * de un warp, y cuántos de sus bytes se usan.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { BYTES_POR_SECTOR } from '../comun/sectores.ts';
import { motorDeAccesos } from './motor.ts';
import type { AccionDeAccesos, ConfiguracionDeAccesos, EstadoDeAccesos, SucesoDeAccesos } from './motor.ts';
import type { Lectura } from './lecturas.ts';

type EscenaDeAccesos = Escenario<ConfiguracionDeAccesos, EstadoDeAccesos, AccionDeAccesos>;

const SEMILLA = 12;

const con = (lectura: Lectura, warps = 1): ConfiguracionDeAccesos => ({ lectura, warps, semilla: SEMILLA });

const paso = (elementos: number, desplazamiento = 0): Lectura => ({
  tipo: 'paso',
  paso: elementos,
  bytes: 4,
  desplazamiento,
});

const viajes = (final: Final<EstadoDeAccesos>): number => final.estado.traidos.length;

const enViajes = (cuantos: number): string => (cuantos === 1 ? '1 viaje' : `${cuantos} viajes`);

/** Bytes que lee un warp de 32 carriles con cargas de 4 bytes, si no hay dos que lean lo mismo. */
const LEIDOS = 32 * 4;

const comparar = (una: number, otra: number): number => {
  if (una > otra) return 0;
  return una < otra ? 1 : 2;
};

const todosEnUnaLinea: EscenaDeAccesos = {
  id: 'todos-en-una-linea',
  titulo: 'Todos en una línea',
  invitacion:
    'Cada carril lee un `float`, y los 32 están seguidos en la memoria. Antes de lanzar la carga, mira en qué línea cae cada carril.',
  configuracion: con(paso(1)),
  horizonte: 10,
  fotogramas: [0, 1, 5],
  prediccion: {
    pregunta: '¿Cuántos viajes a la memoria hacen falta para los 32 carriles?',
    opciones: ['Uno', 'Cuatro', 'Treinta y dos, uno por carril'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      if (viajes(final) === 1) return 0;
      return viajes(final) < 32 ? 1 : 2;
    },
    explicacion: ([final]) =>
      `La memoria no trae 4 bytes: trae sectores de ${BYTES_POR_SECTOR}. En cada uno caben los datos de ocho carriles, así que bastan ${enViajes(viajes(final))}. Quien responde 32 piensa en 32 hilos sueltos, pero la carga la lanza el warp entero, y junta lo que piden sus carriles antes de salir a la memoria. No es uno porque una línea de 128 bytes son cuatro sectores, y cada sector viaja por su cuenta.`,
  },
};

const deCuatroEnCuatro: EscenaDeAccesos = {
  id: 'de-cuatro-en-cuatro',
  titulo: 'De cuatro en cuatro',
  invitacion:
    'Ahora el carril c lee el elemento 4·c. El warp lee otra vez 128 bytes, pero más separados. Fíjate en lo que sobra de cada sector.',
  configuracion: con(paso(4)),
  comparar: { rotulos: ['De cuatro en cuatro', 'Seguidos'], configuracion: con(paso(1)) },
  horizonte: 40,
  fotogramas: [0, 5, 20],
  prediccion: {
    pregunta: '¿Cuántos se usan de cada 100 bytes que viajan al leer de cuatro en cuatro?',
    opciones: ['Los 100', '25', '4'],
    segun: 'las-dos-historias',
    correcta: ([separados]) => {
      const parte = LEIDOS / (viajes(separados) * BYTES_POR_SECTOR);
      if (parte === 1) return 0;
      return parte > 0.1 ? 1 : 2;
    },
    explicacion: ([separados, seguidos]) =>
      `En cada sector caben ocho \`float\` y solo se leen dos. El warp necesita ${enViajes(viajes(separados))} para traer ${viajes(separados) * BYTES_POR_SECTOR} bytes, y usa ${LEIDOS}: la cuarta parte. Con los datos seguidos eran ${enViajes(viajes(seguidos))}. El programa hace las mismas 32 lecturas en los dos casos, y la memoria trabaja el cuádruple.`,
  },
};

const ochoYSesentaYCuatro: EscenaDeAccesos = {
  id: 'ocho-y-sesenta-y-cuatro',
  titulo: 'Paso 8 y paso 64',
  invitacion:
    'Con paso 8, cada carril estrena sector. La otra historia lee con paso 64: los datos están ocho veces más separados.',
  configuracion: con(paso(8)),
  comparar: { rotulos: ['Paso 8', 'Paso 64'], configuracion: con(paso(64)) },
  horizonte: 70,
  fotogramas: [0, 5, 40],
  prediccion: {
    pregunta: '¿Qué lectura hace más viajes?',
    opciones: ['La de paso 8', 'La de paso 64', 'Las dos los mismos'],
    segun: 'las-dos-historias',
    correcta: ([cerca, lejos]) => comparar(viajes(cerca), viajes(lejos)),
    explicacion: ([cerca, lejos]) =>
      `Paso 8: ${enViajes(viajes(cerca))}. Paso 64: ${enViajes(viajes(lejos))}. En cuanto dos carriles vecinos están a 32 bytes, cada uno tiene su propio sector, y más de un viaje por carril no se puede hacer. Que los viajes sean los mismos no quiere decir que siempre se tarde lo mismo. En la RTX 4070 Laptop, el paso 8 y el 64 tardan igual, con un 2 % de diferencia, pero con paso 63 se tarda alrededor de un 25 % más. Con un sector cada 512 bytes son 1,6 veces más, y con uno cada 1 KiB, casi el triple. Lo hemos medido y no sabemos la causa.`,
  },
};

const laStructQueSaleCara: EscenaDeAccesos = {
  id: 'la-struct-que-sale-cara',
  titulo: 'La struct que sale cara',
  invitacion:
    'Cada carril lee la x de su partícula. Una partícula son ocho `float` seguidos. En la otra historia, todas las x están juntas en su propio vector.',
  configuracion: con({ tipo: 'particulas', disposicion: 'structs', campos: 1 }),
  comparar: {
    rotulos: ['Un array de structs', 'Un vector por campo'],
    configuracion: con({ tipo: 'particulas', disposicion: 'vectores', campos: 1 }),
  },
  horizonte: 50,
  fotogramas: [0, 5, 40],
  prediccion: {
    pregunta: '¿Cuántas veces más viajes hace el array de structs?',
    opciones: ['Los mismos', 'El doble', 'Ocho veces más'],
    segun: 'las-dos-historias',
    correcta: ([structs, vectores]) => {
      const veces = viajes(structs) / viajes(vectores);
      if (veces === 1) return 0;
      return veces < 4 ? 1 : 2;
    },
    explicacion: ([structs, vectores]) =>
      `Con structs, entre una x y la siguiente hay otros siete campos, y todos viajan: ${enViajes(viajes(structs))}. Con un vector por campo, ocho x comparten sector: ${enViajes(viajes(vectores))}. El programa parece el mismo, \`p[i].x\` frente a \`x[i]\`.`,
  },
};

const laStructEntera: EscenaDeAccesos = {
  id: 'la-struct-entera',
  titulo: 'La struct entera',
  invitacion:
    'Los carriles leen ahora los ocho campos de su partícula, uno detrás de otro. Compara otra vez las dos maneras de guardarlas.',
  configuracion: con({ tipo: 'particulas', disposicion: 'structs', campos: 8 }),
  comparar: {
    rotulos: ['Un array de structs', 'Un vector por campo'],
    configuracion: con({ tipo: 'particulas', disposicion: 'vectores', campos: 8 }),
  },
  horizonte: 120,
  fotogramas: [0, 40, 60],
  prediccion: {
    pregunta: '¿Qué disposición hace más viajes si se lee la partícula entera?',
    opciones: ['El array de structs', 'Un vector por campo', 'Las dos los mismos'],
    segun: 'las-dos-historias',
    correcta: ([structs, vectores]) => comparar(viajes(structs), viajes(vectores)),
    explicacion: ([structs, vectores]) =>
      `Structs: ${enViajes(viajes(structs))}. Vectores: ${enViajes(viajes(vectores))}. Con structs, la x cuesta un sector por carril, pero ese sector trae los otros siete campos, y las siete cargas siguientes ya no salen a la memoria: están en la L1 de su SM. Un vector por campo ahorra viajes cuando el bucle deja campos sin leer, o cuando la struct lleva relleno.`,
  },
};

const desalineado: EscenaDeAccesos = {
  id: 'desalineado-por-cuatro-bytes',
  titulo: 'Desalineado por cuatro bytes',
  invitacion:
    'Cuatro warps leen un vector de punta a punta, pero el vector empieza 4 bytes después del principio de una línea. Mira cuántos sectores pide cada warp y cuántos viajan.',
  configuracion: con(paso(1, 4), 4),
  comparar: { rotulos: ['Corrido 4 bytes', 'Alineado'], configuracion: con(paso(1), 4) },
  horizonte: 50,
  fotogramas: [0, 7, 15, 28],
  prediccion: {
    pregunta: '¿Cuántos viajes de más hacen los cuatro warps por leer corridos 4 bytes?',
    opciones: ['Ninguno', 'Uno en total', 'Uno cada warp'],
    segun: 'las-dos-historias',
    correcta: ([corrido, alineado]) => Math.min(viajes(corrido) - viajes(alineado), 2),
    explicacion: ([corrido, alineado]) =>
      `Cada warp toca cinco sectores en lugar de cuatro, y entre los cuatro piden ${corrido.estado.pedidos} frente a ${alineado.estado.pedidos}. Pero el quinto sector de un warp es el primero del siguiente, que ya no tiene que salir a buscarlo: está en la L1 si los dos warps comparten SM, y si no, en la L2. Viajan ${viajes(corrido)} frente a ${viajes(alineado)}. En un vector de millones de datos, ese sector de más no se nota. En la RTX 4070 Laptop, los 32 desplazamientos posibles tardan lo mismo, con menos de un 4 % entre el que más y el que menos. En la guía de NVIDIA, una V100 que copia un vector corrido pierde alrededor de un 10 %.`,
  },
};

const unaTablaPequena: EscenaDeAccesos = {
  id: 'una-tabla-pequena',
  titulo: 'Buscar en una tabla',
  invitacion:
    'Cada carril consulta una posición al azar de una tabla de 256 `float`, que ocupa 32 sectores. La otra tabla es 64 veces mayor.',
  configuracion: con({ tipo: 'azar', kibibytes: 1 }),
  comparar: {
    rotulos: ['Tabla de 1 KiB', 'Tabla de 64 KiB'],
    configuracion: con({ tipo: 'azar', kibibytes: 64 }),
  },
  horizonte: 80,
  fotogramas: [0, 10, 25],
  prediccion: {
    pregunta:
      '¿Cuántos viajes ahorra la casualidad en la tabla de 1 KiB, donde hay tantos sectores como carriles?',
    opciones: ['Casi ninguno: cada carril cae en un sector', 'Más o menos un tercio', 'Casi todos'],
    segun: 'las-dos-historias',
    correcta: ([pequena]) => {
      const ahorro = 1 - viajes(pequena) / 32;
      if (ahorro < 0.15) return 0;
      return ahorro < 0.6 ? 1 : 2;
    },
    explicacion: ([pequena, grande]) =>
      `Para que nadie coincidiera, 32 carriles al azar tendrían que repartirse uno por sector, y eso no pasa casi nunca. En esta tirada bastan ${enViajes(viajes(pequena))}. En la tabla de 64 KiB hay 2048 sectores y las coincidencias casi desaparecen: ${enViajes(viajes(grande))}. La media de muchas tiradas en la tabla pequeña es de unos 20.`,
  },
};

const libre: EscenaDeAccesos = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Cambia el paso, el tamaño del dato, el desplazamiento o la forma de guardar las partículas, o mueve la dirección de cualquier carril. Después repite la misma lectura y mira qué viaja.',
  configuracion: con(paso(1)),
  horizonte: 200,
  fotogramas: [0, 5],
};

export const mesaDeAccesos: Mesa<ConfiguracionDeAccesos, EstadoDeAccesos, AccionDeAccesos, SucesoDeAccesos> =
  {
    ficha: {
      id: 'lab12/accesos',
      titulo: 'Accesos a la memoria global',
      resumen:
        'Los 32 carriles de un warp leen a la vez de la memoria global, que solo sabe mandar sectores enteros de 32 bytes. Aquí se cuentan los sectores que viajan y los bytes que sobran.',
      representa: [
        'La memoria global se mueve en sectores de 32 bytes, y el warp junta las lecturas de sus 32 carriles en los sectores distintos que tocan.',
        'Cuatro sectores seguidos son una línea de 128 bytes de la L1 y de la L2, y puede viajar un sector sin los otros tres.',
        'Un sector que ya ha traído un warp está en la L2 para los demás, y no vuelve a viajar.',
        'En la RTX 4070 Laptop de la máquina del libro, un sector ocupa el bus de memoria 1,04 ciclos. De las 2146 lecturas medidas con dos sectores o más por warp, 1921 tardan lo que sale de contar sectores, con menos de un 5 % de diferencia.',
      ],
      omite: [
        'La L1 de cada SM. Un warp mira primero ahí, y lo que ya trajo él u otro warp de su SM no llega a pedirse a la L2. Aquí todo lo que ha viajado se cuenta en la L2. Los viajes a la memoria son los mismos.',
        'El orden de los viajes y su solapamiento: aquí van de uno en uno y en la GPU hay miles en vuelo. Se cuentan sectores, y de ellos sale el caudal, pero no lo que tarda en llegar cada uno.',
        'La L2 real tiene 32 MiB y acaba echando lo que hace tiempo que no se usa. La del modelo no olvida nada, porque lo que se lee aquí no pasa de 128 KiB.',
        'Un warp que pide pocos sectores tarda más de lo que dice el modelo en la RTX 4070 Laptop: con dos, hasta un 39 % más, y con uno solo, casi la mitad más.',
        'Cuando entre un sector y el siguiente hay más de 140 bytes y menos de 256, la RTX 4070 Laptop tarda hasta un 31 % más de lo que dice el modelo. Con 256 justos vuelve a coincidir, con 512 tarda 1,6 veces más y con 1 KiB, casi el triple. Lo hemos medido, pero no sabemos la causa.',
        'Las escrituras, que también viajan en sectores, y los atómicos.',
      ],
      fuentes: [
        { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.4.1, p. 78-79' },
        { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.2.1, p. 43' },
        { recurso: '17-2026-nvidia-nsight-kernel-profiling-guide', lugar: 'p. 35, «sector» y «tag»' },
        { recurso: '17-2013-harris-global-memory-coalescing', lugar: '«Misaligned Data Accesses»' },
        { recurso: '17-2022-mao-coalesced-memory', lugar: '«Introduction»' },
      ],
    },
    motor: motorDeAccesos,
    escenarios: [
      todosEnUnaLinea,
      deCuatroEnCuatro,
      ochoYSesentaYCuatro,
      laStructQueSaleCara,
      laStructEntera,
      desalineado,
      unaTablaPequena,
      libre,
    ],
  };

export default registrar(mesaDeAccesos);

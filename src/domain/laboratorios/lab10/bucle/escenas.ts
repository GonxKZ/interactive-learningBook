/** Las situaciones preparadas de la mesa del bucle. */
import type { Escenario, Final } from '../../nucleo/motor.ts';
import { cifra, contar, enumerar } from '../comun/texto.ts';
import { MICROS } from './estado.ts';
import type { Accion, Configuracion, Estado, Fotograma } from './estado.ts';
import { NIVELES } from './fisica.ts';
import { enMilisegundos } from './palabras.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;
type Fin = Final<Estado>;

const COMUN: Configuracion = {
  politica: 'fijo',
  nivel: 'cornisa',
  paso: 0.01,
  hercios: 60,
  costeDelPaso: 200,
  costeDeDibujar: 3000,
  tope: 0.25,
  tirones: [],
  teclas: [100_000],
  hasta: 800_000,
};

const metros = (cuantos: number): string => `${cifra(cuantos, 2)} m`;
const donde = ({ estado }: Fin): number => estado.actual.x;
const pasosPorFotograma = ({ estado }: Fin): readonly number[] =>
  estado.fotogramas.map(({ pasos }) => pasos.length);
const alturaDelSalto = ({ estado }: Fin): number =>
  Math.max(...estado.fotogramas.flatMap(({ pasos }) => pasos.map(({ cuerpo }) => cuerpo.y)));

/** ¿Ha acabado de pie en la cornisa? */
const haLlegado = ({ estado: { actual } }: Fin): boolean =>
  NIVELES.cornisa.some(({ alto }) => actual.apoyado && actual.y === alto);

const UN_SESENTAVO = 1 / 60;

const unPasoPorFotograma: Escena = {
  id: 'un-paso-por-fotograma',
  titulo: 'Un paso por fotograma',
  invitacion:
    'Este bucle da un paso en cada fotograma y no mira el reloj. Es el mismo programa en dos pantallas: mira quién corre más.',
  configuracion: {
    ...COMUN,
    politica: 'atado',
    nivel: 'llano',
    paso: UN_SESENTAVO,
    teclas: [],
    hasta: 500_000,
  },
  comparar: {
    rotulos: ['Pantalla de 60 Hz', 'Pantalla de 144 Hz'],
    configuracion: {
      ...COMUN,
      politica: 'atado',
      nivel: 'llano',
      paso: UN_SESENTAVO,
      teclas: [],
      hasta: 500_000,
      hercios: 144,
    },
  },
  horizonte: 240,
  fotogramas: [0, 45, 90],
  prediccion: {
    pregunta: '¿Dónde está el personaje en cada pantalla después de medio segundo?',
    opciones: [
      'En el mismo sitio en las dos',
      'Bastante más lejos en la de 144 Hz',
      'Bastante más lejos en la de 60 Hz',
    ],
    segun: 'las-dos-historias',
    correcta: ([lenta, rapida]) => {
      const razon = donde(rapida) / donde(lenta);
      if (razon > 1.2) return 1;
      return razon < 0.8 ? 2 : 0;
    },
    explicacion: ([lenta, rapida]) =>
      `En la de 60 Hz ha recorrido ${metros(donde(lenta))}, y en la de 144, ${metros(donde(rapida))}. ` +
      'Cada paso mueve al personaje lo mismo, y la pantalla rápida pide más pasos en el mismo tiempo. ' +
      'Los juegos de la NES o del Apple II podían permitírselo, porque cada uno se escribía para una sola máquina. En un PC más rápido, un juego así corre más, y por eso algunos traían un botón para ir más despacio.',
  },
};

const pasoVariable: Escena = {
  id: 'paso-variable',
  titulo: 'El salto que no llega',
  invitacion:
    'Ahora cada paso dura lo que haya durado el fotograma. La tecla se pulsa a los 100 ms en las dos pantallas. Mira hasta dónde sube cada salto.',
  configuracion: { ...COMUN, politica: 'variable' },
  comparar: {
    rotulos: ['Pantalla de 60 Hz', 'Pantalla de 30 Hz'],
    configuracion: { ...COMUN, politica: 'variable', hercios: 30 },
  },
  horizonte: 180,
  fotogramas: [0, 60, 90, 144],
  prediccion: {
    pregunta: '¿En qué pantalla consigue subirse a la cornisa, que está a 1,5 metros?',
    opciones: ['En las dos', 'Solo en la de 60 Hz', 'Solo en la de 30 Hz', 'En ninguna'],
    segun: 'las-dos-historias',
    correcta: ([rapida, lenta]) => {
      if (haLlegado(rapida)) return haLlegado(lenta) ? 0 : 1;
      return haLlegado(lenta) ? 2 : 3;
    },
    explicacion: ([rapida, lenta]) =>
      `El salto sube ${metros(alturaDelSalto(rapida))} en la de 60 Hz y ${metros(alturaDelSalto(lenta))} en la de 30. ` +
      'El paso multiplica la velocidad por el tiempo como si no cambiara durante todo el paso, y al subir cambia sin parar. Con pasos más largos, el error es mayor. ' +
      'La velocidad de carrera sí es la misma en las dos, y por eso el fallo tarda en verse: aparece en un salto justo, y solo en algunas máquinas.',
  },
};

const TIRON = 150_000;
const CON_TIRON: Configuracion = {
  ...COMUN,
  nivel: 'muro',
  teclas: [],
  tirones: [{ desde: 240_000, dura: TIRON }],
  hasta: 500_000,
};

const elTiron: Escena = {
  id: 'el-tiron',
  titulo: 'Un tirón delante del muro',
  invitacion:
    'Justo antes de llegar al muro, la máquina se entretiene 150 ms. Mira cuánto dura el paso siguiente con cada bucle.',
  configuracion: { ...CON_TIRON, politica: 'variable' },
  comparar: {
    rotulos: ['Paso variable', 'Paso fijo de 10 ms'],
    configuracion: CON_TIRON,
  },
  horizonte: 120,
  fotogramas: [0, 45, 48, 60],
  prediccion: {
    pregunta: '¿Qué le pasa al personaje con el paso variable?',
    opciones: [
      'Choca con el muro, un poco más tarde',
      'Se para 150 ms y después choca',
      'Aparece al otro lado del muro',
    ],
    segun: 'las-dos-historias',
    correcta: ([variable]) => (NIVELES.muro.some(({ hasta }) => donde(variable) >= hasta) ? 2 : 0),
    explicacion: ([variable, fijo]) => {
      const largo = Math.max(...variable.estado.fotogramas.flatMap(({ pasos }) => pasos.map(({ dt }) => dt)));
      const deGolpe = Math.max(...pasosPorFotograma(fijo));
      return (
        `El paso de después del tirón dura ${enMilisegundos(largo)} y mueve al personaje más de lo que mide el muro. Antes estaba delante y después está detrás, y en ninguno de los dos momentos lo toca. ` +
        `Con el paso fijo, ese tiempo y lo que había en el acumulador dan para ${contar(deGolpe, 'paso', 'pasos')} de 10 ms, y uno de ellos sí lo encuentra.`
      );
    },
  },
};

/** Lo que dura el último paso del segundo fotograma, el primero que tiene tiempo que repartir. */
const ultimoTrozo = ({ estado }: Fin): number => estado.fotogramas[1]?.pasos.at(-1)?.dt ?? 0;

/** La tecla se pulsa al poco de empezar un fotograma en las dos pantallas, y así el salto sale del mismo instante. */
const A_TROZOS: Configuracion = {
  ...COMUN,
  politica: 'semifijo',
  nivel: 'llano',
  teclas: [75_000],
  hasta: 370_000,
};

const elUltimoTrozo: Escena = {
  id: 'el-ultimo-trozo',
  titulo: 'Pasos cortos, y uno con lo que sobra',
  invitacion:
    'Este bucle nunca da pasos de más de 10 ms: parte el tiempo en trozos y el último dura lo que quede. Compara la altura en las dos pantallas.',
  configuracion: A_TROZOS,
  comparar: {
    rotulos: ['Pantalla de 60 Hz', 'Pantalla de 30 Hz'],
    configuracion: { ...A_TROZOS, hercios: 30 },
  },
  horizonte: 140,
  fotogramas: [0, 40, 90],
  prediccion: {
    pregunta: '¿Está el personaje a la misma altura en las dos pantallas mientras va por el aire?',
    opciones: [
      'Sí, con los mismos bits',
      'Casi: se separan unos milímetros',
      'No: se separan varios centímetros',
    ],
    segun: 'las-dos-historias',
    correcta: ([una, otra]) => {
      const separacion = Math.abs(una.estado.actual.y - otra.estado.actual.y);
      if (separacion === 0) return 0;
      return separacion < 0.01 ? 1 : 2;
    },
    explicacion: ([una, otra]) => {
      const separacion = Math.abs(una.estado.actual.y - otra.estado.actual.y);
      return (
        `Se separan ${cifra(separacion * 1000, 1)} mm. Limitar el paso evita los saltos enormes, y a simple vista los dos salen iguales. ` +
        `Pero el último trozo dura ${enMilisegundos(ultimoTrozo(una))} en una pantalla y ${enMilisegundos(ultimoTrozo(otra))} en la otra, y el error de cada paso depende de lo que dura. ` +
        'Basta para que dos máquinas que juegan la misma partida acaben en sitios distintos.'
      );
    },
  },
};

const pasoFijo: Escena = {
  id: 'paso-fijo',
  titulo: 'Pasos siempre iguales',
  invitacion:
    'El tiempo que pasa va al acumulador, y de ahí salen pasos de 10 ms. Lo que sobra espera. Fíjate en cuántos pasos da cada fotograma.',
  configuracion: COMUN,
  comparar: {
    rotulos: ['Pantalla de 60 Hz', 'Pantalla de 30 Hz'],
    configuracion: { ...COMUN, hercios: 30 },
  },
  horizonte: 200,
  fotogramas: [0, 20, 100, 174],
  prediccion: {
    pregunta:
      '¿Cuántos pasos de 10 ms da cada fotograma en la pantalla de 60 Hz, que enseña uno cada 16,7 ms?',
    opciones: ['Siempre uno', 'Siempre dos', 'Unas veces uno y otras dos'],
    segun: 'las-dos-historias',
    correcta: ([una]) => {
      const cuantos = new Set(pasosPorFotograma(una).slice(1));
      if (cuantos.size > 1) return 2;
      return cuantos.has(1) ? 0 : 1;
    },
    explicacion: ([una, otra]) => {
      const saltaEn = ({ estado }: Fin): number =>
        estado.fotogramas.flatMap(({ pasos }) => pasos).find(({ salta }) => salta)?.numero ?? 0;
      return (
        `Los primeros dan ${enumerar(pasosPorFotograma(una).slice(1, 7).map(String))}: uno, y otro más cuando lo que sobra se junta. ` +
        `El salto sube ${metros(alturaDelSalto(una))} en las dos pantallas y llega a la cornisa, porque todos los pasos duran lo mismo. ` +
        `Queda una diferencia: el teclado se mira una vez por fotograma, y el salto empieza en el paso ${cifra(saltaEn(una))} en una y en el ${cifra(saltaEn(otra))} en la otra. ` +
        'Para que dos máquinas jueguen la misma partida hay que mandar también en qué paso se pulsó cada tecla.'
      );
    },
  },
};

/** Lo que va por detrás del reloj lo que dibuja cada fotograma, una vez dado el primer paso. */
const retrasos = ({ estado }: Fin): readonly number[] => {
  const primero = estado.fotogramas.findIndex(({ pasos }) => pasos.length > 0);
  return estado.fotogramas
    .slice(primero)
    .flatMap(({ leidoEn, dibujo }) => (dibujo === null ? [] : [leidoEn / MICROS - dibujo.instante]));
};

/** El mayor número de fotogramas seguidos que enseñan exactamente lo mismo. */
function mayorPausa(fotogramas: readonly Fotograma[]): number {
  let racha = 0;
  let mayor = 0;
  let antes: number | undefined;
  for (const { dibujo } of fotogramas) {
    racha = dibujo?.x === antes ? racha + 1 : 1;
    antes = dibujo?.x;
    mayor = Math.max(mayor, racha);
  }
  return mayor;
}

const DESPACIO: Configuracion = { ...COMUN, nivel: 'llano', paso: 0.05, hasta: 500_000 };

const entreDosPasos: Escena = {
  id: 'entre-dos-pasos',
  titulo: 'Dibujar entre dos pasos',
  invitacion:
    'La física da un paso cada 50 ms y la pantalla enseña tres imágenes en ese tiempo. Mira qué se dibuja en las que no hay ningún paso nuevo.',
  configuracion: DESPACIO,
  comparar: {
    rotulos: ['Se dibuja el último paso', 'Se dibuja entre los dos últimos'],
    configuracion: { ...DESPACIO, politica: 'interpolado' },
  },
  horizonte: 100,
  fotogramas: [0, 20, 40, 69],
  prediccion: {
    pregunta: '¿Cuánto va por detrás del reloj lo que se dibuja cuando se ve suave?',
    opciones: ['Nada', 'Entre nada y un paso, según el fotograma', 'Un paso entero, siempre'],
    segun: 'las-dos-historias',
    correcta: ([, interpolado]) => {
      const suyos = retrasos(interpolado);
      const [menor, mayor] = [Math.min(...suyos), Math.max(...suyos)];
      if (mayor < 0.001) return 0;
      return mayor - menor < 0.001 ? 2 : 1;
    },
    explicacion: ([ultimo, interpolado]) => {
      const deUno = retrasos(ultimo);
      return (
        `Al leer el reloj, va siempre ${enMilisegundos(Math.max(...retrasos(interpolado)))} por detrás. Para dibujar entre dos pasos hacen falta los dos, así que se enseña el pasado. ` +
        `Dibujar el último tal cual va entre ${enMilisegundos(Math.min(...deUno))} y ${enMilisegundos(Math.max(...deUno))} por detrás, según el fotograma, y enseña la misma imagen hasta ${contar(mayorPausa(ultimo.estado.fotogramas), 'vez', 'veces')} seguidas. Eso es lo que se ve como un temblor. ` +
        'DOOM daba 35 pasos por segundo, y las notas que acompañan a su código avisan de que eso complica dibujarlo a 60.'
      );
    },
  },
};

const LENTA: Configuracion = {
  ...COMUN,
  nivel: 'llano',
  teclas: [],
  costeDelPaso: 12_000,
  costeDeDibujar: 4000,
  tope: null,
  hasta: 600_000,
};

const noDaTiempo: Escena = {
  id: 'no-da-tiempo',
  titulo: 'Cuando no da tiempo',
  invitacion:
    'En esta máquina, calcular un paso de 10 ms cuesta 12 ms. Mira cuántos pasos tiene que dar cada fotograma para ponerse al día.',
  configuracion: LENTA,
  comparar: {
    rotulos: ['Sin tope', 'Con un tope de 50 ms'],
    configuracion: { ...LENTA, tope: 0.05 },
  },
  horizonte: 120,
  fotogramas: [0, 20, 40, 60],
  prediccion: {
    pregunta:
      '¿Qué pasa con los fotogramas siguientes, sin tope, si cada uno tarda un poco más de lo que simula?',
    opciones: [
      'Van todos con ese mismo retraso',
      'Cada uno tarda más que el anterior',
      'Se recupera a los pocos fotogramas',
    ],
    segun: 'las-dos-historias',
    correcta: ([sinTope]) => {
      const lapsos = sinTope.estado.fotogramas.slice(1).map(({ lapso }) => lapso);
      const [primero = 0] = lapsos;
      const ultimo = lapsos.at(-1) ?? 0;
      if (ultimo > 3 * primero) return 1;
      return ultimo > primero ? 0 : 2;
    },
    explicacion: ([sinTope, conTope]) => {
      const tirado = conTope.estado.fotogramas.reduce((suma, { recortado }) => suma + recortado, 0);
      return (
        `Los fotogramas dan ${enumerar(pasosPorFotograma(sinTope).slice(1).map(String))} pasos. Cada uno tiene que simular lo que ha tardado el anterior, y tarda más en hacerlo. Se le llama la espiral de la muerte. ` +
        `Con un tope de 50 ms ninguno pasa de ${contar(Math.max(...pasosPorFotograma(conTope)), 'paso', 'pasos')}. A cambio, la partida va a cámara lenta: de los ${enMilisegundos(conTope.estado.leido)} que ha leído en el reloj ha tirado ${enMilisegundos(tirado)}, y esos no los vive nunca. ` +
        'Fiedler usa un tope de 250 ms, y el arreglo de verdad es que calcular un paso cueste menos de lo que dura.'
      );
    },
  },
};

/** Un paso que cabe dos veces en una imagen junto al dibujo, y otro que por una décima ya no cabe. */
const POR_LOS_PELOS: Configuracion = { ...LENTA, costeDelPaso: 6300, hasta: 1_000_000 };
const POR_UNA_DECIMA: Configuracion = { ...POR_LOS_PELOS, costeDelPaso: 6400 };

/** Las imágenes que se ven en un segundo cuando el bucle ya se ha estabilizado. */
function imagenesPorSegundo({ estado }: Fin): number {
  const visibles = estado.fotogramas.flatMap(({ dibujo }) => dibujo?.visibleEn ?? []).slice(-20);
  const [primera = 0] = visibles;
  return Math.round(((visibles.length - 1) * MICROS) / ((visibles.at(-1) ?? 0) - primera));
}

const unaDecimaDeMas: Escena = {
  id: 'una-decima-de-mas',
  titulo: 'Una décima de milisegundo de más',
  invitacion:
    'Los pasos son de 10 ms y dibujar cuesta 4. La pantalla cambia de imagen 60 veces por segundo, y lo que no llega a tiempo espera a la siguiente.',
  configuracion: POR_LOS_PELOS,
  comparar: {
    rotulos: ['El paso cuesta 6,3 ms', 'El paso cuesta 6,4 ms'],
    configuracion: POR_UNA_DECIMA,
  },
  horizonte: 240,
  fotogramas: [0, 20, 60, 120],
  prediccion: {
    pregunta: '¿Cuántas imágenes por segundo se ven con pasos de 6,4 ms, si con 6,3 se ven 60?',
    opciones: ['Las mismas', '59, casi las mismas', '30'],
    segun: 'las-dos-historias',
    correcta: ([, decima]) => {
      const cuantas = imagenesPorSegundo(decima);
      if (cuantas >= 60) return 0;
      return cuantas > 45 ? 1 : 2;
    },
    explicacion: ([pelos, decima]) =>
      `A 60 imágenes por segundo hay fotogramas de un paso y fotogramas de dos. Con dos pasos de 6,3 y el dibujo son 16,6 ms, y una imagen dura 16,7. Con 6,4 son 16,8, esa imagen llega tarde y espera a la siguiente. ` +
      `El tiempo de esa espera también hay que simularlo, así que el fotograma que viene da ${contar(Math.max(...pasosPorFotograma(decima)), 'paso', 'pasos')} y tampoco llega. De ${cifra(imagenesPorSegundo(pelos))} imágenes por segundo se pasa a ${cifra(imagenesPorSegundo(decima))}, y ya no se vuelve.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Tu bucle',
  invitacion:
    'Pulsa la tecla cuando quieras, entretén a la máquina y cambia el bucle. Encuentra un salto que llegue a la cornisa y un tirón que lo estropee.',
  configuracion: { ...COMUN, politica: 'interpolado', paso: 0.02, teclas: [], hasta: 1_000_000 },
  horizonte: 200,
  fotogramas: [0, 60],
};

export const escenas: readonly [Escena, ...Escena[]] = [
  unPasoPorFotograma,
  pasoVariable,
  elTiron,
  elUltimoTrozo,
  pasoFijo,
  entreDosPasos,
  noDaTiempo,
  unaDecimaDeMas,
  libre,
];

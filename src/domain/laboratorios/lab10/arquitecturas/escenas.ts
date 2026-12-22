/** Las situaciones preparadas de la mesa de las arquitecturas. */
import type { Escenario, Final } from '../../nucleo/motor.ts';
import { cifra, contar, tamano } from '../comun/texto.ts';
import { COSTURAS } from './costuras.ts';
import { PROGRAMAS } from './disposicion.ts';
import type { IdPrograma } from './disposicion.ts';
import { disposicionDe } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { nivelQueLaGuarda, pisada } from './pisada.ts';
import { particulasDe } from './programas.ts';
import { bytesUsados } from './rastro.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const COMUN: Configuracion = {
  cuantas: 24,
  semilla: 2026,
  clases: 3,
  bytesFrios: 0,
  barajados: false,
  primero: 'objetos',
  conMezcla: false,
  ritmo: 'fotograma',
  pasos: 24,
  bytesDeL1: 1024,
};

const lineasDeUno = ({ estado }: Final<Estado>, cual: IdPrograma): number =>
  estado.programas.find(({ programa }) => programa === cual)?.rastro.lineas.length ?? 0;

/** Lo que se separan las partículas de los programas: en cuántos programas y, como mucho, cuánto. */
function diferencias({ configuracion, programas }: Estado) {
  const [referencia = [], ...otros] = programas.map(({ programa, memoria }) =>
    particulasDe(disposicionDe(configuracion, programa), memoria),
  );
  const separadas = otros.map((suyas) =>
    Math.max(
      ...suyas.map(({ x, y, vx, vy }, cual) => {
        const otra = referencia[cual] ?? { x: Infinity, y: Infinity, vx: Infinity, vy: Infinity };
        return Math.max(...[x - otra.x, y - otra.y, vx - otra.vx, vy - otra.vy].map(Math.abs));
      }),
    ),
  );
  return {
    distintos: separadas.filter((cuanto) => cuanto > 0).length,
    maxima: Math.max(0, ...separadas),
  };
}

const laMismaPecera: Escena = {
  id: 'la-misma-pecera',
  titulo: 'Cinco programas, una pecera',
  invitacion:
    'Deja correr la pecera y cambia de programa cuando quieras. Mira si algo se mueve al cambiar, y qué pasa mientras tanto en la memoria.',
  configuracion: COMUN,
  horizonte: 24,
  fotogramas: [0, 12, 24],
  prediccion: {
    pregunta: '¿En qué se diferencian las partículas de los cinco programas después de 24 fotogramas?',
    opciones: [
      'En los últimos decimales de algunas',
      'En nada: tienen los mismos bits',
      'En el sitio de las que han rebotado',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const { distintos, maxima } = diferencias(estado);
      if (distintos === 0) return 1;
      return maxima < 0.001 ? 0 : 2;
    },
    explicacion: ([{ estado }]) => {
      const { distintos } = diferencias(estado);
      return (
        `Después de ${estado.fotograma} fotogramas, ${distintos === 0 ? 'ningún programa tiene un solo bit distinto' : `hay ${distintos} programas que no coinciden`}. ` +
        'Se suele esperar alguna diferencia en los decimales, porque sumar en otro orden cambia el redondeo. Aquí a cada partícula se le hacen las mismas cuentas y en el mismo orden. Lo que cambia es a qué partícula le toca antes, y eso da igual: los empujones se han calculado antes de mover a ninguna.'
      );
    },
  },
};

const queLee: Escena = {
  id: 'que-lee-cada-fotograma',
  titulo: 'Una vuelta del bucle, partícula a partícula',
  invitacion:
    'Cada paso es una partícula. Sigue con la vista por dónde va leyendo cada programa y qué parte de cada línea aprovecha.',
  configuracion: { ...COMUN, ritmo: 'visita', pasos: 1 },
  comparar: {
    rotulos: ['Objetos con método virtual', 'Un array por campo'],
    configuracion: { ...COMUN, ritmo: 'visita', pasos: 1, primero: 'campos' },
  },
  horizonte: 24,
  fotogramas: [0, 1, 2, 12, 24],
  prediccion: {
    pregunta: '¿Cuántas líneas de caché toca cada programa para mover las mismas 24 partículas?',
    opciones: [
      'Las mismas, porque son los mismos números',
      'Los objetos, unas pocas más, por los punteros',
      'Los objetos, el doble',
    ],
    segun: 'las-dos-historias',
    correcta: ([objetos, campos]) => {
      const razon = lineasDeUno(objetos, 'objetos') / Math.max(1, lineasDeUno(campos, 'campos'));
      if (razon > 1.75) return 2;
      return razon > 1 ? 1 : 0;
    },
    explicacion: ([objetos, campos]) => {
      const suyas = lineasDeUno(objetos, 'objetos');
      const otras = lineasDeUno(campos, 'campos');
      const usados = (final: Final<Estado>, cual: IdPrograma): number => {
        const rastro = final.estado.programas.find(({ programa }) => programa === cual)?.rastro;
        return rastro === undefined ? 0 : bytesUsados(rastro) / Math.max(1, rastro.lineas.length);
      };
      return (
        `Los objetos tocan ${cifra(suyas)} líneas y los arrays, ${cifra(otras)}. ` +
        'Contar solo los punteros se queda corto, porque la memoria viaja en líneas de 64 bytes enteras. ' +
        `Con cada objeto vienen también su color, su edad y la cabecera de \`malloc\`, y de cada línea se usan ${cifra(usados(objetos, 'objetos'))} bytes. ` +
        `En los arrays, lo que está al lado de una \`x\` es otra \`x\`: se usan ${cifra(usados(campos, 'campos'))}.`
      );
    },
  },
};

const BYTES_QUE_ESTORBAN = 32;

const elCampoQueEstorba: Escena = {
  id: 'el-campo-que-estorba',
  titulo: 'El campo que nadie lee',
  invitacion:
    'En la segunda historia, cada partícula guarda 32 bytes más, que solo lee el dibujo. Mira qué programas lo notan al mover las partículas.',
  configuracion: { ...COMUN, cuantas: 32, primero: 'tabla', pasos: 2 },
  comparar: {
    rotulos: ['Sin el campo', 'Con 32 bytes más'],
    configuracion: { ...COMUN, cuantas: 32, primero: 'tabla', pasos: 2, bytesFrios: BYTES_QUE_ESTORBAN },
  },
  horizonte: 2,
  fotogramas: [0, 2],
  prediccion: {
    pregunta: '¿Cuántos de los cinco programas tocan más líneas con esos 32 bytes que no leen?',
    opciones: [
      'Ninguno, porque no los leen',
      'Tres: los que guardan juntos todos los datos de una partícula',
      'Los cinco',
    ],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => {
      const cuantos = PROGRAMAS.filter((cual) => lineasDeUno(con, cual) > lineasDeUno(sin, cual)).length;
      // Con otro número no acierta ninguna, y la escena no se construye.
      return [0, 3, 5].indexOf(cuantos);
    },
    explicacion: ([sin, con]) => {
      const de = (cual: IdPrograma): string =>
        `${cifra(lineasDeUno(sin, cual))} a ${cifra(lineasDeUno(con, cual))}`;
      return (
        `La tabla en C y el variant pasan de ${de('tabla')} líneas, y los objetos, de ${de('objetos')}. En los tres, lo que hace falta de una partícula queda más lejos de lo que hace falta de la siguiente, y en cada línea caben menos. ` +
        `Los arrays por campo (de ${de('campos')}) y el ECS (de ${de('ecs')}) tienen lo del dibujo en otro array, al que no van.`
      );
    },
  },
};

/** Con cuántas partículas deja un programa de caber en la L1 de un Zen 4: la última que cabe. */
function ultimaQueCabe({ configuracion, poblacion }: Estado, programa: IdPrograma): number {
  const cabe = (cuantas: number): boolean =>
    nivelQueLaGuarda(pisada(programa, { ...configuracion, cuantas }).lineas) === 'L1d';
  let dentro = 0;
  let fuera = poblacion;
  while (fuera - dentro > 1) {
    const medio = Math.floor((dentro + fuera) / 2);
    if (cabe(medio)) dentro = medio;
    else fuera = medio;
  }
  return dentro;
}

const cuandoNoCabe: Escena = {
  id: 'cuando-no-cabe',
  titulo: 'Hasta que deja de caber',
  invitacion:
    'En cada paso hay el doble de partículas. Fíjate en qué programa se sale antes de L1, de L2 y de L3.',
  configuracion: { ...COMUN, ritmo: 'duplicar', pasos: 14 },
  horizonte: 14,
  fotogramas: [0, 3, 5, 9, 14],
  prediccion: {
    pregunta:
      '¿Con cuántas partículas deja de caber en los 32 KiB de L1 lo que recorre el programa de objetos?',
    opciones: [
      'Con unas 1170, porque de cada una usa 28 bytes',
      'Con unas 585, porque una chispa ocupa 56 bytes',
      'Con menos de 500',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const cuantas = ultimaQueCabe(estado, 'objetos');
      if (cuantas > 1000) return 0;
      return cuantas > 500 ? 1 : 2;
    },
    explicacion: ([{ estado }]) =>
      `Contando líneas, caben hasta ${cifra(ultimaQueCabe(estado, 'objetos'))}. Dividir 32 KiB entre lo que mide un objeto olvida tres cosas: ` +
      '`malloc` pone una cabecera delante de cada objeto y lo redondea a 64 u 80 bytes, la caché guarda líneas enteras aunque se use la mitad, y el array de punteros también se recorre. ' +
      `En la tabla en C caben ${cifra(ultimaQueCabe(estado, 'tabla'))}; en el ECS, ${cifra(ultimaQueCabe(estado, 'ecs'))}, y en los arrays por campo, ${cifra(ultimaQueCabe(estado, 'campos'))}.`,
  },
};

/** Bytes de cada elemento en los programas que mezclan las clases en un solo array. */
const bytesPorElemento = ({ configuracion }: Estado, programa: IdPrograma): number => {
  const { bloques, fichas } = disposicionDe(configuracion, programa);
  return (bloques.find(({ guarda }) => guarda === 'elementos')?.bytes ?? 0) / Math.max(1, fichas.length);
};

const unTipoMas: Escena = {
  id: 'un-tipo-mas',
  titulo: 'Llega una clase nueva',
  invitacion:
    'La metralla guarda 16 bytes suyos, el humo 8 y la chispa 4. En la segunda historia hay brasas, una cuarta clase de partícula. Mira qué ha crecido en cada memoria y cuánto código ha costado en cada programa.',
  configuracion: { ...COMUN, primero: 'variante', pasos: 4 },
  comparar: {
    rotulos: ['Tres clases', 'Cuatro clases'],
    configuracion: { ...COMUN, primero: 'variante', pasos: 4, clases: 4 },
  },
  horizonte: 4,
  fotogramas: [0, 4],
  prediccion: {
    pregunta: '¿Cuánto crece cada elemento del `variant` con la brasa, que trae 12 bytes suyos?',
    opciones: ['12 bytes, los que trae la brasa', '4 bytes, por el índice', 'Nada'],
    segun: 'las-dos-historias',
    correcta: ([tres, cuatro]) => {
      const crece = bytesPorElemento(cuatro.estado, 'variante') - bytesPorElemento(tres.estado, 'variante');
      if (crece === 0) return 2;
      return crece > 4 ? 0 : 1;
    },
    explicacion: ([tres, cuatro]) =>
      `Con tres clases mide ${cifra(bytesPorElemento(tres.estado, 'variante'))} bytes y con cuatro, ${cifra(bytesPorElemento(cuatro.estado, 'variante'))}. ` +
      'Todos los elementos reservan sitio para la clase más grande, que sigue siendo la metralla. Una chispa ya pagaba 12 bytes que no usa. ' +
      `Lo que cambia es el código: hay que añadir ${contar(COSTURAS.objetos.lineas, 'línea', 'líneas')} en los objetos, ${cifra(COSTURAS.campos.lineas)} en los arrays por campo, ${cifra(COSTURAS.tabla.lineas)} en la tabla, ${cifra(COSTURAS.variante.lineas)} en el variant y ${cifra(COSTURAS.ecs.lineas)} en el ECS. Allí una brasa junta el freno del humo y la ligereza de la metralla, y los sistemas ya sabían qué hacer con los dos. ` +
      'Aparte, en todos hay que escribir la regla de la brasa y decir qué guarda ella sola. En la tabla en C, la regla ya va en una de esas líneas.',
  },
};

/** Cuánto salta el programa de una línea a la siguiente que toca por primera vez, de media. */
function saltoMedio({ estado }: Final<Estado>): number {
  const { configuracion } = estado;
  const { bloques, visitas } = disposicionDe(configuracion, 'objetos');
  const donde = new Map(bloques.map(({ id, direccion }) => [id, direccion]));
  const paradas = visitas.map(({ particula }) => donde.get(`objeto-${particula}`) ?? 0);
  const saltos = paradas.slice(1).map((parada, lugar) => Math.abs(parada - (paradas[lugar] ?? 0)));
  return saltos.reduce((suma, salto) => suma + salto, 0) / Math.max(1, saltos.length);
}

const objetosDesperdigados: Escena = {
  id: 'objetos-desperdigados',
  titulo: 'Los mismos objetos, en otro orden',
  invitacion:
    'En la segunda historia, el programa lleva un rato creando y destruyendo: los objetos están donde estaban, pero los punteros van en otro orden. Sigue el camino que hace por la memoria.',
  configuracion: { ...COMUN, ritmo: 'visita', pasos: 1 },
  comparar: {
    rotulos: ['Recién creados', 'Desordenados'],
    configuracion: { ...COMUN, ritmo: 'visita', pasos: 1, barajados: true },
  },
  horizonte: 24,
  fotogramas: [0, 4, 24],
  prediccion: {
    pregunta: '¿Cuántas líneas más toca el programa cuando los punteros están desordenados?',
    opciones: ['Ninguna', 'Una más por partícula', 'El doble'],
    segun: 'las-dos-historias',
    correcta: ([enOrden, desordenados]) => {
      const suyas = lineasDeUno(enOrden, 'objetos');
      const mas = lineasDeUno(desordenados, 'objetos') - suyas;
      if (mas === 0) return 0;
      return mas < suyas ? 1 : 2;
    },
    explicacion: ([enOrden, desordenados]) =>
      `Toca ${cifra(lineasDeUno(desordenados, 'objetos'))} en los dos casos. Lo que cambia es el camino: de un objeto al siguiente saltaba ${tamano(Math.round(saltoMedio(enOrden)))} y ahora, ${tamano(Math.round(saltoMedio(desordenados)))} de media. ` +
      'Un procesador se adelanta a pedir líneas cuando reconoce el camino, y uno desordenado le cuesta más. Por eso contar líneas no basta para saber cuánto tarda: hay que medirlo.',
  },
};

const ecsYObjetos: Escena = {
  id: 'ecs-y-objetos-juntos',
  titulo: 'Las dos cosas en el mismo programa',
  invitacion:
    'Un sexto programa lleva las chispas y el humo en un ECS y la metralla en objetos con método virtual. Compara su memoria con la de los demás.',
  configuracion: { ...COMUN, primero: 'mezcla', conMezcla: true, pasos: 12 },
  horizonte: 12,
  fotogramas: [0, 12],
  prediccion: {
    pregunta: '¿Salen las mismas partículas si unas van en un ECS y otras en objetos?',
    opciones: [
      'No: hay que elegir una arquitectura para todo el programa',
      'Casi: se separan un poco en cada fotograma',
      'Sí, con los mismos bits',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const { distintos, maxima } = diferencias(estado);
      if (distintos === 0) return 2;
      return maxima < 0.001 ? 1 : 0;
    },
    explicacion: ([{ estado }]) =>
      `Después de ${estado.fotograma} fotogramas, los ${estado.programas.length} programas ${diferencias(estado).distintos === 0 ? 'tienen los mismos bits' : 'no coinciden'}. ` +
      'La orientación a objetos, los datos por campos y los ECS se cuentan a veces como etapas, y parece que haya que quedarse con la última. Son maneras de colocar datos, y cada parte del programa puede usar la suya.',
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Tu pecera',
  invitacion:
    'Cambia cuántas partículas hay, qué guardan y cómo están puestas. Busca una pecera en la que los objetos toquen menos líneas que la tabla en C.',
  configuracion: { ...COMUN, clases: 4, bytesFrios: 16, pasos: 24 },
  horizonte: 24,
  fotogramas: [0, 12],
};

export const escenas: readonly [Escena, ...Escena[]] = [
  laMismaPecera,
  queLee,
  elCampoQueEstorba,
  cuandoNoCabe,
  unTipoMas,
  objetosDesperdigados,
  ecsYObjetos,
  libre,
];

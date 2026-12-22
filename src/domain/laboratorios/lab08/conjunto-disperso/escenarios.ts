/** Las escenas de la mesa. Los números de las explicaciones salen siempre de los finales. */
import { L1D_ZEN4 } from '../comun/geometria.ts';
import { cuantas, enumerar } from '../comun/texto.ts';
import { elementos } from './modelo.ts';
import type { Handle, Operacion } from './modelo.ts';
import type { Configuracion, Escena, Estado } from './tipos.ts';

const VACIO: Configuracion = {
  estructura: 'disperso',
  universo: 16,
  sinLimpiar: false,
  semilla: 1,
  handles: false,
  generacion: 0,
  casillas: 16,
  inicial: [],
  programa: [],
  geometria: L1D_ZEN4,
};

const meter = (...valores: readonly number[]): readonly Operacion[] =>
  valores.map((valor) => ({ tipo: 'meter', valor }));
const quitar = (valor: number): Operacion => ({ tipo: 'quitar', valor });
const contiene = (valor: number): Operacion => ({ tipo: 'contiene', valor });
const crear = (ranura: number): Operacion => ({ tipo: 'crear', ranura });
const RECORRER: Operacion = { tipo: 'recorrer' };
const VACIAR: Operacion = { tipo: 'vaciar' };

/** Lo que costó la operación número `orden`, contando desde cero. */
const cuentasDe = ({ terminadas }: Estado, orden: number) => terminadas[orden]?.cuentas;
const lineasDe = (estado: Estado, orden: number): number => cuentasDe(estado, orden)?.lineas ?? 0;

/** Elementos que caben en una línea de `denso`. */
const POR_LINEA = 16;
/** Con cuántos elementos empieza a tocar más líneas el conjunto disperso que quien siempre toca `lineas`. */
const desdeCuantos = (lineas: number): number => (lineas - 1) * POR_LINEA + 1;

const dosQueSeSenalan: Escena = {
  id: 'dos-que-se-senalan',
  titulo: 'Dos arrays que se señalan',
  invitacion:
    'Mete tres números y pregunta por dos. Fíjate en qué casilla se mira primero y en cómo se comprueba lo que dice.',
  configuracion: { ...VACIO, programa: [...meter(11, 3, 8), contiene(8), contiene(9)] },
  horizonte: 40,
  fotogramas: [0, 3, 9, 11, 13],
  prediccion: {
    pregunta:
      '¿Cuántas casillas de los dos arrays hay que leer para saber si está el 8, que ha sido el último en entrar?',
    opciones: ['Dos', 'Cuatro: la suya y las tres de `denso`', 'Dieciséis: todas las de `disperso`'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      // Una de las lecturas es la de `n`.
      const casillas = (cuentasDe(estado, 3)?.lecturas ?? 0) - 1;
      return casillas === 2 ? 0 : casillas === 4 ? 1 : 2;
    },
    explicacion: ([{ estado }]) =>
      `Preguntar por el 8 cuesta ${cuantas(cuentasDe(estado, 3)?.lecturas ?? 0, 'lectura', 'lecturas')}: \`disperso[8]\`, \`n\` y la casilla de \`denso\` que decía la primera. ` +
      'Quien piensa en una lista espera tener que recorrerla. Aquí la posición está apuntada, y da igual cuántos elementos haya.',
  },
};

const elUltimoTapaElHueco: Escena = {
  id: 'el-ultimo-tapa-el-hueco',
  titulo: 'Quitar uno de en medio',
  invitacion: 'Quita el 3 y sigue a los otros cuatro. Después recorre lo que queda.',
  configuracion: { ...VACIO, inicial: meter(11, 3, 8, 14, 6), programa: [quitar(3), RECORRER, quitar(14)] },
  horizonte: 30,
  fotogramas: [0, 3, 4, 6],
  prediccion: {
    pregunta: '¿Cuántos de los otros cuatro cambian de casilla cuando sale el segundo de los cinco?',
    opciones: ['Ninguno: queda un hueco', 'Uno', 'Los tres que iban detrás'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const antes = [11, 3, 8, 14, 6];
      const recorrido = estado.terminadas[1]?.resultado;
      const despues = recorrido?.tipo === 'recorrido' ? recorrido.elementos : [];
      const movidos = despues.filter((valor, casilla) => antes[casilla] !== valor).length;
      return movidos === 0 ? 0 : movidos === 1 ? 1 : 2;
    },
    explicacion: ([{ estado }]) => {
      const recorrido = estado.terminadas[1]?.resultado;
      const orden = recorrido?.tipo === 'recorrido' ? recorrido.elementos : [];
      return (
        `Al recorrerlo después salen ${enumerar(orden.map(String))}: el 6, que era el último, ocupa el sitio del 3. ` +
        'En un vector ordenado habría que correr a todos los de detrás, y de ahí viene la costumbre. Un conjunto no promete ningún orden, así que se ahorra el trabajo.'
      );
    },
  },
};

const quitarMientrasRecorres: Escena = {
  id: 'quitar-mientras-recorres',
  titulo: 'Quitar mientras se recorre',
  invitacion:
    'Las dos historias quitan los pares del mismo conjunto. Solo cambia por qué extremo empiezan a recorrerlo.',
  configuracion: {
    ...VACIO,
    inicial: meter(4, 7, 8, 3, 12),
    programa: [{ tipo: 'quitar-pares', sentido: 'adelante' }],
  },
  comparar: {
    rotulos: ['Hacia delante', 'Hacia atrás'],
    configuracion: {
      ...VACIO,
      inicial: meter(4, 7, 8, 3, 12),
      programa: [{ tipo: 'quitar-pares', sentido: 'atras' }],
    },
  },
  horizonte: 30,
  fotogramas: [0, 3, 4, 8],
  prediccion: {
    pregunta: '¿Alguna de las dos deja algún par sin quitar?',
    opciones: ['Ninguna', 'La que va hacia delante', 'La que va hacia atrás', 'Las dos'],
    segun: 'las-dos-historias',
    correcta: ([delante, atras]) => {
      const queda = ({ estado }: { readonly estado: Estado }): boolean =>
        elementos(estado.datos).some((valor) => valor % 2 === 0);
      if (queda(delante)) return queda(atras) ? 3 : 1;
      return queda(atras) ? 2 : 0;
    },
    explicacion: ([delante, atras]) =>
      `Hacia delante quedan dentro ${enumerar(elementos(delante.estado.datos).map(String))}; hacia atrás, ${enumerar(elementos(atras.estado.datos).map(String))}. ` +
      'El último tapa el hueco del que sale, y quien va hacia delante pasa a la casilla siguiente sin mirar al recién llegado. Hacia atrás, el que llega ya se había mirado.',
  },
};

const basuraQueNoEngana: Escena = {
  id: 'basura-que-no-engana',
  titulo: 'Memoria sin limpiar',
  invitacion:
    'Nadie ha limpiado la memoria: los dos arrays tienen lo que dejó otro programa. Pregunta por el 3, que no ha entrado nunca, y sigue lo que dice su casilla.',
  configuracion: {
    ...VACIO,
    sinLimpiar: true,
    inicial: meter(5, 11),
    programa: [contiene(3), contiene(6), ...meter(3), contiene(3), VACIAR, contiene(3)],
  },
  horizonte: 40,
  fotogramas: [0, 1, 2, 7],
  prediccion: {
    pregunta:
      '¿Qué contesta el conjunto si se le pregunta por el 3, cuando `disperso[3]` tiene un 0 que nadie ha escrito y `denso[0]` cuenta?',
    opciones: ['Que está', 'Que no está', 'Depende de la basura que haya'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => (estado.terminadas[0]?.resultado.tipo === 'no-esta' ? 1 : 0),
    explicacion: ([{ estado }]) =>
      `Contesta que ${estado.terminadas[0]?.resultado.tipo === 'no-esta' ? 'no está' : 'está'}, después de ${cuantas(cuentasDe(estado, 0)?.comparaciones ?? 0, 'comparación', 'comparaciones')}. ` +
      'La basura puede señalar una casilla de `denso` que cuenta, pero allí hay un elemento de verdad, el 5, y no el 3. Para engañar tendría que haber entrado el 3.',
  },
};

const DISPERSOS = [70, 4000, 900, 3100, 2500];

const recorrerSoloLoQueHay: Escena = {
  id: 'recorrer-solo-lo-que-hay',
  titulo: 'Cinco de 4096',
  invitacion:
    'Cinco elementos entre 4096 posibles, guardados de dos maneras. Recórrelos y vacía el conjunto en las dos, y mira cuántas líneas se encienden.',
  configuracion: { ...VACIO, universo: 4096, inicial: meter(...DISPERSOS), programa: [RECORRER, VACIAR] },
  comparar: {
    rotulos: ['Conjunto disperso', 'Mapa de bits'],
    configuracion: {
      ...VACIO,
      estructura: 'bits',
      universo: 4096,
      inicial: meter(...DISPERSOS),
      programa: [RECORRER, VACIAR],
    },
  },
  horizonte: 40,
  fotogramas: [0, 2, 3],
  prediccion: {
    pregunta:
      '¿Cuál toca menos líneas al recorrer los cinco, el mapa de bits, que ocupa 512 bytes, o el conjunto disperso, que ocupa 32 KiB?',
    opciones: ['El mapa de bits, que es más pequeño', 'El conjunto disperso', 'Las mismas'],
    segun: 'las-dos-historias',
    correcta: ([disperso, bits]) => {
      const diferencia = lineasDe(disperso.estado, 0) - lineasDe(bits.estado, 0);
      if (diferencia === 0) return 2;
      return diferencia > 0 ? 0 : 1;
    },
    explicacion: ([disperso, bits]) =>
      `El conjunto disperso toca ${cuantas(lineasDe(disperso.estado, 0), 'línea', 'líneas')} y el mapa de bits, ${lineasDe(bits.estado, 0)}. Al vaciarlo, ${lineasDe(disperso.estado, 1)} y ${lineasDe(bits.estado, 1)}. ` +
      'El mapa tiene que leer un bit por cada valor posible aunque casi todos estén apagados. El conjunto disperso ocupa mucho más, pero lo que se recorre es `denso`, y ahí solo está lo que hay. ' +
      `Con muchos elementos deja de compensar: a partir de ${desdeCuantos(lineasDe(bits.estado, 0))}, recorrer el mapa toca menos líneas.`,
  },
};

const contraLaTablaHash: Escena = {
  id: 'contra-la-tabla-hash',
  titulo: 'Lo mismo en una tabla hash',
  invitacion:
    'Las mismas preguntas y el mismo recorrido, con el conjunto disperso y con una tabla hash de 64 casillas.',
  configuracion: {
    ...VACIO,
    universo: 4096,
    inicial: meter(...DISPERSOS),
    programa: [contiene(900), contiene(901), RECORRER, VACIAR],
  },
  comparar: {
    rotulos: ['Conjunto disperso', 'Tabla hash'],
    configuracion: {
      ...VACIO,
      estructura: 'hash',
      universo: 4096,
      casillas: 64,
      inicial: meter(...DISPERSOS),
      programa: [contiene(900), contiene(901), RECORRER, VACIAR],
    },
  },
  horizonte: 60,
  fotogramas: [0, 2, 5, 6],
  prediccion: {
    pregunta: '¿Qué estructura toca más líneas al preguntar por el 900, que está dentro?',
    opciones: ['El conjunto disperso', 'La tabla hash', 'Tocan las mismas'],
    segun: 'las-dos-historias',
    correcta: ([disperso, hash]) => {
      const diferencia = lineasDe(disperso.estado, 0) - lineasDe(hash.estado, 0);
      if (diferencia === 0) return 2;
      return diferencia > 0 ? 0 : 1;
    },
    explicacion: ([disperso, hash]) =>
      `Preguntar por el 900 toca ${cuantas(lineasDe(disperso.estado, 0), 'línea', 'líneas')} en el conjunto disperso y ${lineasDe(hash.estado, 0)} en la tabla. ` +
      `Recorrerlo todo, ${lineasDe(disperso.estado, 2)} y ${lineasDe(hash.estado, 2)}. Vaciarlo, ${lineasDe(disperso.estado, 3)} y ${lineasDe(hash.estado, 3)}. ` +
      'El conjunto disperso hace un solo salto, pero `disperso`, `n` y `denso` viven en tres líneas distintas. ' +
      `La tabla recorre todas sus casillas haya lo que haya, y él, una línea por cada ${POR_LINEA} elementos y la de \`n\`. Con pocos toca menos; a partir de ${desdeCuantos(lineasDe(hash.estado, 2))}, más.`,
  },
};

const VIEJO: Handle = { ranura: 3, generacion: 0 };
const RECICLAR: readonly Operacion[] = [
  crear(3),
  { tipo: 'destruir', handle: VIEJO },
  crear(3),
  { tipo: 'usar', handle: VIEJO },
];

const handlesGeneracionales: Escena = {
  id: 'handles-generacionales',
  titulo: 'Un handle de un objeto que ya no está',
  invitacion:
    'Se crea un objeto en la ranura 3, se destruye y se crea otro en la misma ranura. Alguien se quedó con el handle del primero y lo usa.',
  configuracion: {
    ...VACIO,
    handles: true,
    generacion: 8,
    inicial: [crear(0), crear(7)],
    programa: RECICLAR,
  },
  comparar: {
    rotulos: ['Con generación', 'Sin generación'],
    configuracion: {
      ...VACIO,
      handles: true,
      generacion: 0,
      inicial: [crear(0), crear(7)],
      programa: RECICLAR,
    },
  },
  horizonte: 40,
  fotogramas: [0, 3, 9, 12, 13],
  prediccion: {
    pregunta: '¿En cuál de las dos el handle viejo abre el objeto nuevo?',
    opciones: ['En ninguna', 'Con generación', 'Sin generación', 'En las dos'],
    segun: 'las-dos-historias',
    correcta: ([con, sin]) => {
      const abre = ({ estado }: { readonly estado: Estado }): boolean =>
        estado.terminadas.at(-1)?.resultado.tipo === 'vale';
      if (abre(con)) return abre(sin) ? 3 : 1;
      return abre(sin) ? 2 : 0;
    },
    explicacion: ([con, sin]) => {
      const dice = (estado: Estado): string =>
        estado.terminadas.at(-1)?.resultado.tipo === 'vale' ? 'lo abre' : 'no abre nada';
      return (
        `Con generación, el handle viejo ${dice(con.estado)}; sin ella, ${dice(sin.estado)}. ` +
        'Un índice solo dice qué ranura es. La generación dice además cuál de los objetos que han pasado por ella, y por eso no hace falta avisar a quien guarda handles viejos.'
      );
    },
  },
};

const vueltas = (cuantos: number, bits: number): readonly Operacion[] =>
  Array.from({ length: cuantos }, (_, vuelta): readonly Operacion[] => [
    crear(3),
    { tipo: 'destruir', handle: { ranura: 3, generacion: vuelta % 2 ** bits } },
  ]).flat();

const laGeneracionDaLaVuelta: Escena = {
  id: 'la-generacion-da-la-vuelta',
  titulo: 'Una generación de dos bits',
  invitacion:
    'La generación de estos handles tiene solo dos bits. Recicla la misma ranura cuatro veces y prueba con el primer handle que se repartió.',
  configuracion: {
    ...VACIO,
    handles: true,
    generacion: 2,
    programa: [...vueltas(4, 2), crear(3), { tipo: 'usar', handle: VIEJO }],
  },
  horizonte: 80,
  fotogramas: [0, 9, 36, 42],
  prediccion: {
    pregunta: '¿Qué abre el primer handle después de reciclar la ranura cuatro veces?',
    opciones: ['Nada: su objeto ya no existe', 'El objeto que hay ahora en la ranura'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => (estado.terminadas.at(-1)?.resultado.tipo === 'vale' ? 1 : 0),
    explicacion: ([{ estado }]) => {
      const { generacion } = estado.datos.configuracion;
      return (
        `Con ${cuantas(generacion, 'bit', 'bits')} la cuenta vuelve a empezar cada ${2 ** generacion} reciclajes, y el handle ${estado.terminadas.at(-1)?.resultado.tipo === 'vale' ? 'abre un objeto que no es el suyo' : 'no abre nada'}. ` +
        'Más bits lo retrasan y no lo evitan: con ocho pasa a los 256. Algunos programas dejan de usar la ranura cuando se le acaban las generaciones.'
      );
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Elige la estructura, lo que cabe en ella y qué operaciones hacer. Pide las que quieras y en el orden que quieras.',
  configuracion: {
    ...VACIO,
    sinLimpiar: true,
    semilla: 7,
    inicial: meter(2, 13, 6),
    programa: [...meter(10), quitar(13), contiene(13), RECORRER],
  },
  horizonte: 60,
  fotogramas: [0, 4, 8],
};

export const escenarios: readonly [Escena, ...Escena[]] = [
  dosQueSeSenalan,
  elUltimoTapaElHueco,
  quitarMientrasRecorres,
  basuraQueNoEngana,
  recorrerSoloLoQueHay,
  contraLaTablaHash,
  handlesGeneracionales,
  laGeneracionDaLaVuelta,
  libre,
];

/**
 * Una caja de partículas y cinco maneras de volver a una de ellas. La caja crece, pierde partículas y se
 * ordena, y en cada paso se ve a dónde lleva lo que se guardó al principio.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  anadir,
  empezar,
  llevaA,
  MANERAS,
  ordenar,
  particulasDe,
  pedirOtra,
  quitar,
  VIGILADA,
} from './caja.ts';
import type { Bloque, Cambio, Hallazgo, Manera, Mundo, Suceso } from './caja.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

export interface Configuracion {
  /** Las partículas del principio, por casillas. */
  readonly letras: string;
  readonly cabida: number;
  /** Lo que va a pasar si el lector no interviene. */
  readonly guion: readonly Accion[];
}

export interface Estado {
  readonly mundo: Mundo;
  /** Lo que queda del guion. */
  readonly guion: readonly Accion[];
}

export type Accion =
  | { readonly tipo: 'anadir' }
  | { readonly tipo: 'quitar'; readonly posicion: number }
  | { readonly tipo: 'ordenar' }
  | { readonly tipo: 'pedir-otra' };

const enHexadecimal = (direccion: number): string => `\`0x${direccion.toString(16)}\``;
const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const NOMBRES: Readonly<Record<Manera, string>> = {
  direccion: 'la dirección',
  puntero: 'el puntero',
  referencia: 'la referencia',
  indice: 'el índice',
  handle: 'el handle',
};

const QUE_ES: Readonly<Record<Manera, string>> = {
  direccion: 'Es un número. No dice de qué tipo es lo que hay allí ni si alguien lo está usando.',
  puntero:
    'Guarda la misma dirección, y además salió de un trozo de memoria concreto. Solo vale mientras ese trozo exista.',
  referencia: 'Es otro nombre para el objeto con el que se creó, y no se puede cambiar de objeto.',
  indice:
    'Es una posición. La dirección se calcula al usarlo, con el array que tenga la caja en ese momento.',
  handle:
    'Dice un lugar de la tabla y una generación. Si las generaciones coinciden, la tabla da la casilla.',
};

const enumerar = (cosas: readonly string[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

/** A dónde lleva, para poner detrás de «lleva». */
function aDonde({ clase, letra }: Hallazgo): string {
  switch (clase) {
    case 'bien':
      return `a \`${VIGILADA}\``;
    case 'otra':
      return `a \`${letra ?? ''}\`, que es otra partícula`;
    case 'vacia':
      return 'a una casilla vacía';
    case 'liberado':
      return 'a memoria liberada';
    case 'ajena':
      return `a \`${letra ?? ''}\`, que es de otra parte del programa`;
    case 'sin-permiso':
      return 'a un trozo que ya no es el suyo, y usarlo es comportamiento indefinido';
    case 'no-esta':
      return 'a ningún sitio, porque la generación no coincide';
  }
}

const idDeCasilla = ({ bloque, posicion }: { readonly bloque: number; readonly posicion: number }): string =>
  `bloque/${bloque}/${posicion}`;

const loGuardado = ({ guardado }: Mundo, manera: Manera): string => {
  if (manera === 'indice') return String(guardado.indice);
  if (manera === 'handle') return `lugar ${guardado.handle.lugar}, generación ${guardado.handle.generacion}`;
  return enHexadecimal(guardado.direccion);
};

function examinarManera(mundo: Mundo, manera: Manera): PiezaViva {
  const hallazgo = llevaA(mundo, manera);
  const { donde } = hallazgo;
  const flecha = (hacia: string, explicacion: string): RelacionViva => ({
    tipo: 'apunta',
    hacia,
    explicacion,
  });
  const relaciones =
    manera === 'handle'
      ? [flecha(`tabla/${mundo.guardado.handle.lugar}`, 'Es el lugar que tiene que mirar en la tabla.')]
      : donde === null
        ? []
        : [flecha(idDeCasilla(donde), `Lleva ${aDonde(hallazgo)}.`)];
  return {
    id: `manera/${manera}`,
    padre: null,
    nombre: conMayuscula(NOMBRES[manera]),
    ...(manera === 'direccion' ? {} : { termino: manera }),
    valor: loGuardado(mundo, manera),
    explicacion: QUE_ES[manera],
    cifras: [
      { nombre: 'Lleva', valor: aDonde(hallazgo), categoria: 'ilustracion' },
      ...(donde === null
        ? []
        : [
            {
              nombre: 'Casilla',
              valor: `${donde.posicion} del trozo ${donde.bloque}`,
              categoria: 'ilustracion' as const,
            },
          ]),
    ],
    partes: [],
    relaciones,
  };
}

const DE_QUIEN = {
  caja: 'de la caja',
  otra: 'de otra parte del programa',
  libre: 'libre',
} as const;
const duenaDe = ({ duena }: Bloque): string => DE_QUIEN[duena ?? 'libre'];

function examinarBloque(bloque: Bloque): PiezaViva {
  return {
    id: `bloque/${bloque.id}`,
    padre: null,
    nombre: `Trozo ${bloque.id}`,
    valor: `en ${enHexadecimal(bloque.base)}, ${duenaDe(bloque)}`,
    explicacion:
      bloque.duena === null
        ? 'Ya no es de nadie, y puede ocuparlo quien pida memoria.'
        : 'Se pidió de una vez. Cada casilla ocupa 8 bytes, y van seguidas.',
    cifras: [{ nombre: 'Casillas', valor: String(bloque.casillas.length), categoria: 'ilustracion' }],
    partes: bloque.casillas.map((_, posicion) => idDeCasilla({ bloque: bloque.id, posicion })),
    relaciones: [],
  };
}

function examinarCasilla(mundo: Mundo, bloque: Bloque, posicion: number): PiezaViva | null {
  const letra = bloque.casillas[posicion];
  if (letra === undefined) return null;
  const viva = bloque.id === mundo.caja && letra !== null;
  return {
    id: idDeCasilla({ bloque: bloque.id, posicion }),
    padre: `bloque/${bloque.id}`,
    nombre: `Casilla ${posicion} del trozo ${bloque.id}`,
    valor: letra === null ? 'vacía' : `\`${letra}\``,
    explicacion: `Empieza en ${enHexadecimal(bloque.base + posicion * 8)}.`,
    partes: viva ? [`particula/${letra}`] : [],
    relaciones: [],
  };
}

function examinarParticula(mundo: Mundo, letra: string): PiezaViva | null {
  const posicion = particulasDe(mundo).indexOf(letra);
  if (posicion === -1) return null;
  return {
    id: `particula/${letra}`,
    padre: idDeCasilla({ bloque: mundo.caja, posicion }),
    nombre: `La partícula \`${letra}\``,
    valor: `en la casilla ${posicion}`,
    explicacion:
      letra === VIGILADA ? 'Es la que se quiere volver a encontrar.' : 'Es una de las que hay en la caja.',
    partes: [],
    relaciones: [],
  };
}

function examinarLugar({ tabla, caja }: Mundo, cual: number): PiezaViva | null {
  const lugar = tabla[cual];
  if (lugar === undefined) return null;
  const { posicion, generacion } = lugar;
  return {
    id: `tabla/${cual}`,
    padre: 'tabla',
    nombre: `El lugar ${cual}`,
    valor:
      posicion === null ? `libre, generación ${generacion}` : `casilla ${posicion}, generación ${generacion}`,
    explicacion: 'La generación sube cada vez que el lugar se queda sin partícula.',
    partes: [],
    relaciones:
      posicion === null
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: idDeCasilla({ bloque: caja, posicion }),
              explicacion: 'Aquí está ahora la partícula de este lugar.',
            },
          ],
  };
}

function examinarTabla({ tabla }: Mundo): PiezaViva {
  return {
    id: 'tabla',
    padre: null,
    nombre: 'La tabla de los handles',
    valor: `${tabla.filter(({ posicion }) => posicion !== null).length} lugares ocupados de ${tabla.length}`,
    explicacion: 'Dice en qué casilla está cada partícula. Hay que actualizarla siempre que se mueve una.',
    partes: tabla.map((_, lugar) => `tabla/${lugar}`),
    relaciones: [],
  };
}

function examinar({ mundo }: Estado, id: string): PiezaViva | null {
  if (id === 'tabla') return examinarTabla(mundo);
  const manera = MANERAS.find((una) => id === `manera/${una}`);
  if (manera !== undefined) return examinarManera(mundo, manera);
  const letra = /^particula\/([a-z])$/u.exec(id)?.[1];
  if (letra !== undefined) return examinarParticula(mundo, letra);
  const [, clase, uno, dos] = /^(bloque|tabla)\/(0|[1-9]\d*)(?:\/(0|[1-9]\d*))?$/u.exec(id) ?? [];
  if (clase === 'tabla') return dos === undefined ? examinarLugar(mundo, Number(uno)) : null;
  const bloque = mundo.bloques.find((otro) => clase === 'bloque' && otro.id === Number(uno));
  if (bloque === undefined) return null;
  return dos === undefined ? examinarBloque(bloque) : examinarCasilla(mundo, bloque, Number(dos));
}

function narrar(suceso: Suceso): { readonly texto: string; readonly piezas?: readonly string[] } {
  switch (suceso.tipo) {
    case 'crece':
      return {
        texto: `En la caja no cabe otra. Pide otro array de ${suceso.a} casillas en ${enHexadecimal(suceso.base)}, copia las ${suceso.de} partículas y libera el viejo.`,
        piezas: suceso.bloques.map((bloque) => `bloque/${bloque}`),
      };
    case 'entra':
      return {
        texto: `\`${suceso.letra}\` entra en la casilla ${suceso.posicion}. En la tabla le toca el lugar ${suceso.lugar}, con generación ${suceso.generacion}.`,
        piezas: [`particula/${suceso.letra}`, `tabla/${suceso.lugar}`],
      };
    case 'sale':
      return {
        texto: `\`${suceso.letra}\` se va de la casilla ${suceso.posicion}. Su lugar en la tabla, el ${suceso.lugar}, sube de generación.`,
        piezas: [`tabla/${suceso.lugar}`],
      };
    case 'se-muda':
      return {
        texto: `\`${suceso.letra}\`, que era la última, pasa de la casilla ${suceso.de} a la ${suceso.a} para no dejar un hueco.`,
        piezas: [`particula/${suceso.letra}`, `tabla/${suceso.lugar}`],
      };
    case 'se-ordena':
      return {
        texto: 'La caja se da la vuelta. Las partículas cambian de casilla, y la tabla lo anota.',
        piezas: suceso.movidas.map((letra) => `particula/${letra}`),
      };
    case 'otra-caja':
      return {
        texto: `Otra parte del programa pide cuatro casillas, y le dan las de ${enHexadecimal(suceso.base)}.`,
        piezas: [`bloque/${suceso.bloque}`],
      };
    case 'lleva': {
      const { maneras, hallazgo } = suceso;
      const quien = conMayuscula(enumerar(maneras.map((manera) => NOMBRES[manera])));
      const casilla = hallazgo.clase === 'bien' ? `, en la casilla ${hallazgo.donde?.posicion ?? ''}` : '';
      return {
        texto: `${quien} ${hallazgo.clase === 'no-esta' ? 'no ' : ''}${maneras.length === 1 ? 'lleva' : 'llevan'} ${aDonde(hallazgo)}${casilla}.`,
        piezas: maneras.map((manera) => `manera/${manera}`),
      };
    }
    case 'no-cabe':
      return { texto: 'La caja no crece más. Con dieciséis partículas ya se ve lo que pasa.' };
    case 'sin-letras':
      return { texto: 'Se han acabado las letras para nombrar partículas. Vuelve al principio para seguir.' };
    case 'no-hay-nadie':
      return { texto: 'En esa casilla no hay ninguna partícula que quitar.' };
    case 'no-hay-orden':
      return { texto: 'Con menos de dos partículas no hay nada que ordenar.' };
    case 'ya-hay-otra':
      return { texto: 'La otra parte del programa ya tiene su trozo.' };
  }
}

function aplicar(mundo: Mundo, accion: Accion): Cambio {
  switch (accion.tipo) {
    case 'anadir':
      return anadir(mundo);
    case 'quitar':
      return quitar(mundo, accion.posicion);
    case 'ordenar':
      return ordenar(mundo);
    case 'pedir-otra':
      return pedirOtra(mundo);
  }
}

const esLaMisma = (una: Accion, otra: Accion | undefined): boolean =>
  una.tipo === otra?.tipo &&
  (una.tipo !== 'quitar' || otra.tipo !== 'quitar' || una.posicion === otra.posicion);

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cinco-maneras-de-llegar',
  iniciar: ({ letras, cabida, guion }) => ({ mundo: empezar(letras, cabida), guion }),
  reducir: (estado, accion) => {
    const { mundo, sucesos } = aplicar(estado.mundo, accion);
    const [toca, ...quedan] = estado.guion;
    if (esLaMisma(accion, toca)) return { estado: { mundo, guion: quedan }, sucesos };
    return { estado: mundo === estado.mundo ? estado : { ...estado, mundo }, sucesos };
  },
  siguiente: ({ guion }) => guion[0] ?? null,
  describir: (accion, { mundo }) => {
    switch (accion.tipo) {
      case 'anadir':
        return 'Añadir una partícula';
      case 'quitar': {
        const letra = particulasDe(mundo)[accion.posicion] ?? null;
        return letra === null ? `Quitar la de la casilla ${accion.posicion}` : `Quitar \`${letra}\``;
      }
      case 'ordenar':
        return 'Darle la vuelta al orden de la caja';
      case 'pedir-otra':
        return 'Otra parte del programa pide memoria';
    }
  },
  narrar,
  piezas: ({ mundo }) => [
    ...mundo.bloques.map(({ id }) => `bloque/${id}`),
    'tabla',
    ...MANERAS.map((manera) => `manera/${manera}`),
  ],
  examinar,
  invariantes: [
    {
      nombre: 'el handle lleva a su partícula o dice que ya no está',
      seCumple: ({ mundo }) =>
        llevaA(mundo, 'handle').clase === (particulasDe(mundo).includes(VIGILADA) ? 'bien' : 'no-esta'),
    },
    {
      nombre: 'la tabla tiene un lugar para cada casilla ocupada, y ninguno de más',
      seCumple: ({ mundo }) => {
        const anotadas = mundo.tabla.flatMap(({ posicion }) => (posicion === null ? [] : [posicion]));
        return (
          anotadas.length === mundo.cuantas &&
          particulasDe(mundo).every((letra, posicion) => letra !== null && anotadas.includes(posicion))
        );
      },
    },
  ],
};

/** Cuáles llevan a `c` y cuáles no, en el orden de `MANERAS`. */
const aciertan = ({ mundo }: Estado): readonly boolean[] =>
  MANERAS.map((manera) => llevaA(mundo, manera).clase === 'bien');

const QUIENES = [
  'Las cinco',
  'La dirección, el puntero y la referencia',
  'El índice y el handle',
  'Solo el handle',
  'Ninguna',
] as const;

const cualDeEllas = (estado: Estado): number =>
  ['11111', '11100', '00011', '00001', '00000'].indexOf(aciertan(estado).map(Number).join(''));

/** Lo que encuentra el índice al final, para contarlo en la explicación. */
const loDelIndice = ({ mundo }: Estado): string => aDonde(llevaA(mundo, 'indice'));

export const mesaDeLasManeras: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cinco-maneras-de-llegar',
    titulo: 'Volver a una partícula',
    resumen: 'Una caja que crece, se ordena y pierde partículas, y cinco cosas guardadas para encontrar una.',
    representa: [
      'Un array que dobla su tamaño cuando se llena, y que al perder una partícula pone la última en su sitio.',
      'Una tabla con la casilla y la generación de cada lugar.',
      'Los trozos se numeran según se piden. Dos trozos distintos pueden empezar en la misma dirección si el primero ya no existe.',
      'Lo que la norma de C dice de un puntero a memoria liberada, aunque la dirección vuelva a estar ocupada.',
    ],
    omite: [
      'El que reparte la memoria es de juguete. Pone cada trozo en el primer hueco en el que cabe, y no junta los huecos.',
      'Las direcciones empiezan en `0x1000` para que se puedan leer. En un programa cambian de una ejecución a otra.',
      'Usar un puntero a memoria liberada puede tener cualquier efecto. Aquí se dice a dónde lleva y no se inventa qué pasaría.',
      'En un programa, `free` apunta sus datos en el trozo que libera. Con glibc cambiarían las dos primeras casillas, y aquí se quedan como estaban.',
    ],
    fuentes: [
      { recurso: C23, lugar: '§6.2.4, párr. 2' },
      { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§24.3.11.3, párr. 7' },
      { recurso: '04-guia_curso-2018-floooh-handles', lugar: 'nota del 28 de noviembre' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'la-caja-crece',
      titulo: 'La caja se queda pequeña',
      invitacion: 'La caja está llena y va a llegar otra partícula. Mira a dónde lleva cada flecha después.',
      configuracion: { letras: 'abcd', cabida: 4, guion: [{ tipo: 'anadir' }] },
      horizonte: 1,
      fotogramas: [0, 1],
      prediccion: {
        pregunta: '¿Cuáles seguirán llevando a `c`?',
        opciones: QUIENES,
        segun: 'esta-historia',
        correcta: ([{ estado }]) => cualDeEllas(estado),
        explicacion: ([{ estado }]) =>
          `Las tres primeras guardan un sitio de la memoria, y la caja ya no está ahí. El índice lleva ${loDelIndice(estado)} porque la dirección se calcula después de la mudanza.`,
      },
    },
    {
      id: 'se-va-la-vigilada',
      titulo: 'Se va la que buscabas',
      invitacion: 'Se quita `c` y llega otra. Fíjate en la generación de su lugar.',
      configuracion: {
        letras: 'abcd',
        cabida: 4,
        guion: [{ tipo: 'quitar', posicion: 2 }, { tipo: 'anadir' }],
      },
      horizonte: 2,
      fotogramas: [0, 1, 2],
      prediccion: {
        pregunta: '¿Cuáles se darán cuenta de que `c` ya no está?',
        opciones: ['Las cinco', 'El puntero y la referencia', 'Solo el handle', 'Ninguna'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) =>
          ['11111', '01100', '00001', '00000'].indexOf(
            MANERAS.map((manera) => Number(llevaA(estado.mundo, manera).clase === 'no-esta')).join(''),
          ),
        explicacion: ([{ estado }]) =>
          `El índice lleva ${loDelIndice(estado)}, y lo mismo les pasa a las tres que guardan un sitio. El handle encuentra la generación ${estado.mundo.tabla[2]?.generacion ?? ''} donde esperaba la ${estado.mundo.guardado.handle.generacion}.`,
      },
    },
    {
      id: 'se-van-otras',
      titulo: 'Se van las de delante',
      invitacion: 'Nadie toca a `c`, y aun así cambia de casilla. Síguela paso a paso.',
      configuracion: {
        letras: 'abcd',
        cabida: 4,
        guion: [{ tipo: 'quitar', posicion: 0 }, { tipo: 'quitar', posicion: 0 }, { tipo: 'anadir' }],
      },
      horizonte: 3,
      fotogramas: [0, 2, 3],
      prediccion: {
        pregunta: '¿Cuáles llevarán a `c` al final?',
        opciones: QUIENES,
        segun: 'esta-historia',
        correcta: ([{ estado }]) => cualDeEllas(estado),
        explicacion: ([{ estado }]) =>
          `Para tapar el segundo hueco se mueve la última, que es \`c\`. En su casilla entra otra, y el índice lleva ${loDelIndice(estado)}. La tabla había anotado el cambio.`,
      },
    },
    {
      id: 'otro-orden',
      titulo: 'La misma caja en otro orden',
      invitacion: 'No entra ni sale nadie, y la caja no se muda. Solo cambia el orden.',
      configuracion: { letras: 'abcd', cabida: 4, guion: [{ tipo: 'ordenar' }] },
      horizonte: 1,
      fotogramas: [0, 1],
      prediccion: {
        pregunta: '¿Cuáles seguirán llevando a `c`?',
        opciones: QUIENES,
        segun: 'esta-historia',
        correcta: ([{ estado }]) => cualDeEllas(estado),
        explicacion: ([{ estado }]) =>
          `Un puntero lleva a un sitio, y en ese sitio hay ahora otra partícula. El índice lleva ${loDelIndice(estado)}, por la misma razón.`,
      },
    },
  ],
};

export default registrar(mesaDeLasManeras);

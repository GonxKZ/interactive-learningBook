/**
 * Instrumento «Dónde se busca»: siete sitios en los que puede haber algo que se llame `avisar`, y una llamada en el de más
 * adentro. Se ve por dónde pasa el compilador, dónde se para y qué acaba teniendo en la lista.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { haCambiado, registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  FichaDeMesa,
  Invariante,
  Mesa,
  Motor,
  Narracion,
  PiezaViva,
} from '../../laboratorios/nucleo/motor.ts';
import { buscar, DE_DENTRO_AFUERA, LUGARES, POR_EL_ARGUMENTO, VACIO } from './buscar.ts';
import type { Argumento, Cierre, Llamada, Lugar, Paso, Programa, Que } from './buscar.ts';

const ID = 'ins-conjunto-de-busqueda';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export type Configuracion = Programa;

export interface Estado {
  readonly programa: Programa;
  /** Cuántos pasos de la búsqueda se han dado. */
  readonly dados: number;
}

export type Accion =
  | { readonly tipo: 'seguir' }
  /** Pone, cambia o quita lo que hay en un sitio. */
  | { readonly tipo: 'cambiar'; readonly lugar: Lugar };

/** En qué queda la búsqueda, cuando ya no hay más sitios. */
export type Final =
  | { readonly clase: 'ninguna' }
  | { readonly clase: 'variable' }
  | { readonly clase: 'una'; readonly lugar: Lugar }
  | { readonly clase: 'varias'; readonly cuantas: number };

export type Suceso =
  | {
      readonly tipo: 'mirado';
      readonly lugar: Lugar;
      readonly hay: Que;
      readonly programa: Pick<Programa, 'argumento' | 'llamada'>;
      /** Ya se había encontrado alguna antes. */
      readonly otra: boolean;
      readonly final: Final | null;
      readonly tocadas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'decidido';
      readonly cierra: Cierre | null;
      readonly argumento: Argumento;
      readonly otra: boolean;
      readonly final: Final | null;
      readonly tocadas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'cambiado';
      readonly lugar: Lugar;
      readonly hay: Que;
      readonly final: Final | null;
      readonly tocadas: readonly IdPieza[];
    }
  | { readonly tipo: 'nada-mas' };

/* — Las cuentas ————————————————————————————————————————————————————————————————————————— */

const losDados = ({ programa, dados }: Estado): readonly Paso[] => buscar(programa).slice(0, dados);

export const haAcabado = ({ programa, dados }: Estado): boolean => dados >= buscar(programa).length;

/** Los sitios en los que ya se ha mirado. */
export const mirados = (estado: Estado): readonly Lugar[] =>
  losDados(estado).flatMap((paso) => (paso.tipo === 'mirar' ? [paso.lugar] : []));

/** De dónde son las que hay en la lista, en el orden en que han entrado. */
export const lasQueHay = (estado: Estado): readonly Lugar[] =>
  mirados(estado).filter((lugar) => estado.programa.hay[lugar] !== 'nada');

/** Si se busca también por el argumento. `undefined` mientras no se ha decidido. */
export function laBarrera(estado: Estado): Cierre | null | undefined {
  const suya = losDados(estado).find((paso) => paso.tipo === 'barrera');
  return suya?.tipo === 'barrera' ? suya.cierra : undefined;
}

export function comoAcaba(estado: Estado): Final | null {
  if (!haAcabado(estado)) return null;
  const hay = lasQueHay(estado);
  const [lugar] = hay;
  if (lugar === undefined) return { clase: 'ninguna' };
  if (hay.some((una) => estado.programa.hay[una] === 'variable')) return { clase: 'variable' };
  return hay.length === 1 ? { clase: 'una', lugar } : { clase: 'varias', cuantas: hay.length };
}

/* — Los pasos ——————————————————————————————————————————————————————————————————————————— */

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function seguir(estado: Estado): Hecho {
  const { programa, dados } = estado;
  const paso = buscar(programa)[dados];
  if (paso === undefined) return { estado, sucesos: [{ tipo: 'nada-mas' }] };
  const despues = { programa, dados: dados + 1 };
  const comun = {
    otra: lasQueHay(estado).length > 0,
    final: comoAcaba(despues),
    tocadas: cambiadas(estado, despues),
  };
  return {
    estado: despues,
    sucesos: [
      paso.tipo === 'mirar'
        ? { tipo: 'mirado', lugar: paso.lugar, hay: paso.hay, programa, ...comun }
        : { tipo: 'decidido', cierra: paso.cierra, argumento: programa.argumento, ...comun },
    ],
  };
}

const enClase = (lugar: Lugar): boolean => lugar === 'clase' || lugar === 'base';
/** Una función declarada en el bloque es también de `app`, y por eso en `app` no se puede poner una variable. */
export const siguienteEn = (lugar: Lugar, hay: Que): Que => {
  if (hay === 'nada') return 'funcion';
  return hay === 'funcion' && (lugar === 'bloque' || lugar === 'global') ? 'variable' : 'nada';
};

const sonIguales = (uno: Paso | undefined, otro: Paso | undefined): boolean =>
  JSON.stringify(uno) === JSON.stringify(otro);

function cambiar(estado: Estado, lugar: Lugar): Hecho {
  const { programa, dados } = estado;
  const hay = siguienteEn(lugar, programa.hay[lugar]);
  const nuevo: Programa = { ...programa, hay: { ...programa.hay, [lugar]: hay } };
  const [antes, ahora] = [buscar(programa), buscar(nuevo)];
  const primero = ahora.findIndex((paso, i) => !sonIguales(paso, antes[i]));
  const distinto = primero < 0 ? ahora.length : primero;
  // Lo que se había mirado antes del cambio vale. Si ya se había acabado, se acaba otra vez.
  const despues: Estado = {
    programa: nuevo,
    dados: haAcabado(estado) ? ahora.length : distinto < dados ? distinto + 1 : dados,
  };
  return {
    estado: despues,
    sucesos: [
      { tipo: 'cambiado', lugar, hay, final: comoAcaba(despues), tocadas: cambiadas(estado, despues) },
    ],
  };
}

const reducir = (estado: Estado, accion: Accion): Hecho =>
  accion.tipo === 'seguir' ? seguir(estado) : cambiar(estado, accion.lugar);

/* — Lo que se cuenta ———————————————————————————————————————————————————————————————————— */

const EN: Readonly<Record<Lugar, string>> = {
  bloque: 'en el bloque de `sonar`',
  clase: 'en `Alarma`',
  base: 'en `Base`',
  espacio: 'en `app`',
  global: 'en el espacio global',
  tipo: 'en `geo`',
  amiga: 'entre las amigas de `Punto`',
};
const LA_DE: Readonly<Record<Lugar, string>> = {
  bloque: 'la del bloque',
  clase: 'la de `Alarma`',
  base: 'la de `Base`',
  espacio: 'la de `app`',
  global: 'la global',
  tipo: 'la de `geo`',
  amiga: 'la amiga de `Punto`',
};
const FUERA: Readonly<Partial<Record<Lugar, string>>> = {
  bloque: 'Se mira fuera.',
  clase: 'Se mira en su clase base.',
  base: 'Se mira fuera.',
  espacio: 'Se mira fuera.',
};
const TIPO: Readonly<Record<Argumento, string>> = {
  punto: 'geo::Punto',
  puntero: 'geo::Punto*',
  vector: 'std::vector<geo::Punto>',
  entero: 'int',
};
export const tipoDe = (argumento: Argumento): string => TIPO[argumento];
const LLAMADA: Readonly<Record<Llamada, string>> = {
  suelta: 'avisar(p)',
  parentesis: '(avisar)(p)',
  global: '::avisar(p)',
};
export const llamadaEscrita = (llamada: Llamada): string => LLAMADA[llamada];

const conMayuscula = (frase: string): string => frase.replace(/^\p{Ll}/u, (letra) => letra.toUpperCase());
const CANTIDADES = ['ninguna', 'una', 'dos', 'tres'] as const;

const unaQueSeLlama = (lugar: Lugar, hay: Que): string => {
  if (hay === 'variable') return 'una variable que se llama `avisar`';
  return enClase(lugar) ? 'un método `avisar`' : 'una función `avisar`';
};

export function enQueQueda(final: Final): string {
  switch (final.clase) {
    case 'ninguna':
      return 'No compila, porque no ha encontrado ningún `avisar`.';
    case 'variable':
      return 'No compila, porque a una variable `int` no se la puede llamar.';
    case 'una':
      return `Ha encontrado una sola, ${LA_DE[final.lugar]}.`;
    case 'varias':
      return `Ha encontrado ${CANTIDADES[final.cuantas] ?? final.cuantas}, y entre ellas se elige.`;
  }
}

type Mirado = Extract<Suceso, { tipo: 'mirado' }>;

/** Lo que se ve al llegar a `geo` depende de qué sea `p`. Una amiga también es de `geo`, y desde fuera no se ve. */
function enElDelTipo({ hay, programa: { argumento }, otra }: Mirado): string {
  const esta = hay !== 'nada';
  if (argumento === 'vector')
    return `\`p\` es un \`${TIPO.vector}\`. En \`std\` no se ve ninguna, y en \`geo\`, ${esta ? 'sí. Se añade' : 'tampoco'}.`;
  const que = argumento === 'puntero' ? '`p` apunta a un `geo::Punto`' : '`p` es un `geo::Punto`';
  return `${que}, y en \`geo\` ${esta ? `hay ${otra ? 'otra' : 'una'} función \`avisar\`. Se añade` : 'no se ve ninguna función `avisar`'}.`;
}

function loMirado(suceso: Mirado): string {
  const { lugar, hay, programa } = suceso;
  if (lugar === 'tipo') return enElDelTipo(suceso);
  if (lugar === 'amiga')
    return hay === 'nada'
      ? '`Punto` no tiene ninguna amiga que se llame `avisar`.'
      : '`Punto` tiene una amiga que se llama `avisar`. Se añade.';
  const donde = conMayuscula(EN[lugar]);
  const conApellido = programa.llamada === 'global';
  if (hay !== 'nada')
    return `${donde} hay ${unaQueSeLlama(lugar, hay)}.${conApellido ? '' : ' Aquí se para, y ya no se mira más afuera.'}`;
  if (lugar === 'global')
    return conApellido
      ? `${donde} no hay ningún \`avisar\`.`
      : `${donde} tampoco hay ningún \`avisar\`, y fuera ya no hay nada.`;
  return `${donde} no hay ningún \`avisar\`. ${FUERA[lugar] ?? ''}`;
}

const POR_QUE_SE_CIERRA: Readonly<Record<Cierre, string>> = {
  metodo: 'Lo que ha encontrado es un método, y no se mira en ningún sitio más.',
  'del-bloque': 'Lo que ha encontrado está declarado en el propio bloque, y no se mira en ningún sitio más.',
  'no-es-funcion': 'Lo que ha encontrado no es una función, y no se mira en ningún sitio más.',
  parentesis: 'El nombre va entre paréntesis, y no se mira donde se declaró el tipo de `p`.',
  apellido: 'Con `::` delante ya se ha dicho dónde está, y no se mira en ningún sitio más.',
};

function loDecidido({ cierra, argumento, otra }: Extract<Suceso, { tipo: 'decidido' }>): string {
  if (cierra !== null) return POR_QUE_SE_CIERRA[cierra];
  if (argumento === 'entero')
    return 'Se miraría también donde se declaró el tipo de `p`, pero `int` es del lenguaje y no está en ningún espacio de nombres.';
  return otra
    ? 'Lo que ha encontrado es una función de un espacio de nombres. Se mira también donde se declaró el tipo de `p`.'
    : 'No ha encontrado nada, y eso no impide la otra búsqueda. Se mira donde se declaró el tipo de `p`.';
}

function loCambiado({ lugar, hay }: Extract<Suceso, { tipo: 'cambiado' }>): string {
  if (lugar === 'amiga')
    return hay === 'nada'
      ? 'Ya no hay ninguna amiga de `Punto` que se llame `avisar`.'
      : 'Ahora `Punto` tiene una amiga que se llama `avisar`.';
  if (hay === 'nada') return `Ya no hay ningún \`avisar\` ${EN[lugar]}.`;
  return `Ahora hay ${hay === 'variable' ? 'una variable `avisar`' : unaQueSeLlama(lugar, hay)} ${EN[lugar]}.`;
}

function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'nada-mas') return { texto: 'Ya no queda dónde mirar.' };
  const { final, tocadas } = suceso;
  const fin = final === null ? '' : ` ${enQueQueda(final)}`;
  switch (suceso.tipo) {
    case 'mirado':
      return {
        texto: `${loMirado(suceso)}${final === null ? '' : ' Ya no queda dónde mirar.'}${fin}`,
        piezas: tocadas,
      };
    case 'decidido':
      return { texto: `${loDecidido(suceso)}${fin}`, piezas: tocadas };
    case 'cambiado':
      return { texto: `${loCambiado(suceso)}${fin}`, piezas: tocadas };
  }
}

function describir(accion: Accion, { programa, dados }: Estado): string {
  if (accion.tipo === 'cambiar') {
    const { lugar } = accion;
    const pone = siguienteEn(lugar, programa.hay[lugar]);
    if (pone === 'nada') return `Quitar lo que hay ${EN[lugar]}`;
    if (lugar === 'amiga') return 'Poner una amiga en `Punto`';
    return `Poner ${pone === 'variable' ? 'una variable' : enClase(lugar) ? 'un método' : 'una función'} ${EN[lugar]}`;
  }
  const paso = buscar(programa)[dados];
  if (paso === undefined) return 'Seguir, aunque ya no queda dónde mirar';
  return paso.tipo === 'mirar' ? `Mirar ${EN[paso.lugar]}` : 'Decidir si se busca también por el argumento';
}

/* — Las piezas ———————————————————————————————————————————————————————————————————————————— */

const esDelArgumento = (lugar: Lugar): boolean => lugar === 'tipo' || lugar === 'amiga';
export const idDeLugar = (lugar: Lugar): IdPieza => `${esDelArgumento(lugar) ? 'tipos' : 'fuera'}/${lugar}`;

const NOMBRES: Readonly<Record<Lugar, { nombre: string; que: string }>> = {
  bloque: {
    nombre: 'El bloque de `sonar`',
    que: 'Donde está la llamada. Una función se puede declarar aquí dentro.',
  },
  clase: { nombre: '`Alarma`', que: 'La clase de `sonar`. Sus métodos se llaman sin apellido.' },
  base: { nombre: '`Base`', que: 'De la que hereda `Alarma`. Solo se mira si en `Alarma` no está.' },
  espacio: { nombre: '`app`', que: 'El espacio de nombres en el que está escrita la clase.' },
  global: { nombre: 'El espacio global', que: 'Lo que está fuera de todo. Es el último sitio.' },
  tipo: { nombre: '`geo`', que: 'Donde se declaró `Punto`. Solo se mira por el tipo del argumento.' },
  amiga: {
    nombre: 'Las amigas de `Punto`',
    que: 'Una función declarada solo aquí dentro no se encuentra de ninguna otra manera.',
  },
};

function examinarLugar(estado: Estado, lugar: Lugar): PiezaViva {
  const { hay } = estado.programa;
  const que =
    hay[lugar] === 'nada'
      ? 'nada'
      : hay[lugar] === 'variable'
        ? 'una variable'
        : enClase(lugar)
          ? 'un método'
          : lugar === 'amiga'
            ? 'una amiga'
            : 'una función';
  const vista = mirados(estado).includes(lugar);
  const dentro = lasQueHay(estado).includes(lugar);
  return {
    id: idDeLugar(lugar),
    padre: esDelArgumento(lugar) ? 'tipos' : 'fuera',
    nombre: NOMBRES[lugar].nombre,
    valor: `${que}, ${dentro ? 'y está en la lista' : vista ? 'ya se ha mirado' : 'sin mirar'}`,
    explicacion: NOMBRES[lugar].que,
    partes: [],
    relaciones: dentro
      ? [{ tipo: 'alimenta', hacia: 'encontradas', explicacion: 'De aquí ha salido una de la lista.' }]
      : [],
  };
}

function examinarFuera(estado: Estado): PiezaViva {
  const suyos = mirados(estado).filter((lugar) => !esDelArgumento(lugar));
  const donde = suyos.find((lugar) => estado.programa.hay[lugar] !== 'nada');
  return {
    id: 'fuera',
    padre: null,
    nombre: 'De dentro afuera',
    valor:
      donde === undefined
        ? laBarrera(estado) === undefined
          ? 'buscando'
          : 'no ha encontrado nada'
        : `se ha parado ${EN[donde]}`,
    explicacion:
      'La búsqueda de siempre. Empieza en el bloque de la llamada y va saliendo hasta el primer sitio en el que el nombre está.',
    partes: DE_DENTRO_AFUERA.map(idDeLugar),
    relaciones: [],
  };
}

const COMO_ESTA: Readonly<Record<Cierre, string>> = {
  metodo: 'cerrada, porque es un método',
  'del-bloque': 'cerrada, porque está en el bloque',
  'no-es-funcion': 'cerrada, porque no es una función',
  parentesis: 'cerrada por los paréntesis',
  apellido: 'cerrada, porque lleva `::`',
};

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { programa } = estado;
  const lugar = LUGARES.find((uno) => idDeLugar(uno) === id);
  if (lugar !== undefined) return examinarLugar(estado, lugar);
  const comun = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'llamada':
      return {
        ...comun,
        nombre: 'La llamada',
        valor: `\`${LLAMADA[programa.llamada]}\``,
        explicacion: `\`p\` es de tipo \`${TIPO[programa.argumento]}\`. No se dice de dónde es \`avisar\`, y hay que buscarla.`,
      };
    case 'fuera':
      return examinarFuera(estado);
    case 'barrera': {
      const cierra = laBarrera(estado);
      return {
        ...comun,
        nombre: 'El paso a la otra búsqueda',
        valor: cierra === undefined ? 'sin decidir' : cierra === null ? 'abierto' : COMO_ESTA[cierra],
        explicacion:
          'Se busca también por el argumento, salvo que lo encontrado sea un método, algo declarado en el bloque o algo que no sea una función.',
        termino: 'busqueda-dependiente-de-argumentos',
      };
    }
    case 'tipos':
      return {
        ...comun,
        nombre: 'Por el argumento',
        valor:
          programa.argumento === 'entero'
            ? 'en ningún sitio'
            : programa.argumento === 'vector'
              ? 'en `std` y en `geo`'
              : 'en `geo`',
        explicacion:
          'Se mira en el espacio de nombres en el que se declaró el tipo, y entre las amigas de la clase. Con una plantilla cuentan también los tipos que lleva entre `<` y `>`.',
        partes: POR_EL_ARGUMENTO.map(idDeLugar),
        termino: 'busqueda-dependiente-de-argumentos',
      };
    case 'encontradas': {
      const hay = lasQueHay(estado);
      return {
        ...comun,
        nombre: 'Las encontradas',
        valor:
          hay.length === 0
            ? haAcabado(estado)
              ? 'ninguna'
              : 'ninguna todavía'
            : hay.map((uno) => LA_DE[uno]).join(', '),
        explicacion: 'Entre estas se elige después cuál se llama. De las demás no se sabe ni que existen.',
      };
    }
    default:
      return null;
  }
}

const PRIMERAS = ['llamada', 'fuera', 'barrera', 'tipos', 'encontradas'] as const;

/** Las piezas que no están como estaban. */
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...PRIMERAS, ...LUGARES.map(idDeLugar)].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'en cada sitio se mira una vez, y al pararse no se da ni un paso más',
    seCumple: ({ programa, dados }) => dados >= 0 && dados <= buscar(programa).length,
  },
  {
    nombre: 'de dentro afuera se encuentra una como mucho',
    seCumple: (estado) => lasQueHay(estado).filter((lugar) => !esDelArgumento(lugar)).length <= 1,
  },
  {
    nombre: 'con un método no se busca por el argumento',
    seCumple: (estado) =>
      !lasQueHay(estado).some(enClase) || !mirados(estado).some((lugar) => esDelArgumento(lugar)),
  },
];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: ID,
  iniciar: (programa) => ({ programa, dados: 0 }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas: () => PRIMERAS,
  examinar,
  invariantes,
};

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Dónde se busca',
  resumen: 'Por qué sitios pasa el compilador para saber qué es `avisar`, y con cuáles se queda.',
  representa: [
    'Las dos búsquedas, la que va de dentro afuera y la que va por el tipo del argumento, y lo que impide la segunda.',
    'Se ha contrastado con GCC 15.2 y Clang 21, función a función, en más de mil setecientos programas.',
  ],
  omite: [
    'Lo que traen `using` y `using namespace`, que hace visibles nombres de otros sitios.',
    'Cuál se elige entre las encontradas. Eso se ve en el capítulo de sobrecargar.',
    'Las plantillas, donde la búsqueda por el argumento se hace al rellenarlas.',
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§6.5.3' },
    { recurso: CPP23, lugar: '§6.5.4' },
  ],
};

const escenarios: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  {
    id: 'dos-busquedas',
    titulo: 'Dos búsquedas',
    invitacion:
      'Hay un `avisar` en `app`, otro fuera de todo y otro en `geo`. La llamada está en el bloque de más adentro. Avanza y mira por dónde pasa.',
    configuracion: {
      hay: { ...VACIO, espacio: 'funcion', global: 'funcion', tipo: 'funcion' },
      argumento: 'punto',
      llamada: 'suelta',
    },
    horizonte: 9,
    fotogramas: [0, 4, 7],
    prediccion: {
      pregunta: '¿Cuántas de las tres acaban en la lista?',
      opciones: ['Una', 'Dos', 'Tres'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => Math.min(3, Math.max(1, lasQueHay(estado).length)) - 1,
      explicacion: ([{ estado }]) =>
        `Han entrado ${lasQueHay(estado)
          .map((lugar) => LA_DE[lugar])
          .join(
            ' y ',
          )}. La búsqueda de dentro afuera se para en la primera que encuentra, y a la global no llega. La de \`geo\` entra por el tipo de \`p\`.`,
    },
  },
  {
    id: 'un-metodo',
    titulo: 'Un método en medio',
    invitacion:
      'Ahora `Base` tiene un método que se llama igual y recibe otra cosa. Las otras dos valdrían para un `Punto`. Mira si se llega a ellas.',
    configuracion: {
      hay: { ...VACIO, base: 'funcion', espacio: 'funcion', tipo: 'funcion' },
      argumento: 'punto',
      llamada: 'suelta',
    },
    horizonte: 9,
    fotogramas: [0, 3, 4],
    prediccion: {
      pregunta: '¿A cuáles puede llegar `avisar(p)`?',
      opciones: ['Solo al método', 'Al método y a la de `geo`', 'A las tres'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => Math.min(3, Math.max(1, lasQueHay(estado).length)) - 1,
      explicacion: ([{ estado }]) =>
        `La lista se queda en ${CANTIDADES[lasQueHay(estado).length] ?? 'varias'}. Se busca el nombre, y no si los parámetros valen. Al encontrar un método ya no se mira más afuera, ni tampoco en \`geo\`. Si el método no recibe un \`Punto\`, no compila.`,
    },
  },
  {
    id: 'una-amiga',
    titulo: 'Una amiga',
    invitacion:
      'El único `avisar` está escrito dentro de `Punto`, como amigo, y en ningún otro sitio. Avanza hasta el final.',
    configuracion: { hay: { ...VACIO, amiga: 'funcion' }, argumento: 'punto', llamada: 'suelta' },
    horizonte: 9,
    fotogramas: [0, 6, 8],
    prediccion: {
      pregunta: '¿Lo encuentra `avisar(p)`?',
      opciones: ['Sí', 'No'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => (lasQueHay(estado).includes('amiga') ? 0 : 1),
      explicacion: ([{ estado }]) =>
        `${lasQueHay(estado).includes('amiga') ? 'Lo encuentra' : 'No lo encuentra'} por el tipo de \`p\`. De dentro afuera no aparece, y con \`(avisar)(p)\` o con \`::avisar(p)\` no habría manera de llegar a él.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Tu programa',
    invitacion:
      'Toca un sitio para poner ahí un `avisar`, cambiarlo por una variable o quitarlo. Puedes hacerlo también al acabar, y mirar qué cambia.',
    configuracion: {
      hay: { ...VACIO, global: 'funcion', tipo: 'funcion', amiga: 'funcion' },
      argumento: 'punto',
      llamada: 'suelta',
    },
    horizonte: 20,
    fotogramas: [0, 8],
  },
];

export const conjuntoDeBusqueda: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(conjuntoDeBusqueda);

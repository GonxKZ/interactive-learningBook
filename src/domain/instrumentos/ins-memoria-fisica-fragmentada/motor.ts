/**
 * Un proceso va tocando sus páginas y el sistema operativo decide con qué marcos las atiende. Junta tres
 * maneras de hacerlo: solo páginas pequeñas, una página enorme en el primer toque (lo que hace Linux con las
 * páginas enormes transparentes) y reservar un bloque para juntarlo cuando esté lleno (Navarro y otros, 2002).
 */
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { PiezaViva, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  MARCOS_POR_BLOQUE,
  bloqueDe,
  bloquesLibres,
  leerMarcos,
  marcoParaUnaPequena,
  marcosLibres,
  primerBloqueLibre,
  siguienteMovimiento,
} from './memoria.ts';
import type { Marcos, Ocupante } from './memoria.ts';

export type Politica = 'pequenas' | 'enorme-al-tocar' | 'reservar';

export interface Configuracion {
  /** La memoria al empezar, con las letras de `leerMarcos`. */
  readonly memoria: string;
  /** Cuántas regiones tiene el proceso, cada una del tamaño de una página enorme. */
  readonly regiones: number;
  readonly politica: Politica;
  /** Si al no encontrar un bloque compacta allí mismo, con el proceso esperando. */
  readonly compacta: boolean;
  /** Lo que ocurre si nadie interviene. */
  readonly guion: readonly Accion[];
}

export type Accion =
  | { readonly tipo: 'tocar'; readonly region: number; readonly pagina: number }
  | { readonly tipo: 'soltar'; readonly region: number; readonly pagina: number }
  | { readonly tipo: 'juntar'; readonly region: number }
  | { readonly tipo: 'mover' }
  | { readonly tipo: 'colocar'; readonly marco: number; readonly que: 'otro' | 'sistema' | 'nada' }
  | { readonly tipo: 'cerrar-otro' }
  | { readonly tipo: 'elegir'; readonly politica: Politica; readonly compacta: boolean };

export interface Region {
  readonly forma: 'vacia' | 'pequenas' | 'reservada' | 'enorme';
  /** El bloque que ocupa o que tiene reservado. */
  readonly bloque: number | null;
  /** Las páginas en las que el proceso ha escrito, en orden. */
  readonly tocadas: readonly number[];
  /** Cuántos fallos llevaba el proceso la última vez que esta región recibió un marco. */
  readonly ultimo: number;
}

export interface Estado {
  readonly politica: Politica;
  readonly compacta: boolean;
  readonly marcos: Marcos;
  readonly regiones: readonly Region[];
  /** Cuántas páginas de cada clase se han creado: así ninguna repite el número de otra. */
  readonly creadas: { readonly otro: number; readonly sistema: number };
  readonly pendientes: readonly Accion[];
  readonly fallos: number;
  /** Páginas copiadas de un marco a otro, al compactar o al juntar. */
  readonly copias: number;
}

interface Sitio {
  readonly region: number;
  readonly pagina: number;
}

type Hecho =
  | ({ readonly tipo: 'sin-fallo'; readonly primeraVez: boolean } & Sitio)
  | ({ readonly tipo: 'pagina-pequena'; readonly marco: number; readonly movidas: number } & Sitio)
  | ({ readonly tipo: 'pagina-enorme'; readonly bloque: number; readonly movidas: number } & Sitio)
  | ({ readonly tipo: 'reserva'; readonly bloque: number; readonly movidas: number } & Sitio)
  | ({ readonly tipo: 'en-su-sitio'; readonly marco: number; readonly faltan: number } & Sitio)
  | { readonly tipo: 'promocion'; readonly region: number }
  | { readonly tipo: 'reserva-rota'; readonly region: number; readonly bloque: number }
  | ({ readonly tipo: 'sin-memoria' } & Sitio)
  | {
      readonly tipo: 'junta';
      readonly region: number;
      readonly bloque: number;
      readonly copiadas: number;
      readonly movidas: number;
    }
  | {
      readonly tipo: 'sin-bloque';
      readonly region: number;
      readonly movidas: number;
      /** Cuántas de las movidas eran de la propia región. */
      readonly suyas: number;
    }
  | { readonly tipo: 'nada-que-juntar'; readonly region: number }
  | ({ readonly tipo: 'suelta' | 'suelta-de-la-reserva' | 'parte' } & Sitio)
  | ({ readonly tipo: 'deshace-la-reserva'; readonly bloque: number } & Sitio)
  | ({ readonly tipo: 'nada-que-soltar' } & Sitio)
  | { readonly tipo: 'mueve'; readonly de: number; readonly a: number }
  | { readonly tipo: 'nada-que-mover' | 'nada-que-cerrar' | 'no-existe' }
  | { readonly tipo: 'coloca' | 'quita' | 'ocupado' | 'del-proceso' | 'ya-libre'; readonly marco: number }
  | { readonly tipo: 'guardado'; readonly marco: number; readonly region: number }
  | { readonly tipo: 'cierra'; readonly cuantas: number }
  | { readonly tipo: 'elige' | 'ya-se-hacia'; readonly politica: Politica; readonly compacta: boolean };

/** Lo que ha ocurrido, con las piezas que han cambiado al ocurrir. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

/** Un hecho y cómo queda todo justo después. Una acción puede provocar varios, uno detrás de otro. */
interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

const PAGINAS = Array.from({ length: MARCOS_POR_BLOQUE }, (_, pagina) => pagina);
const LETRAS = ['A', 'B', 'C', 'D'];
const letraDe = (region: number): string => LETRAS[region] ?? String(region);

const idDe = (ocupante: Ocupante): string =>
  ocupante.de === 'tuya' ? `tuya-${ocupante.region}-${ocupante.pagina}` : `${ocupante.de}-${ocupante.n}`;

/** Con el complemento detrás, vale para una y para varias. */
const cuantas = (numero: number, una: string, varias: string): string =>
  `${numero} ${numero === 1 ? una : varias}`;

function iniciar({ memoria, regiones, politica, compacta, guion }: Configuracion): Estado {
  const marcos = leerMarcos(memoria);
  const cuantos = (de: Ocupante['de']): number => marcos.filter((ocupante) => ocupante?.de === de).length;
  return {
    politica,
    compacta,
    marcos,
    regiones: Array.from({ length: regiones }, () => ({
      forma: 'vacia',
      bloque: null,
      tocadas: [],
      ultimo: 0,
    })),
    creadas: { otro: cuantos('otro'), sistema: cuantos('sistema') },
    pendientes: guion,
    fallos: 0,
    copias: 0,
  };
}

const bloquesCon = ({ regiones }: Estado, forma: Region['forma']): readonly number[] =>
  regiones.flatMap((region) => (region.forma === forma && region.bloque !== null ? [region.bloque] : []));

/** La región para la que se guarda un bloque, si está reservado. */
const quienReserva = ({ regiones }: Estado, bloque: number): number | null => {
  const region = regiones.findIndex((una) => una.forma === 'reservada' && una.bloque === bloque);
  return region === -1 ? null : region;
};

const poner = (marcos: Marcos, marco: number, ocupante: Ocupante | null): Marcos =>
  marcos.map((actual, lugar) => (lugar === marco ? ocupante : actual));

const conRegion = (estado: Estado, region: number, cambios: Partial<Region>): Estado => ({
  ...estado,
  regiones: estado.regiones.map((actual, lugar) => (lugar === region ? { ...actual, ...cambios } : actual)),
});

const conTocada = ({ tocadas }: Region, pagina: number): readonly number[] =>
  tocadas.includes(pagina) ? tocadas : [...tocadas, pagina].sort((una, otra) => una - otra);

const marcoDe = ({ marcos }: Estado, region: number, pagina: number): number | null => {
  const marco = marcos.findIndex(
    (ocupante) => ocupante?.de === 'tuya' && ocupante.region === region && ocupante.pagina === pagina,
  );
  return marco === -1 ? null : marco;
};

function mover(estado: Estado): Paso | null {
  const paso = siguienteMovimiento(
    estado.marcos,
    bloquesCon(estado, 'reservada'),
    bloquesCon(estado, 'enorme'),
  );
  const ocupante = paso === null ? null : (estado.marcos[paso.de] ?? null);
  if (paso === null || ocupante === null) return null;
  return {
    estado: {
      ...estado,
      marcos: poner(poner(estado.marcos, paso.de, null), paso.a, ocupante),
      copias: estado.copias + 1,
    },
    hecho: { tipo: 'mueve', ...paso },
  };
}

/** Un bloque para la página enorme. Si no lo hay y se le permite, compacta hasta que lo haya o no se pueda más. */
function conseguirBloque(estado: Estado): { readonly estado: Estado; readonly bloque: number | null } {
  let actual = estado;
  for (;;) {
    const bloque = primerBloqueLibre(actual.marcos, bloquesCon(actual, 'reservada'));
    if (bloque !== null || !estado.compacta) return { estado: actual, bloque };
    const movida = mover(actual);
    if (movida === null) return { estado: actual, bloque: null };
    actual = movida.estado;
  }
}

/** Llena un bloque con las dieciséis páginas de una región y suelta los marcos en los que estuvieran antes. */
const ocuparBloque = (marcos: Marcos, region: number, bloque: number): Marcos =>
  marcos.map((ocupante, marco) => {
    if (bloqueDe(marco) === bloque) return { de: 'tuya', region, pagina: marco % MARCOS_POR_BLOQUE };
    return ocupante?.de === 'tuya' && ocupante.region === region ? null : ocupante;
  });

/** Renuncia a la reserva que lleva más tiempo sin crecer, y sus marcos sin usar quedan para cualquiera. */
function romperReserva(estado: Estado): Paso | null {
  const [victima] = estado.regiones
    .map((region, lugar) => ({ ...region, lugar }))
    .filter(({ forma }) => forma === 'reservada')
    .sort((una, otra) => una.ultimo - otra.ultimo);
  if (victima === undefined || victima.bloque === null) return null;
  return {
    estado: conRegion(estado, victima.lugar, { forma: 'pequenas', bloque: null }),
    hecho: { tipo: 'reserva-rota', region: victima.lugar, bloque: victima.bloque },
  };
}

function darPaginaPequena(estado: Estado, sitio: Sitio, movidas: number): readonly Paso[] {
  const marco = marcoParaUnaPequena(estado.marcos, bloquesCon(estado, 'reservada'));
  const region = estado.regiones[sitio.region];
  if (marco === null || region === undefined) {
    const rota = romperReserva(estado);
    if (rota === null) return [{ estado, hecho: { tipo: 'sin-memoria', ...sitio } }];
    return [rota, ...darPaginaPequena(rota.estado, sitio, movidas)];
  }
  const fallos = estado.fallos + 1;
  return [
    {
      estado: {
        ...conRegion(estado, sitio.region, {
          forma: 'pequenas',
          tocadas: conTocada(region, sitio.pagina),
          ultimo: fallos,
        }),
        marcos: poner(estado.marcos, marco, { de: 'tuya', ...sitio }),
        fallos,
      },
      hecho: { tipo: 'pagina-pequena', ...sitio, marco, movidas },
    },
  ];
}

/** La página va al marco que le toca del bloque reservado. */
function rellenarReserva(estado: Estado, region: Region, bloque: number, sitio: Sitio): Estado {
  const fallos = estado.fallos + 1;
  return {
    ...conRegion(estado, sitio.region, {
      forma: 'reservada',
      bloque,
      tocadas: conTocada(region, sitio.pagina),
      ultimo: fallos,
    }),
    marcos: poner(estado.marcos, bloque * MARCOS_POR_BLOQUE + sitio.pagina, { de: 'tuya', ...sitio }),
    fallos,
  };
}

function seguirLaReserva(estado: Estado, region: Region, bloque: number, sitio: Sitio): readonly Paso[] {
  const rellena = rellenarReserva(estado, region, bloque, sitio);
  const faltan = MARCOS_POR_BLOQUE - conTocada(region, sitio.pagina).length;
  const marco = bloque * MARCOS_POR_BLOQUE + sitio.pagina;
  const paso: Paso = { estado: rellena, hecho: { tipo: 'en-su-sitio', ...sitio, marco, faltan } };
  if (faltan > 0) return [paso];
  const promovida = conRegion(rellena, sitio.region, { forma: 'enorme' });
  return [paso, { estado: promovida, hecho: { tipo: 'promocion', region: sitio.region } }];
}

function primerToque(estado: Estado, region: Region, sitio: Sitio): readonly Paso[] {
  const conseguido = conseguirBloque(estado);
  const movidas = conseguido.estado.copias - estado.copias;
  const { bloque } = conseguido;
  if (bloque === null) return darPaginaPequena(conseguido.estado, sitio, movidas);
  if (estado.politica === 'reservar') {
    return [
      {
        estado: rellenarReserva(conseguido.estado, region, bloque, sitio),
        hecho: { tipo: 'reserva', ...sitio, bloque, movidas },
      },
    ];
  }
  const fallos = estado.fallos + 1;
  return [
    {
      estado: {
        ...conRegion(conseguido.estado, sitio.region, {
          forma: 'enorme',
          bloque,
          tocadas: [sitio.pagina],
          ultimo: fallos,
        }),
        marcos: ocuparBloque(conseguido.estado.marcos, sitio.region, bloque),
        fallos,
      },
      hecho: { tipo: 'pagina-enorme', ...sitio, bloque, movidas },
    },
  ];
}

function tocar(estado: Estado, sitio: Sitio): readonly Paso[] {
  const region = estado.regiones[sitio.region];
  if (region === undefined || !PAGINAS.includes(sitio.pagina))
    return [{ estado, hecho: { tipo: 'no-existe' } }];
  if (marcoDe(estado, sitio.region, sitio.pagina) !== null) {
    const primeraVez = !region.tocadas.includes(sitio.pagina);
    return [
      {
        estado: primeraVez
          ? conRegion(estado, sitio.region, { tocadas: conTocada(region, sitio.pagina) })
          : estado,
        hecho: { tipo: 'sin-fallo', ...sitio, primeraVez },
      },
    ];
  }
  if (region.forma === 'reservada' && region.bloque !== null) {
    return seguirLaReserva(estado, region, region.bloque, sitio);
  }
  if (region.forma === 'vacia' && estado.politica !== 'pequenas') return primerToque(estado, region, sitio);
  return darPaginaPequena(estado, sitio, 0);
}

/** Al irse la última página la región queda como al principio, y si tenía un bloque reservado, lo pierde. */
function soltar(estado: Estado, sitio: Sitio): readonly Paso[] {
  const region = estado.regiones[sitio.region];
  const marco = marcoDe(estado, sitio.region, sitio.pagina);
  if (region === undefined || marco === null)
    return [{ estado, hecho: { tipo: 'nada-que-soltar', ...sitio } }];
  const sinElla = { ...estado, marcos: poner(estado.marcos, marco, null) };
  const tocadas = region.tocadas.filter((pagina) => pagina !== sitio.pagina);
  const con = (cambios: Partial<Region>): Estado => conRegion(sinElla, sitio.region, { tocadas, ...cambios });
  if (region.forma === 'enorme') {
    return [{ estado: con({ forma: 'pequenas', bloque: null }), hecho: { tipo: 'parte', ...sitio } }];
  }
  const vacia = !sinElla.marcos.some(
    (ocupante) => ocupante?.de === 'tuya' && ocupante.region === sitio.region,
  );
  if (region.bloque === null) {
    return [{ estado: con(vacia ? { forma: 'vacia' } : {}), hecho: { tipo: 'suelta', ...sitio } }];
  }
  if (!vacia) return [{ estado: con({}), hecho: { tipo: 'suelta-de-la-reserva', ...sitio } }];
  return [
    {
      estado: con({ forma: 'vacia', bloque: null }),
      hecho: { tipo: 'deshace-la-reserva', ...sitio, bloque: region.bloque },
    },
  ];
}

function juntar(estado: Estado, region: number): Paso {
  const suyasEn = ({ marcos }: Estado): readonly number[] =>
    marcos.flatMap((ocupante, marco) =>
      ocupante?.de === 'tuya' && ocupante.region === region ? [marco] : [],
    );
  const antes = suyasEn(estado);
  if (estado.regiones[region]?.forma !== 'pequenas') {
    return { estado, hecho: { tipo: 'nada-que-juntar', region } };
  }
  const conseguido = conseguirBloque(estado);
  const movidas = conseguido.estado.copias - estado.copias;
  const { bloque } = conseguido;
  if (bloque === null) {
    const suyas = suyasEn(conseguido.estado).filter((marco) => !antes.includes(marco)).length;
    return { estado: conseguido.estado, hecho: { tipo: 'sin-bloque', region, movidas, suyas } };
  }
  const copiadas = antes.length;
  return {
    estado: {
      ...conRegion(conseguido.estado, region, { forma: 'enorme', bloque }),
      marcos: ocuparBloque(conseguido.estado.marcos, region, bloque),
      copias: conseguido.estado.copias + copiadas,
    },
    hecho: { tipo: 'junta', region, bloque, copiadas, movidas },
  };
}

function vaciarMarco(estado: Estado, marco: number, ocupante: Ocupante | null): Paso {
  if (ocupante === null) return { estado, hecho: { tipo: 'ya-libre', marco } };
  if (ocupante.de === 'tuya') return { estado, hecho: { tipo: 'del-proceso', marco } };
  return {
    estado: { ...estado, marcos: poner(estado.marcos, marco, null) },
    hecho: { tipo: 'quita', marco },
  };
}

function colocar(estado: Estado, marco: number, que: 'otro' | 'sistema' | 'nada'): Paso {
  const ocupante = estado.marcos[marco];
  if (ocupante === undefined) return { estado, hecho: { tipo: 'no-existe' } };
  if (que === 'nada') return vaciarMarco(estado, marco, ocupante);
  if (ocupante !== null) return { estado, hecho: { tipo: 'ocupado', marco } };
  const region = quienReserva(estado, bloqueDe(marco));
  if (region !== null) return { estado, hecho: { tipo: 'guardado', marco, region } };
  const n = estado.creadas[que] + 1;
  const nueva: Ocupante = que === 'otro' ? { de: 'otro', n } : { de: 'sistema', n, nacio: marco };
  return {
    estado: {
      ...estado,
      marcos: poner(estado.marcos, marco, nueva),
      creadas: { ...estado.creadas, [que]: n },
    },
    hecho: { tipo: 'coloca', marco },
  };
}

function cerrarOtro(estado: Estado): Paso {
  const cuantasHay = estado.marcos.filter((ocupante) => ocupante?.de === 'otro').length;
  if (cuantasHay === 0) return { estado, hecho: { tipo: 'nada-que-cerrar' } };
  return {
    estado: {
      ...estado,
      marcos: estado.marcos.map((ocupante) => (ocupante?.de === 'otro' ? null : ocupante)),
    },
    hecho: { tipo: 'cierra', cuantas: cuantasHay },
  };
}

function elegir(estado: Estado, politica: Politica, compacta: boolean): Paso {
  const yaEraAsi = estado.politica === politica && estado.compacta === compacta;
  return {
    estado: yaEraAsi ? estado : { ...estado, politica, compacta },
    hecho: { tipo: yaEraAsi ? 'ya-se-hacia' : 'elige', politica, compacta },
  };
}

function pasosDe(estado: Estado, accion: Accion): readonly Paso[] {
  switch (accion.tipo) {
    case 'tocar':
      return tocar(estado, { region: accion.region, pagina: accion.pagina });
    case 'soltar':
      return soltar(estado, { region: accion.region, pagina: accion.pagina });
    case 'juntar':
      return [juntar(estado, accion.region)];
    case 'mover':
      return [mover(estado) ?? { estado, hecho: { tipo: 'nada-que-mover' } }];
    case 'colocar':
      return [colocar(estado, accion.marco, accion.que)];
    case 'cerrar-otro':
      return [cerrarOtro(estado)];
    case 'elegir':
      return [elegir(estado, accion.politica, accion.compacta)];
  }
}

const sonIguales = (una: Accion, otra: Accion | undefined): boolean =>
  otra !== undefined &&
  Object.keys(una).length === Object.keys(otra).length &&
  Object.entries(una).every(
    ([clave, valor]) => new Map<string, unknown>(Object.entries(otra)).get(clave) === valor,
  );

const COMO_ATIENDE = {
  pequenas: 'da siempre páginas pequeñas',
  'enorme-al-tocar': 'da la página enorme en el primer toque',
  reservar: 'reserva un bloque y promueve cuando se llena',
};

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'tocar':
      return `El proceso escribe en la página ${accion.pagina} de la región ${letraDe(accion.region)}`;
    case 'soltar':
      return `El proceso suelta la página ${accion.pagina} de la región ${letraDe(accion.region)}`;
    case 'juntar':
      return `El sistema junta la región ${letraDe(accion.region)} en una página enorme`;
    case 'mover':
      return 'La compactación mueve una página';
    case 'colocar':
      if (accion.que === 'nada') return `Se vacía el marco ${accion.marco}`;
      return accion.que === 'otro'
        ? `Otro proceso ocupa el marco ${accion.marco}`
        : `El sistema operativo ocupa el marco ${accion.marco}`;
    case 'cerrar-otro':
      return 'Se cierran los otros procesos';
    case 'elegir':
      return `Desde ahora el sistema ${COMO_ATIENDE[accion.politica]}${accion.compacta ? ' y compacta si le falta un bloque' : ''}`;
  }
}

const despuesDeMover = (movidas: number): string =>
  movidas === 0
    ? ''
    : `, después de mover ${cuantas(movidas, 'página', 'páginas')} mientras el proceso esperaba`;

const hanCambiado = (suyas: number): string => {
  if (suyas === 0) return '';
  return suyas === 1
    ? ', y una de ellas ha cambiado de marco'
    : `, y ${suyas} de ellas han cambiado de marco`;
};

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'sin-fallo':
      return `La página ${hecho.pagina} de la región ${letraDe(hecho.region)} ya tiene marco, así que no hay fallo.`;
    case 'pagina-pequena':
      return `Fallo de página. El sistema pone una página pequeña en el marco ${hecho.marco}${despuesDeMover(hecho.movidas)}.`;
    case 'pagina-enorme':
      return `Fallo de página. El sistema entrega el bloque ${hecho.bloque} entero, ${MARCOS_POR_BLOQUE} marcos, a la región ${letraDe(hecho.region)}${despuesDeMover(hecho.movidas)}.`;
    case 'reserva':
      return `Fallo de página. El sistema aparta el bloque ${hecho.bloque} para la región ${letraDe(hecho.region)} y entrega solo el marco de la página ${hecho.pagina}${despuesDeMover(hecho.movidas)}.`;
    case 'en-su-sitio':
      return hecho.faltan === 0
        ? `Fallo de página. La página ${hecho.pagina} ocupa el último marco que quedaba en su bloque.`
        : `Fallo de página. La página ${hecho.pagina} va al marco ${hecho.marco}, que estaba guardado para ella. Al bloque le faltan ${hecho.faltan}.`;
    case 'promocion':
      return `El bloque de la región ${letraDe(hecho.region)} está completo. El sistema cambia sus ${MARCOS_POR_BLOQUE} entradas por una, sin copiar nada.`;
    case 'reserva-rota':
      return `No quedan marcos sueltos. El sistema renuncia a la reserva de la región ${letraDe(hecho.region)}, que es la que lleva más tiempo sin crecer, y reparte los marcos que le quedaban al bloque ${hecho.bloque}.`;
    case 'sin-memoria':
      return 'No queda ningún marco libre, así que el proceso no puede tener esa página.';
    case 'junta': {
      const destino = `al bloque ${hecho.bloque}, llena de ceros el resto y deja una sola entrada para la región ${letraDe(hecho.region)}.`;
      const copiadas = cuantas(hecho.copiadas, 'página', 'páginas');
      return hecho.movidas === 0
        ? `El sistema copia ${copiadas} ${destino}`
        : `El sistema mueve ${cuantas(hecho.movidas, 'página', 'páginas')} para dejar libre un bloque. Después copia ${copiadas} ${destino}`;
    }
    case 'nada-que-juntar':
      return `En la región ${letraDe(hecho.region)} no hay páginas pequeñas sueltas que juntar.`;
    case 'sin-bloque':
      return hecho.movidas === 0
        ? `No hay ningún bloque libre al que llevar la región ${letraDe(hecho.region)}, y se queda como está.`
        : `El sistema mueve ${cuantas(hecho.movidas, 'página', 'páginas')} y ni así queda libre un bloque entero. La región ${letraDe(hecho.region)} sigue con páginas pequeñas${hanCambiado(hecho.suyas)}.`;
    case 'suelta':
      return `El proceso suelta la página ${hecho.pagina} de la región ${letraDe(hecho.region)} y su marco queda libre.`;
    case 'suelta-de-la-reserva':
      return `El proceso suelta la página ${hecho.pagina} de la región ${letraDe(hecho.region)}, y su marco vuelve a quedar guardado para ella.`;
    case 'deshace-la-reserva':
      return `El proceso suelta la página ${hecho.pagina}, la única que tenía en la región ${letraDe(hecho.region)}. El sistema deshace la reserva y el bloque ${hecho.bloque} queda libre entero.`;
    case 'parte':
      return `El proceso suelta la página ${hecho.pagina} de la región ${letraDe(hecho.region)} y su marco queda libre. La página enorme se parte, y las otras quince siguen en su sitio, ahora con una entrada cada una.`;
    case 'nada-que-soltar':
      return `La página ${hecho.pagina} de la región ${letraDe(hecho.region)} no tiene marco. No hay nada que soltar.`;
    case 'mueve':
      return `La compactación copia la página del marco ${hecho.de} al marco ${hecho.a} y corrige la entrada que apuntaba a ella.`;
    case 'nada-que-mover':
      return 'Las dos búsquedas se han cruzado, o no queda nada que se pueda mover. La compactación ha terminado.';
    case 'coloca':
      return `El marco ${hecho.marco} queda ocupado.`;
    case 'quita':
      return `El marco ${hecho.marco} queda libre.`;
    case 'ocupado':
      return `El marco ${hecho.marco} ya está ocupado, y se queda como está.`;
    case 'guardado':
      return `El marco ${hecho.marco} está guardado para la región ${letraDe(hecho.region)}, y se queda como está.`;
    case 'del-proceso':
      return `En el marco ${hecho.marco} hay una página del proceso. Para vaciarlo, suéltala.`;
    case 'ya-libre':
      return `En el marco ${hecho.marco} no había ninguna página.`;
    case 'cierra':
      return `Los otros procesos terminan y dejan libres ${cuantas(hecho.cuantas, 'marco', 'marcos')}, cada uno donde estaba.`;
    case 'nada-que-cerrar':
      return 'No hay ningún otro proceso abierto.';
    case 'elige': {
      const siNoHay = hecho.compacta ? 'compacta con el proceso esperando' : 'da una página pequeña';
      const bloque = hecho.politica === 'pequenas' ? '' : ` Si no encuentra un bloque entero, ${siNoHay}.`;
      return `En los próximos fallos el sistema ${COMO_ATIENDE[hecho.politica]}.${bloque}`;
    }
    case 'ya-se-hacia':
      return 'El sistema ya atendía así los fallos.';
    case 'no-existe':
      return 'Eso no existe en esta memoria.';
  }
}

const cifra = (
  nombre: string,
  valor: number,
): { nombre: string; valor: string; categoria: 'ilustracion' } => ({
  nombre,
  valor: String(valor),
  categoria: 'ilustracion',
});

function examinarMemoria(estado: Estado): PiezaViva {
  const libres = bloquesLibres(estado.marcos, bloquesCon(estado, 'reservada')).length;
  const bloques = Math.ceil(estado.marcos.length / MARCOS_POR_BLOQUE);
  return {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria física',
    valor: `${cuantas(marcosLibres(estado.marcos), 'marco libre', 'marcos libres')}, ${cuantas(libres, 'bloque entero', 'bloques enteros')}`,
    explicacion:
      'Una fila de marcos. Para una página pequeña vale cualquiera que esté libre. Para una enorme hace falta un bloque entero.',
    cifras: [
      cifra('Marcos libres', marcosLibres(estado.marcos)),
      cifra('Bloques libres enteros', libres),
      cifra('Páginas copiadas', estado.copias),
    ],
    termino: 'marco-de-pagina',
    partes: Array.from({ length: bloques }, (_, bloque) => `bloque-${bloque}`),
    relaciones: [],
  };
}

function examinarBloque(estado: Estado, bloque: number): PiezaViva | null {
  const suyos = estado.marcos.slice(bloque * MARCOS_POR_BLOQUE, (bloque + 1) * MARCOS_POR_BLOQUE);
  if (suyos.length === 0) return null;
  const libres = marcosLibres(suyos);
  const dueno = estado.regiones.findIndex((region) => region.bloque === bloque);
  const forma = estado.regiones[dueno]?.forma;
  const fija = suyos.some((ocupante) => ocupante?.de === 'sistema');
  const enUso = `${cuantas(libres, 'libre', 'libres')} de ${suyos.length}`;
  const como = {
    enorme: {
      valor: `una página enorme de la región ${letraDe(dueno)}`,
      porque: 'Lo ocupa una sola página.',
    },
    reservada: {
      valor: `reservado, ${enUso}`,
      porque: `El sistema lo guarda para la región ${letraDe(dueno)} y solo entrega los marcos que toca.`,
    },
  };
  const comun = {
    id: `bloque-${bloque}`,
    padre: 'memoria',
    nombre: `Bloque ${bloque}`,
    partes: suyos.map((_, marco) => `marco-${bloque * MARCOS_POR_BLOQUE + marco}`),
    relaciones: [],
  };
  if (forma === 'enorme' || forma === 'reservada') {
    return { ...comun, valor: como[forma].valor, explicacion: como[forma].porque };
  }
  if (libres === suyos.length) {
    return { ...comun, valor: 'libre entero', explicacion: 'Aquí cabe una página enorme.' };
  }
  return {
    ...comun,
    valor: enUso,
    explicacion: fija
      ? 'Tiene memoria del sistema operativo, que no se puede mover. Ni compactando servirá para una página enorme.'
      : 'Aquí no cabe una página enorme mientras quede un solo marco ocupado. Si hay huecos en otros bloques, compactar puede vaciarlo.',
  };
}

const COMO_SE_LLAMA = { otro: 'de otro proceso', sistema: 'del sistema operativo' };

function examinarMarco(estado: Estado, marco: number): PiezaViva | null {
  const ocupante = estado.marcos[marco];
  if (ocupante === undefined) return null;
  const bloque = bloqueDe(marco);
  const reserva = quienReserva(estado, bloque);
  const libre = reserva === null ? 'libre' : `guardado para la región ${letraDe(reserva)}`;
  return {
    id: `marco-${marco}`,
    padre: `bloque-${bloque}`,
    nombre: `Marco ${marco}`,
    valor: ocupante === null ? libre : 'ocupado',
    explicacion:
      ocupante === null
        ? 'Un trozo de memoria física que no usa nadie.'
        : 'Un trozo de memoria física con una página dentro. Si se lleva a otro marco, este queda libre.',
    termino: 'marco-de-pagina',
    partes: ocupante === null ? [] : [idDe(ocupante)],
    relaciones: [],
  };
}

function examinarPagina(estado: Estado, id: string): PiezaViva | null {
  const marco = estado.marcos.findIndex((ocupante) => ocupante !== null && idDe(ocupante) === id);
  const ocupante = estado.marcos[marco] ?? null;
  if (ocupante === null) return null;
  const comun = { id, padre: `marco-${marco}`, partes: [], relaciones: [] };
  if (ocupante.de === 'tuya') {
    const usada = estado.regiones[ocupante.region]?.tocadas.includes(ocupante.pagina) ?? false;
    return {
      ...comun,
      nombre: `Página ${ocupante.pagina} de la región ${letraDe(ocupante.region)}`,
      valor: usada ? 'usada' : 'entregada sin usar',
      explicacion: usada
        ? 'El proceso ha escrito en ella.'
        : 'El proceso no la ha tocado nunca. Está aquí porque venía en el bloque.',
    };
  }
  const semueve = ocupante.de === 'otro';
  return {
    ...comun,
    nombre: `Página ${ocupante.n} ${COMO_SE_LLAMA[ocupante.de]}`,
    valor: semueve ? 'se puede mover' : 'no se puede mover',
    explicacion: semueve
      ? 'Al cambiarla de marco basta con corregir la entrada que apunta a ella. Su proceso no lo nota.'
      : 'El sistema operativo la usa por su dirección física. Si la cambiara de sitio, sus punteros dejarían de valer.',
  };
}

function examinarProceso(estado: Estado): PiezaViva {
  const marcos = estado.marcos.filter((ocupante) => ocupante?.de === 'tuya').length;
  const usadas = estado.regiones.reduce((suma, { tocadas }) => suma + tocadas.length, 0);
  return {
    id: 'proceso',
    padre: null,
    nombre: 'El proceso que miramos',
    valor: `${cuantas(marcos, 'marco', 'marcos')}, ${cuantas(usadas, 'página usada', 'páginas usadas')}`,
    explicacion:
      'Va escribiendo en sus páginas. Los marcos que tiene son su memoria residente, los haya usado o no.',
    cifras: [
      cifra('Marcos que tiene', marcos),
      cifra('Páginas que ha tocado', usadas),
      cifra('Fallos de página', estado.fallos),
    ],
    partes: estado.regiones.map((_, region) => `region-${region}`),
    relaciones: [],
  };
}

function examinarRegion(estado: Estado, lugar: number): PiezaViva | null {
  const region = estado.regiones[lugar];
  if (region === undefined) return null;
  const suyas = estado.marcos.flatMap((ocupante) =>
    ocupante?.de === 'tuya' && ocupante.region === lugar ? [idDe(ocupante)] : [],
  );
  const valores = {
    vacia: 'sin páginas',
    pequenas: cuantas(suyas.length, 'página pequeña', 'páginas pequeñas'),
    reservada: `${suyas.length} de ${MARCOS_POR_BLOQUE} en un bloque reservado`,
    enorme: `una página enorme, ${region.tocadas.length} de ${MARCOS_POR_BLOQUE} usadas`,
  };
  const explicaciones = {
    vacia:
      'El proceso la tiene pedida y ahora mismo no hay ninguna página suya en la memoria. No gasta marcos.',
    pequenas: 'Cada página tiene su marco, su entrada en la tabla y su traducción en la TLB.',
    reservada: 'Cada página va cayendo en el marco que le toca. Cuando estén todas, se juntarán en una.',
    enorme: 'Una sola entrada en la tabla y una sola traducción en la TLB para todas.',
  };
  const { bloque } = region;
  return {
    id: `region-${lugar}`,
    padre: 'proceso',
    nombre: `Región ${letraDe(lugar)}`,
    valor: valores[region.forma],
    explicacion: explicaciones[region.forma],
    ...(region.forma === 'enorme' ? { termino: 'pagina-enorme' } : {}),
    partes: [],
    relaciones: [
      ...(bloque === null
        ? []
        : [
            {
              tipo: 'apunta' as const,
              hacia: `bloque-${bloque}`,
              explicacion:
                region.forma === 'enorme' ? 'Con una sola entrada.' : 'Es el bloque que tiene guardado.',
            },
          ]),
      ...suyas.map((hacia) => ({
        tipo: 'posee' as const,
        hacia,
        explicacion: 'Es una de las páginas que ocupan memoria.',
      })),
    ],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'memoria') return examinarMemoria(estado);
  if (id === 'proceso') return examinarProceso(estado);
  const { clase, numero } = /^(?<clase>bloque|marco|region)-(?<numero>\d+)$/u.exec(id)?.groups ?? {};
  if (clase === 'bloque') return examinarBloque(estado, Number(numero));
  if (clase === 'marco') return examinarMarco(estado, Number(numero));
  if (clase === 'region') return examinarRegion(estado, Number(numero));
  return examinarPagina(estado, id);
}

const RAICES = ['proceso', 'memoria'];

/** Todas las piezas que se pueden señalar en un estado, con su ficha. */
function piezasDe(estado: Estado): ReadonlyMap<string, PiezaViva> {
  const vistas = new Map<string, PiezaViva>();
  const cola = [...RAICES];
  for (const id of cola) {
    const pieza = examinar(estado, id);
    if (pieza === null) continue;
    vistas.set(id, pieza);
    cola.push(...pieza.partes);
  }
  return vistas;
}

/** Las piezas que han cambiado de un estado a otro. Salen de comparar, así que no se puede olvidar ninguna. */
function cambiadas(antes: Estado, despues: Estado): readonly string[] {
  if (antes === despues) return [];
  const [unas, otras] = [piezasDe(antes), piezasDe(despues)];
  return [...new Set([...unas.keys(), ...otras.keys()])].filter((id) =>
    haCambiado(unas.get(id) ?? null, otras.get(id) ?? null),
  );
}

/** Lo que el lector hace por su cuenta no gasta el guion. Un paso del guion se gasta aunque ya no proceda. */
function reducir(
  estado: Estado,
  accion: Accion,
): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const sucesos: Suceso[] = [];
  let actual = estado;
  for (const paso of pasosDe(estado, accion)) {
    sucesos.push({ ...paso.hecho, piezas: cambiadas(actual, paso.estado) });
    actual = paso.estado;
  }
  const [toca, ...resto] = estado.pendientes;
  return { estado: sonIguales(accion, toca) ? { ...actual, pendientes: resto } : actual, sucesos };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-memoria-fisica-fragmentada',
  iniciar,
  reducir,
  siguiente: ({ pendientes }) => pendientes[0] ?? null,
  describir,
  narrar: (suceso) => ({ texto: contar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'una página enorme ocupa un bloque entero, y en orden',
      seCumple: ({ marcos, regiones }) =>
        regiones.every(
          ({ forma, bloque }, region) =>
            forma !== 'enorme' ||
            (bloque !== null &&
              PAGINAS.every((pagina) => {
                const ocupante = marcos[bloque * MARCOS_POR_BLOQUE + pagina];
                return ocupante?.de === 'tuya' && ocupante.region === region && ocupante.pagina === pagina;
              })),
        ),
    },
    {
      nombre: 'la memoria del sistema operativo no cambia nunca de marco',
      seCumple: ({ marcos }) =>
        marcos.every((ocupante, marco) => ocupante?.de !== 'sistema' || ocupante.nacio === marco),
    },
    {
      nombre: 'cada página que el proceso ha usado está en un marco y solo en uno',
      seCumple: ({ marcos, regiones }) =>
        regiones.every(({ tocadas }, region) =>
          tocadas.every(
            (pagina) =>
              marcos.filter(
                (ocupante) =>
                  ocupante?.de === 'tuya' && ocupante.region === region && ocupante.pagina === pagina,
              ).length === 1,
          ),
        ),
    },
  ],
};

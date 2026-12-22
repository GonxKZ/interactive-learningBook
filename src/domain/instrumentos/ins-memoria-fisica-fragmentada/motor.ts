/**
 * Un proceso va tocando sus páginas y el sistema operativo decide con qué marcos las atiende. Junta tres
 * maneras de hacerlo: solo páginas pequeñas, una página enorme en el primer toque (lo que hace Linux con las
 * páginas enormes transparentes) y reservar un bloque para juntarlo cuando esté lleno (Navarro y otros, 2002).
 */
import type { PiezaViva, Motor, Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  MARCOS_POR_BLOQUE,
  bloqueDe,
  bloquesLibres,
  leerMarcos,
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

export type Suceso =
  | ({ readonly tipo: 'sin-fallo'; readonly primeraVez: boolean } & Sitio)
  | ({ readonly tipo: 'pagina-pequena'; readonly marco: number; readonly movidas: number } & Sitio)
  | ({ readonly tipo: 'pagina-enorme'; readonly bloque: number; readonly movidas: number } & Sitio)
  | ({ readonly tipo: 'reserva'; readonly bloque: number; readonly movidas: number } & Sitio)
  | ({ readonly tipo: 'en-su-sitio'; readonly marco: number; readonly faltan: number } & Sitio)
  | { readonly tipo: 'promocion'; readonly region: number }
  | { readonly tipo: 'reserva-rota'; readonly region: number; readonly bloque: number }
  | ({ readonly tipo: 'sin-memoria' } & Sitio)
  | { readonly tipo: 'junta'; readonly region: number; readonly bloque: number; readonly copiadas: number }
  | { readonly tipo: 'nada-que-juntar' | 'sin-bloque'; readonly region: number }
  | ({ readonly tipo: 'suelta'; readonly marco: number; readonly parte: boolean } & Sitio)
  | ({ readonly tipo: 'nada-que-soltar' } & Sitio)
  | { readonly tipo: 'mueve'; readonly pagina: string; readonly de: number; readonly a: number }
  | { readonly tipo: 'nada-que-mover' | 'nada-que-cerrar' | 'no-existe' }
  | { readonly tipo: 'coloca'; readonly pagina: string; readonly marco: number }
  | { readonly tipo: 'quita'; readonly pagina: string; readonly marco: number }
  | { readonly tipo: 'ocupado' | 'ya-libre'; readonly marco: number }
  | { readonly tipo: 'cierra'; readonly cuantas: number }
  | { readonly tipo: 'elige' | 'ya-se-hacia'; readonly politica: Politica; readonly compacta: boolean };

interface Resultado {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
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

function mover(estado: Estado): { readonly estado: Estado; readonly suceso: Suceso } | null {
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
    suceso: { tipo: 'mueve', pagina: idDe(ocupante), ...paso },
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

/** Un marco suelto. Si solo quedan los reservados, se rompe la reserva que lleva más tiempo sin crecer. */
function conseguirMarco(estado: Estado): Resultado & { readonly marco: number | null } {
  const reservados = bloquesCon(estado, 'reservada');
  const marco = estado.marcos.findIndex(
    (ocupante, lugar) => ocupante === null && !reservados.includes(bloqueDe(lugar)),
  );
  if (marco !== -1) return { estado, sucesos: [], marco };

  const conHueco = estado.regiones
    .map((region, lugar) => ({ ...region, lugar }))
    .filter(({ forma }) => forma === 'reservada')
    .sort((una, otra) => una.ultimo - otra.ultimo);
  const [victima] = conHueco;
  if (victima?.bloque === undefined || victima.bloque === null) return { estado, sucesos: [], marco: null };
  const rota = conRegion(estado, victima.lugar, { forma: 'pequenas', bloque: null });
  return {
    estado: rota,
    sucesos: [{ tipo: 'reserva-rota', region: victima.lugar, bloque: victima.bloque }],
    marco: rota.marcos.findIndex(
      (ocupante, lugar) => ocupante === null && bloqueDe(lugar) === victima.bloque,
    ),
  };
}

function darPaginaPequena(estado: Estado, sitio: Sitio, movidas: number): Resultado {
  const conseguido = conseguirMarco(estado);
  const { marco } = conseguido;
  const region = conseguido.estado.regiones[sitio.region];
  if (marco === null || region === undefined) return { estado, sucesos: [{ tipo: 'sin-memoria', ...sitio }] };
  const fallos = estado.fallos + 1;
  return {
    estado: {
      ...conRegion(conseguido.estado, sitio.region, {
        forma: 'pequenas',
        tocadas: conTocada(region, sitio.pagina),
        ultimo: fallos,
      }),
      marcos: poner(conseguido.estado.marcos, marco, { de: 'tuya', ...sitio }),
      fallos,
    },
    sucesos: [...conseguido.sucesos, { tipo: 'pagina-pequena', ...sitio, marco, movidas }],
  };
}

function rellenarReserva(estado: Estado, region: Region, bloque: number, sitio: Sitio): Resultado {
  const marco = bloque * MARCOS_POR_BLOQUE + sitio.pagina;
  const tocadas = conTocada(region, sitio.pagina);
  const faltan = MARCOS_POR_BLOQUE - tocadas.length;
  const fallos = estado.fallos + 1;
  const promocion: readonly Suceso[] = faltan === 0 ? [{ tipo: 'promocion', region: sitio.region }] : [];
  return {
    estado: {
      ...conRegion(estado, sitio.region, {
        forma: faltan === 0 ? 'enorme' : 'reservada',
        bloque,
        tocadas,
        ultimo: fallos,
      }),
      marcos: poner(estado.marcos, marco, { de: 'tuya', ...sitio }),
      fallos,
    },
    sucesos: [{ tipo: 'en-su-sitio', ...sitio, marco, faltan }, ...promocion],
  };
}

function primerToque(estado: Estado, region: Region, sitio: Sitio): Resultado {
  const conseguido = conseguirBloque(estado);
  const movidas = conseguido.estado.copias - estado.copias;
  const { bloque } = conseguido;
  if (bloque === null) return darPaginaPequena(conseguido.estado, sitio, movidas);
  if (estado.politica === 'reservar') {
    return {
      ...rellenarReserva(conseguido.estado, region, bloque, sitio),
      sucesos: [{ tipo: 'reserva', ...sitio, bloque, movidas }],
    };
  }
  const fallos = estado.fallos + 1;
  return {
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
    sucesos: [{ tipo: 'pagina-enorme', ...sitio, bloque, movidas }],
  };
}

function tocar(estado: Estado, sitio: Sitio): Resultado {
  const region = estado.regiones[sitio.region];
  if (region === undefined || !PAGINAS.includes(sitio.pagina)) {
    return { estado, sucesos: [{ tipo: 'no-existe' }] };
  }
  if (marcoDe(estado, sitio.region, sitio.pagina) !== null) {
    const primeraVez = !region.tocadas.includes(sitio.pagina);
    return {
      estado: primeraVez
        ? conRegion(estado, sitio.region, { tocadas: conTocada(region, sitio.pagina) })
        : estado,
      sucesos: [{ tipo: 'sin-fallo', ...sitio, primeraVez }],
    };
  }
  if (region.forma === 'reservada' && region.bloque !== null) {
    return rellenarReserva(estado, region, region.bloque, sitio);
  }
  if (region.forma === 'vacia' && estado.politica !== 'pequenas') return primerToque(estado, region, sitio);
  return darPaginaPequena(estado, sitio, 0);
}

function soltar(estado: Estado, sitio: Sitio): Resultado {
  const region = estado.regiones[sitio.region];
  const marco = marcoDe(estado, sitio.region, sitio.pagina);
  if (region === undefined || marco === null) {
    return { estado, sucesos: [{ tipo: 'nada-que-soltar', ...sitio }] };
  }
  const parte = region.forma === 'enorme';
  return {
    estado: {
      ...conRegion(estado, sitio.region, {
        ...(parte ? { forma: 'pequenas', bloque: null } : {}),
        tocadas: region.tocadas.filter((pagina) => pagina !== sitio.pagina),
      }),
      marcos: poner(estado.marcos, marco, null),
    },
    sucesos: [{ tipo: 'suelta', ...sitio, marco, parte }],
  };
}

function juntar(estado: Estado, region: number): Resultado {
  const copiadas = estado.marcos.filter(
    (ocupante) => ocupante?.de === 'tuya' && ocupante.region === region,
  ).length;
  if (copiadas === 0 || estado.regiones[region]?.forma !== 'pequenas') {
    return { estado, sucesos: [{ tipo: 'nada-que-juntar', region }] };
  }
  const conseguido = conseguirBloque(estado);
  const { bloque } = conseguido;
  if (bloque === null) return { estado: conseguido.estado, sucesos: [{ tipo: 'sin-bloque', region }] };
  return {
    estado: {
      ...conRegion(conseguido.estado, region, { forma: 'enorme', bloque }),
      marcos: ocuparBloque(conseguido.estado.marcos, region, bloque),
      copias: conseguido.estado.copias + copiadas,
    },
    sucesos: [{ tipo: 'junta', region, bloque, copiadas }],
  };
}

function colocar(estado: Estado, marco: number, que: 'otro' | 'sistema' | 'nada'): Resultado {
  const ocupante = estado.marcos[marco];
  if (ocupante === undefined) return { estado, sucesos: [{ tipo: 'no-existe' }] };
  const reservado = bloquesCon(estado, 'reservada').includes(bloqueDe(marco));
  if (que === 'nada') {
    if (ocupante === null) return { estado, sucesos: [{ tipo: 'ya-libre', marco }] };
    if (ocupante.de === 'tuya') return { estado, sucesos: [{ tipo: 'ocupado', marco }] };
    return {
      estado: { ...estado, marcos: poner(estado.marcos, marco, null) },
      sucesos: [{ tipo: 'quita', pagina: idDe(ocupante), marco }],
    };
  }
  if (ocupante !== null || reservado) return { estado, sucesos: [{ tipo: 'ocupado', marco }] };
  const n = estado.creadas[que] + 1;
  const nueva: Ocupante = que === 'otro' ? { de: 'otro', n } : { de: 'sistema', n, nacio: marco };
  return {
    estado: {
      ...estado,
      marcos: poner(estado.marcos, marco, nueva),
      creadas: { ...estado.creadas, [que]: n },
    },
    sucesos: [{ tipo: 'coloca', pagina: idDe(nueva), marco }],
  };
}

function cerrarOtro(estado: Estado): Resultado {
  const cuantasHay = estado.marcos.filter((ocupante) => ocupante?.de === 'otro').length;
  if (cuantasHay === 0) return { estado, sucesos: [{ tipo: 'nada-que-cerrar' }] };
  return {
    estado: {
      ...estado,
      marcos: estado.marcos.map((ocupante) => (ocupante?.de === 'otro' ? null : ocupante)),
    },
    sucesos: [{ tipo: 'cierra', cuantas: cuantasHay }],
  };
}

function elegir(estado: Estado, politica: Politica, compacta: boolean): Resultado {
  const yaEraAsi = estado.politica === politica && estado.compacta === compacta;
  return {
    estado: yaEraAsi ? estado : { ...estado, politica, compacta },
    sucesos: [{ tipo: yaEraAsi ? 'ya-se-hacia' : 'elige', politica, compacta }],
  };
}

function aplicar(estado: Estado, accion: Accion): Resultado {
  switch (accion.tipo) {
    case 'tocar':
      return tocar(estado, { region: accion.region, pagina: accion.pagina });
    case 'soltar':
      return soltar(estado, { region: accion.region, pagina: accion.pagina });
    case 'juntar':
      return juntar(estado, accion.region);
    case 'mover': {
      const movida = mover(estado);
      if (movida === null) return { estado, sucesos: [{ tipo: 'nada-que-mover' }] };
      return { estado: movida.estado, sucesos: [movida.suceso] };
    }
    case 'colocar':
      return colocar(estado, accion.marco, accion.que);
    case 'cerrar-otro':
      return cerrarOtro(estado);
    case 'elegir':
      return elegir(estado, accion.politica, accion.compacta);
  }
}

const sonIguales = (una: Accion, otra: Accion | undefined): boolean =>
  otra !== undefined &&
  Object.keys(una).length === Object.keys(otra).length &&
  Object.entries(una).every(
    ([clave, valor]) => new Map<string, unknown>(Object.entries(otra)).get(clave) === valor,
  );

/** Lo que el lector hace por su cuenta no gasta el guion. Un paso del guion se gasta aunque ya no proceda. */
function reducir(estado: Estado, accion: Accion): Resultado {
  const [toca, ...resto] = estado.pendientes;
  const resultado = aplicar(estado, accion);
  if (!sonIguales(accion, toca)) return resultado;
  return { ...resultado, estado: { ...resultado.estado, pendientes: resto } };
}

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

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'sin-fallo': {
      const piezas = ['proceso', `tuya-${suceso.region}-${suceso.pagina}`];
      const texto = `La página ${suceso.pagina} de la región ${letraDe(suceso.region)} ya tiene marco, así que no hay fallo.`;
      return suceso.primeraVez ? { texto, piezas } : { texto };
    }
    case 'pagina-pequena':
      return {
        texto: `Fallo de página. El sistema pone una página pequeña en el marco ${suceso.marco}${despuesDeMover(suceso.movidas)}.`,
        piezas: [
          `tuya-${suceso.region}-${suceso.pagina}`,
          `marco-${suceso.marco}`,
          `region-${suceso.region}`,
        ],
      };
    case 'pagina-enorme':
      return {
        texto: `Fallo de página. El sistema entrega el bloque ${suceso.bloque} entero, ${MARCOS_POR_BLOQUE} marcos, a la región ${letraDe(suceso.region)}${despuesDeMover(suceso.movidas)}.`,
        piezas: [`bloque-${suceso.bloque}`, `region-${suceso.region}`],
      };
    case 'reserva':
      return {
        texto: `Fallo de página. El sistema aparta el bloque ${suceso.bloque} para la región ${letraDe(suceso.region)} y entrega solo el marco de la página ${suceso.pagina}${despuesDeMover(suceso.movidas)}.`,
        piezas: [
          `bloque-${suceso.bloque}`,
          `region-${suceso.region}`,
          `tuya-${suceso.region}-${suceso.pagina}`,
        ],
      };
    case 'en-su-sitio':
      return {
        texto:
          suceso.faltan === 0
            ? `Fallo de página. La página ${suceso.pagina} ocupa el último marco que quedaba en su bloque.`
            : `Fallo de página. La página ${suceso.pagina} va al marco ${suceso.marco}, que estaba guardado para ella. Al bloque le faltan ${suceso.faltan}.`,
        piezas: [
          `tuya-${suceso.region}-${suceso.pagina}`,
          `marco-${suceso.marco}`,
          `region-${suceso.region}`,
        ],
      };
    case 'promocion':
      return {
        texto: `El bloque de la región ${letraDe(suceso.region)} está completo. El sistema cambia sus ${MARCOS_POR_BLOQUE} entradas por una, sin copiar nada.`,
        piezas: [`region-${suceso.region}`],
      };
    case 'reserva-rota':
      return {
        texto: `No quedan marcos sueltos. El sistema renuncia a la reserva de la región ${letraDe(suceso.region)}, que es la que lleva más tiempo sin crecer, y reparte los marcos que le quedaban al bloque ${suceso.bloque}.`,
        piezas: [`region-${suceso.region}`, `bloque-${suceso.bloque}`],
      };
    case 'sin-memoria':
      return { texto: 'No queda ningún marco libre, así que el proceso no puede tener esa página.' };
    case 'junta':
      return {
        texto: `El sistema copia ${cuantas(suceso.copiadas, 'página', 'páginas')} al bloque ${suceso.bloque}, llena de ceros el resto y deja una sola entrada para la región ${letraDe(suceso.region)}.`,
        piezas: [`region-${suceso.region}`, `bloque-${suceso.bloque}`],
      };
    case 'nada-que-juntar':
      return {
        texto: `En la región ${letraDe(suceso.region)} no hay páginas pequeñas sueltas que juntar.`,
      };
    case 'sin-bloque':
      return {
        texto: `No hay ningún bloque libre al que llevar la región ${letraDe(suceso.region)}, y se queda como está.`,
      };
    case 'suelta':
      return {
        texto: suceso.parte
          ? `El proceso suelta la página ${suceso.pagina}. La página enorme se parte, y las otras quince siguen en su sitio, ahora con una entrada cada una.`
          : `El proceso suelta la página ${suceso.pagina} de la región ${letraDe(suceso.region)} y su marco queda libre.`,
        piezas: [`region-${suceso.region}`, `marco-${suceso.marco}`],
      };
    case 'nada-que-soltar':
      return {
        texto: `La página ${suceso.pagina} de la región ${letraDe(suceso.region)} no tiene marco. No hay nada que soltar.`,
      };
    case 'mueve':
      return {
        texto: `La compactación copia la página del marco ${suceso.de} al marco ${suceso.a} y corrige la entrada que apuntaba a ella.`,
        piezas: [suceso.pagina, `marco-${suceso.de}`, `marco-${suceso.a}`],
      };
    case 'nada-que-mover':
      return {
        texto:
          'Las dos búsquedas se han cruzado, o no queda nada que se pueda mover. La compactación ha terminado.',
      };
    case 'coloca':
      return {
        texto: `El marco ${suceso.marco} queda ocupado.`,
        piezas: [suceso.pagina, `marco-${suceso.marco}`],
      };
    case 'quita':
      return {
        texto: `El marco ${suceso.marco} queda libre.`,
        piezas: [suceso.pagina, `marco-${suceso.marco}`],
      };
    case 'ocupado':
      return {
        texto: `El marco ${suceso.marco} está ocupado o reservado, y se queda como está.`,
      };
    case 'ya-libre':
      return { texto: `El marco ${suceso.marco} ya estaba libre.` };
    case 'cierra':
      return {
        texto: `Los otros procesos terminan y dejan libres ${cuantas(suceso.cuantas, 'marco', 'marcos')}, cada uno donde estaba.`,
        piezas: ['memoria'],
      };
    case 'nada-que-cerrar':
      return { texto: 'No hay ningún otro proceso abierto.' };
    case 'elige': {
      const siNoHay = suceso.compacta ? 'compacta con el proceso esperando' : 'da una página pequeña';
      const bloque = suceso.politica === 'pequenas' ? '' : ` Si no encuentra un bloque entero, ${siNoHay}.`;
      return { texto: `En los próximos fallos el sistema ${COMO_ATIENDE[suceso.politica]}.${bloque}` };
    }
    case 'ya-se-hacia':
      return { texto: 'El sistema ya atendía así los fallos.' };
    case 'no-existe':
      return { texto: 'Eso no existe en esta memoria.' };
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
  const enUso = `${libres} libres de ${suyos.length}`;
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
  const reserva = estado.regiones.findIndex(
    (region) => region.forma === 'reservada' && region.bloque === bloque,
  );
  const libre = reserva === -1 ? 'libre' : `guardado para la región ${letraDe(reserva)}`;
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
    vacia: 'sin tocar',
    pequenas: cuantas(suyas.length, 'página pequeña', 'páginas pequeñas'),
    reservada: `${suyas.length} de ${MARCOS_POR_BLOQUE} en un bloque reservado`,
    enorme: `una página enorme, ${region.tocadas.length} de ${MARCOS_POR_BLOQUE} usadas`,
  };
  const explicaciones = {
    vacia: 'El proceso la ha pedido y todavía no ha escrito en ella. No gasta marcos.',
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

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-memoria-fisica-fragmentada',
  iniciar,
  reducir,
  siguiente: ({ pendientes }) => pendientes[0] ?? null,
  describir,
  narrar,
  piezas: () => ['proceso', 'memoria'],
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

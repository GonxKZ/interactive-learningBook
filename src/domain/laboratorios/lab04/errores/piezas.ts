/** Las piezas de la mesa `errores`: el programa, las variables, cada trozo de memoria y cada byte de sombra. */
import type { Cita, IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cantidad, enumerar, hexadecimal, numero } from '../comun/textos.ts';
import { leerEntero } from './bytes.ts';
import type { Bytes } from './bytes.ts';
import { BYTES_DE_UNA_CAPACIDAD } from './capacidades.ts';
import type { EstadoDeCapacidades } from './capacidades.ts';
import { TERRENO, recorrerLista } from './confiado.ts';
import type { Confiado } from './confiado.ts';
import { CASILLA, vale } from './generaciones.ts';
import type { EstadoDeGeneraciones } from './generaciones.ts';
import { mirar } from './iniciada.ts';
import type { EstadoDeIniciada } from './iniciada.ts';
import type { EstadoDeErrores, Puesto, Respuesta } from './motor.ts';
import type { Entregado, EstadoDeNada } from './nada.ts';
import { FALTAS_EN_CORTO, NOMBRES, contarFinal, enHexadecimal } from './narrar.ts';
import type { Clase, Falta } from './narrar.ts';
import { bytesDeClase } from './por-clases.ts';
import { escribirEnC } from './programa.ts';
import {
  GRANULO,
  LIBERADA,
  ZONA_ROJA,
  bloqueEn,
  direccionDe,
  direccionDeSombra,
  sombraDe,
  zonaRojaDe,
} from './sombra.ts';
import type { BloqueConZonas, EstadoDeSombra } from './sombra.ts';

export const CITA_ASAN: Cita = { recurso: '04-paper-2012-serebryany-asan-2012', lugar: '§3.1, p. 3' };
export const CITA_CUARENTENA: Cita = {
  recurso: '04-paper-2012-serebryany-asan-2012',
  lugar: '§3.3, p. 4',
};
export const CITA_MSAN: Cita = { recurso: '04-paper-2015-stepanov-msan-2015', lugar: '§3.1, p. 2' };
export const CITA_HANDLES: Cita = {
  recurso: '04-guia_curso-2018-floooh-handles',
  lugar: 'Actualización del 28 de noviembre de 2018',
};
export const CITA_CHERI: Cita = {
  recurso: '04-paper-2019-watson-cheri-intro-2019',
  lugar: 'p. 8-9',
};
export const CITA_REVOCAR: Cita = { recurso: '04-paper-2020-filardo-cornucopia-2020', lugar: 'p. 3-4' };
const N3220 = '04-especificacion-2024-wg14-c23-n3220';
export const CITA_FREE: Cita = { recurso: N3220, lugar: '§7.24.3.3, párr. 2, p. 365' };
/** Desde cuándo y hasta cuándo existe lo que se pide con `malloc`. */
const CITA_VIDA: Cita = { recurso: N3220, lugar: '§7.24.3, párr. 1, p. 364' };
/** El tamaño delante de cada bloque y los enlaces dentro de los libres. */
const CITA_CABECERAS: Cita = { recurso: '04-paper-1995-wilson-alloc-1995', lugar: 'p. 27-28' };
/** Qué dice C de cada falta. */
const CITA_DE: Readonly<Record<Falta, Cita>> = {
  'uso-tras-liberar': { recurso: N3220, lugar: '§6.2.4, párr. 2, p. 37' },
  'doble-liberacion': CITA_FREE,
  'fuera-del-bloque': { recurso: N3220, lugar: '§6.5.7, párr. 9, p. 85' },
  'sin-inicializar': { recurso: N3220, lugar: '§7.24.3.6, párr. 2, p. 366' },
  fuga: CITA_VIDA,
  'puntero-nulo': { recurso: N3220, lugar: '§6.5.4.2, párr. 4, p. 82' },
  'puntero-caducado': { recurso: N3220, lugar: '§6.2.4, párr. 2, p. 37' },
  'malloc-sin-mirar': CITA_VIDA,
  'puntero-de-8': CITA_CHERI,
};

export const claveDe = (id: IdPieza): string => id.split('/')[0] ?? id;
export const idDeLinea = (cual: number): IdPieza => `programa/${cual}`;

const COMO_FUNCIONA: Readonly<Record<Clase, { readonly explicacion: string; readonly cita: Cita }>> = {
  nada: {
    explicacion:
      'Un puntero es un número y nada más. Este asignador guarda el tamaño de cada bloque justo delante y, dentro de los libres, dónde está el siguiente libre. Todo está en la misma memoria que escribe el programa.',
    cita: CITA_CABECERAS,
  },
  sombra: {
    explicacion:
      'El compilador añade una comprobación antes de cada acceso. Un byte de sombra dice, por cada ocho de memoria, cuáles se pueden tocar.',
    cita: CITA_ASAN,
  },
  valores: {
    explicacion:
      'Lleva apuntado qué bytes tienen un valor. Copiar uno que no lo tiene está bien. Avisa cuando el programa decide algo con él, lo usa como dirección o se lo pasa al sistema operativo.',
    cita: CITA_MSAN,
  },
  generaciones: {
    explicacion:
      'El programa no tiene direcciones. Tiene el número de un hueco y la generación con la que se le entregó, y la tabla compara las dos cosas cada vez que se usa.',
    cita: CITA_HANDLES,
  },
  capacidades: {
    explicacion:
      'Cada puntero lleva sus límites y una etiqueta que ningún programa puede fabricar. El procesador mira las dos cosas en cada acceso.',
    cita: CITA_CHERI,
  },
};

type Ficha = Omit<PiezaViva, 'categoria' | 'cita' | 'partes' | 'relaciones'> &
  Partial<Pick<PiezaViva, 'partes' | 'relaciones'>>;

const queApunta = (hacia: IdPieza, explicacion: string): RelacionViva => ({
  tipo: 'apunta',
  hacia,
  explicacion,
});

const bytes = (cuantos: number): string => cantidad(cuantos, 'byte', 'bytes');
const entre = (primero: number, cuantos: number): string =>
  cuantos === 1 ? `Byte ${numero(primero)}` : `Bytes ${numero(primero)} a ${numero(primero + cuantos - 1)}`;

/** Cómo se ven unos bytes: en hexadecimal, y `··` los que no tienen valor. */
const enBytes = (suyos: Bytes, vacios: readonly boolean[] = []): string =>
  suyos.map((byte, lugar) => (vacios[lugar] === true ? '··' : enHexadecimal(byte))).join(' ');

const comoTexto = (suyos: Bytes): string =>
  suyos.map((byte) => (byte > 32 && byte < 127 ? String.fromCharCode(byte) : '·')).join('');

const cifrasDe = (suyos: Bytes): NonNullable<PiezaViva['cifras']> =>
  suyos.length === 0
    ? []
    : [{ nombre: 'Como texto', valor: `\`${comoTexto(suyos)}\``, categoria: 'implementacion' }];

/** Los nombres de los bloques que están ahora en un sitio, y qué se lee de eso. */
function quienVive(reparto: readonly Entregado[], direccion: number): readonly string[] {
  return reparto.filter((uno) => uno.vivo && uno.direccion === direccion).map(({ bloque }) => bloque);
}

const rotuloDeDuenos = (duenos: readonly string[]): string => {
  if (duenos.length === 0) return 'Libre';
  return duenos.length === 1 ? `Es de ${duenos.join('')}` : `Es de ${enumerar(duenos)} a la vez`;
};

/** El grupo de las variables del programa, y cada una con lo que guarda. */
function piezasDeVariables<Valor>(
  clase: Clase,
  variables: Readonly<Record<string, Valor>>,
  leer: (valor: Valor) => Pick<Ficha, 'valor' | 'explicacion' | 'relaciones'>,
  explicacion = 'Liberar un bloque no cambia ninguna: las copias de un puntero no se enteran.',
): readonly Ficha[] {
  const padre = `${clase}/variables`;
  const fichas = Object.entries(variables).map(([nombre, valor]) => ({
    id: `${clase}/variable/${nombre}`,
    padre,
    nombre: `\`${nombre}\``,
    ...leer(valor),
  }));
  return [
    {
      id: padre,
      padre: clase,
      nombre: 'Las variables del programa',
      valor: cantidad(fichas.length, 'variable', 'variables'),
      explicacion,
      partes: fichas.map(({ id }) => id),
    },
    ...fichas,
  ];
}

const NULO = { valor: '`NULL`', explicacion: 'No lleva a ninguna parte.' } as const;

/** El terreno del asignador confiado: cada trozo con su cabecera y sus datos, y lo que queda sin cortar. */
function piezasDelTerreno(
  clase: 'nada' | 'capacidades',
  { cabecera: ancho, memoria, cortes, cima }: Confiado,
  reparto: readonly Entregado[],
  guardadas: EstadoDeCapacidades['guardadas'] = [],
): readonly Ficha[] {
  const padre = `${clase}/memoria`;
  const existe = (direccion: number): boolean => cortes.some((uno) => uno.direccion === direccion);
  const trozos = cortes.flatMap(({ direccion, mide }): readonly Ficha[] => {
    const id = `${clase}/trozo/${direccion}`;
    const duenos = quienVive(reparto, direccion);
    const libre = duenos.length === 0;
    const cabecera = leerEntero(memoria, direccion - ancho, ancho);
    const siguiente = leerEntero(memoria, direccion, GRANULO);
    const cuerpo = Array.from({ length: mide / GRANULO }, (_, lugar): Ficha => {
      const desde = direccion + lugar * GRANULO;
      const suyos = memoria.slice(desde, desde + GRANULO);
      const enlaza = libre && lugar === 0;
      const guardada = guardadas.find(({ en }) => en <= desde && desde < en + BYTES_DE_UNA_CAPACIDAD);
      return {
        id: `${id}/${lugar * GRANULO}`,
        padre: id,
        nombre: entre(desde, GRANULO),
        valor: `\`${enBytes(suyos)}\``,
        explicacion:
          guardada !== undefined
            ? `Es ${desde === guardada.en ? 'la primera mitad' : 'la segunda mitad'} de un puntero guardado, que aquí mide 16 bytes. Su etiqueta va aparte, y ${guardada.capacidad.valida ? 'la tiene' : 'se la han quitado'}.`
            : enlaza
              ? 'En un bloque libre, aquí guarda el asignador dónde está el siguiente libre. Un cero es que no hay más.'
              : libre
                ? 'El bloque está libre, y estos bytes siguen como los dejó el último que escribió.'
                : 'Datos del programa.',
        cifras: cifrasDe(suyos),
        relaciones:
          enlaza && existe(siguiente)
            ? [queApunta(`${clase}/trozo/${siguiente}`, 'Es el siguiente libre de su lista.')]
            : [],
      };
    });
    return [
      {
        id,
        padre,
        nombre: `Trozo del byte ${numero(direccion)}`,
        valor: rotuloDeDuenos(duenos),
        explicacion: `Mide ${bytes(mide)}, sin contar su cabecera.`,
        partes: [`${id}/cabecera`, ...cuerpo.map((una) => una.id)],
      },
      {
        id: `${id}/cabecera`,
        padre: id,
        nombre: 'Cabecera',
        valor: numero(cabecera),
        explicacion:
          cabecera === mide
            ? 'Es lo que mide el bloque. `free` lo lee para saber en qué lista ponerlo.'
            : `El bloque mide ${bytes(mide)}, pero alguien ha escrito encima y \`free\` leerá lo que hay ahora.`,
        cifras: [
          {
            nombre: 'Sus bytes',
            valor: `\`${enBytes(memoria.slice(direccion - ancho, direccion))}\``,
            categoria: 'implementacion',
          },
        ],
      },
      ...cuerpo,
    ];
  });
  const resto: Ficha = {
    id: `${clase}/sin-cortar`,
    padre,
    nombre: 'Sin repartir',
    valor: bytes(TERRENO - cima),
    explicacion: 'De aquí se corta un trozo nuevo cuando no hay ninguno libre de ese tamaño.',
  };
  return [
    {
      id: padre,
      padre: clase,
      nombre: 'El montón',
      valor: bytes(TERRENO),
      explicacion: 'Los trozos van seguidos, cada uno con su cabecera delante.',
      partes: [...trozos.filter((una) => una.padre === padre).map(({ id }) => id), resto.id],
    },
    ...trozos,
    resto,
  ];
}

const COMO_ACABA = {
  bien: '',
  'en-bucle': ', y vuelta a empezar',
  fuera: ', y después una dirección que no existe',
} as const;

function piezasDeListas(asignador: Confiado): readonly Ficha[] {
  const padre = 'nada/listas';
  const listas = Object.keys(asignador.cabezas)
    .map(Number)
    .map((mide): Ficha => {
      const { libres, acaba } = recorrerLista(asignador, mide);
      const primero = libres.find((direccion) => asignador.cortes.some((uno) => uno.direccion === direccion));
      return {
        id: `${padre}/${mide}`,
        padre,
        nombre: `Libres de ${bytes(mide)}`,
        valor:
          libres.length === 0 && acaba === 'bien'
            ? 'Ninguno'
            : `${libres.map((uno) => `Byte ${numero(uno)}`).join(', ')}${COMO_ACABA[acaba]}`.replace(
                /^, y/u,
                'Y',
              ),
        explicacion:
          acaba === 'bien'
            ? 'El último que se libera es el primero que se vuelve a entregar.'
            : 'La lista está rota: quien la recorra no llega nunca al final.',
        relaciones:
          primero === undefined
            ? []
            : [queApunta(`nada/trozo/${primero}`, 'Es el que se entregará primero.')],
      };
    });
  return [
    {
      id: padre,
      padre: 'nada',
      nombre: 'Las listas de libres',
      valor: cantidad(listas.length, 'lista', 'listas'),
      explicacion:
        'Hay una por cada tamaño. Aquí solo está el principio: el resto va dentro de los propios bloques libres.',
      partes: listas.map(({ id }) => id),
    },
    ...listas,
  ];
}

function piezasDeNada({ asignador, variables, reparto }: EstadoDeNada): readonly Ficha[] {
  return [
    ...piezasDeVariables('nada', variables, (direccion) =>
      direccion === 0
        ? NULO
        : {
            valor: `Byte ${numero(direccion)}`,
            explicacion:
              quienVive(reparto, direccion).length === 0
                ? 'Guarda la dirección de un trozo que ya está libre, y nada en ella lo dice.'
                : 'Guarda una dirección. No dice cuánto mide el bloque ni si sigue siendo el mismo.',
            relaciones: asignador.cortes.some((uno) => uno.direccion === direccion)
              ? [queApunta(`nada/trozo/${direccion}`, 'Es la dirección que guarda.')]
              : [],
          },
    ),
    ...piezasDelTerreno('nada', asignador, reparto),
    ...piezasDeListas(asignador),
  ];
}

const nombreDeTrozo = ({ lugar }: BloqueConZonas): string => `${lugar.clase}-${lugar.numero}`;

const QUE_DICE_LA_SOMBRA = (sombra: number): string => {
  if (sombra === 0) return 'Los ocho bytes se pueden tocar.';
  if (sombra === LIBERADA) return 'Los ocho son de un bloque liberado que está en cuarentena.';
  if (sombra === ZONA_ROJA) return 'Los ocho están prohibidos: no son de ningún bloque.';
  return `Solo ${sombra === 1 ? 'se puede tocar el primero' : `se pueden tocar los ${numero(sombra)} primeros`}.`;
};

/** Un trozo con sus zonas rojas, de ocho en ocho bytes, y al lado el byte de sombra de cada ocho. */
function piezasDeTrozoConZonas(estado: EstadoDeSombra, suyo: BloqueConZonas): readonly Ficha[] {
  const padre = `sombra/trozo/${nombreDeTrozo(suyo)}`;
  const zona = zonaRojaDe(suyo.bytes);
  const principio = direccionDe(suyo) - zona;
  const granulos = Array.from(
    { length: bytesDeClase(suyo.lugar.clase) / GRANULO },
    (_, lugar): readonly [Ficha, Ficha] => {
      const direccion = principio + lugar * GRANULO;
      const dentro = lugar * GRANULO - zona;
      const suyos = dentro < 0 ? [] : suyo.memoria.slice(dentro, dentro + GRANULO);
      const sombra = sombraDe(estado, direccion);
      const id = `${padre}/${lugar * GRANULO}`;
      const esZona = suyos.length === 0;
      return [
        {
          id,
          padre,
          nombre: esZona ? 'Zona roja' : `Bytes ${numero(dentro)} a ${numero(dentro + GRANULO - 1)}`,
          valor: esZona ? 'Prohibida' : `\`${enBytes(suyos)}\``,
          explicacion: esZona
            ? 'Está para que quien se salga del bloque caiga aquí.'
            : suyos.length < GRANULO
              ? `El bloque acaba aquí: los ${numero(GRANULO - suyos.length)} últimos no son suyos.`
              : 'Datos del programa. ASan llena de `be` lo que se acaba de pedir, para que se note si nadie ha escrito.',
          cifras: [
            { nombre: 'Dirección', valor: `\`${hexadecimal(direccion)}\``, categoria: 'implementacion' },
            ...cifrasDe(suyos),
          ],
        },
        {
          id: `${id}/sombra`,
          padre: 'sombra/bytes',
          nombre: 'Byte de sombra',
          valor: `\`${enHexadecimal(sombra)}\``,
          explicacion: QUE_DICE_LA_SOMBRA(sombra),
          cifras: [
            {
              nombre: 'Su dirección',
              valor: `\`${hexadecimal(direccionDeSombra(direccion))}\``,
              categoria: 'implementacion',
            },
          ],
          relaciones: [
            { tipo: 'describe', hacia: id, explicacion: 'Un byte de sombra dice cómo están ocho bytes.' },
          ],
        },
      ];
    },
  );
  const COMO_ESTA = { vivo: 'Vivo', cuarentena: 'En cuarentena', libre: 'Libre' } as const;
  return [
    {
      id: padre,
      padre: 'sombra/memoria',
      nombre: `Bloque ${suyo.bloque}`,
      valor: COMO_ESTA[suyo.situacion],
      explicacion: `Pide ${bytes(suyo.bytes)} y ocupa ${bytes(bytesDeClase(suyo.lugar.clase))}: lo demás son zonas rojas.`,
      partes: granulos.map(([granulo]) => granulo.id),
    },
    ...granulos.flat(),
  ];
}

function piezasDeSombra(estado: EstadoDeSombra): readonly Ficha[] {
  const trozos = estado.bloques.flatMap((suyo) => piezasDeTrozoConZonas(estado, suyo));
  const conPadre = (padre: string): readonly IdPieza[] =>
    trozos.filter((una) => una.padre === padre).map(({ id }) => id);
  const enEspera = estado.bloques.filter(({ situacion }) => situacion === 'cuarentena');
  return [
    ...piezasDeVariables('sombra', estado.variables, (direccion) => {
      const suyo = bloqueEn(estado, direccion);
      if (suyo === undefined) return NULO;
      return {
        valor: `\`${hexadecimal(direccion)}\``,
        explicacion: 'Es un puntero corriente, sin nada añadido. Lo que sabe ASan está en la sombra.',
        relaciones: [queApunta(`sombra/trozo/${nombreDeTrozo(suyo)}`, 'Es la dirección que guarda.')],
      };
    }),
    {
      id: 'sombra/memoria',
      padre: 'sombra',
      nombre: 'La memoria',
      valor: cantidad(estado.bloques.length, 'bloque', 'bloques'),
      explicacion: 'Cada bloque va entre dos zonas rojas.',
      partes: conPadre('sombra/memoria'),
    },
    {
      id: 'sombra/bytes',
      padre: 'sombra',
      nombre: 'La sombra',
      valor: cantidad(conPadre('sombra/bytes').length, 'byte', 'bytes'),
      explicacion: 'Está en otro sitio de la memoria, y a cada dirección le toca siempre el mismo byte.',
      partes: conPadre('sombra/bytes'),
    },
    ...trozos,
    ...(estado.cuarentena
      ? [
          {
            id: 'sombra/cuarentena',
            padre: 'sombra',
            nombre: 'La cuarentena',
            valor: enEspera.length === 0 ? 'Vacía' : enumerar(enEspera.map(({ bloque }) => bloque)),
            explicacion:
              'Los bloques liberados esperan aquí. Mientras tanto nadie los recibe, y usarlos es un error que se ve. La de verdad tiene un tope, y cuando se llena salen los más viejos.',
            relaciones: enEspera.map((uno) => ({
              tipo: 'posee' as const,
              hacia: `sombra/trozo/${nombreDeTrozo(uno)}`,
              explicacion: 'No se puede volver a entregar todavía.',
            })),
          },
        ]
      : []),
  ];
}

function piezasDeValores(estado: EstadoDeIniciada): readonly Ficha[] {
  const { reparto, variables } = estado;
  const sitios = [...new Map(reparto.map((uno) => [uno.direccion, uno])).values()];
  const lugar = (direccion: number): string => direccion.toString(16);
  const trozos = sitios.flatMap(({ direccion, bytes: mide }): readonly Ficha[] => {
    const id = `valores/trozo/${lugar(direccion)}`;
    const { memoria, vacios } = mirar(estado, direccion, mide);
    const palabras = Array.from({ length: Math.ceil(mide / GRANULO) }, (_, cual): Ficha => {
      const desde = cual * GRANULO;
      const sinValor = vacios.slice(desde, desde + GRANULO).filter(Boolean).length;
      const suyos = memoria.slice(desde, desde + GRANULO);
      return {
        id: `${id}/${desde}`,
        padre: id,
        nombre: entre(desde, suyos.length),
        valor: `\`${enBytes(suyos, vacios.slice(desde))}\``,
        explicacion:
          sinValor === 0
            ? 'El programa ha escrito en todos.'
            : `Los que están marcados con puntos no tienen valor: ${numero(sinValor)} de ${numero(suyos.length)}. En la memoria hay algo, pero nadie lo ha puesto ahí a propósito.`,
      };
    });
    return [
      {
        id,
        padre: 'valores/memoria',
        nombre: `Trozo en \`${hexadecimal(direccion)}\``,
        valor: rotuloDeDuenos(quienVive(reparto, direccion)),
        explicacion:
          'A cada byte le toca otro de sombra, en otra zona de la memoria, que dice cuáles de sus bits tienen valor.',
        partes: palabras.map((una) => una.id),
      },
      ...palabras,
    ];
  });
  return [
    ...piezasDeVariables('valores', variables, (direccion) =>
      direccion === 0
        ? NULO
        : {
            valor: `\`${hexadecimal(direccion)}\``,
            explicacion: 'Es un puntero corriente.',
            relaciones: [queApunta(`valores/trozo/${lugar(direccion)}`, 'Es la dirección que guarda.')],
          },
    ),
    {
      id: 'valores/memoria',
      padre: 'valores',
      nombre: 'La memoria',
      valor: cantidad(sitios.length, 'trozo', 'trozos'),
      explicacion: 'Sin zonas rojas ni cuarentena: un trozo liberado vuelve a salir enseguida.',
      partes: trozos.filter((una) => una.padre === 'valores/memoria').map(({ id }) => id),
    },
    ...trozos,
  ];
}

function piezasDeGeneraciones(estado: EstadoDeGeneraciones): readonly Ficha[] {
  const { huecos, memoria, variables, bits } = estado;
  const casillas = huecos.flatMap((hueco, cual): readonly Ficha[] => {
    const id = `generaciones/hueco/${cual}`;
    const palabras = Array.from({ length: CASILLA / GRANULO }, (_, lugar): Ficha => {
      const desde = cual * CASILLA + lugar * GRANULO;
      const suyos = memoria.slice(desde, desde + GRANULO);
      return {
        id: `${id}/${lugar * GRANULO}`,
        padre: id,
        nombre: entre(lugar * GRANULO, GRANULO),
        valor: `\`${enBytes(suyos)}\``,
        explicacion:
          hueco.bloque === null ? 'Lo que dejó el último que usó el hueco.' : 'Datos del programa.',
        cifras: cifrasDe(suyos),
      };
    });
    const situacion = hueco.retirado ? 'retirado' : (hueco.bloque ?? 'libre');
    return [
      {
        id,
        padre: 'generaciones/tabla',
        nombre: `Hueco ${numero(cual)}`,
        valor: `Generación ${numero(hueco.generacion)}, ${hueco.bloque === null ? situacion : `con ${situacion}`}`,
        explicacion: hueco.retirado
          ? 'Su contador ha llegado al último número. Si volviera a empezar, un handle muy viejo parecería nuevo, así que el hueco no se entrega más.'
          : 'La generación sube cada vez que se libera el hueco. Un handle vale mientras lleve la misma.',
        partes: palabras.map((una) => una.id),
      },
      ...palabras,
    ];
  });
  return [
    ...piezasDeVariables('generaciones', variables, (handle) => {
      if (handle === null) return { valor: 'Ningún handle', explicacion: 'No lleva a ningún hueco.' };
      const sigue = vale(estado, handle);
      return {
        valor: `Hueco ${numero(handle.hueco)}, generación ${numero(handle.generacion)}`,
        explicacion: sigue
          ? 'Las dos generaciones coinciden: el handle vale.'
          : 'La generación del hueco es otra: el handle está caducado y la tabla no lo acepta.',
        relaciones: [
          queApunta(
            `generaciones/hueco/${handle.hueco}`,
            sigue ? 'Es el hueco que se le entregó.' : 'Es el hueco que tuvo, y ya no es suyo.',
          ),
        ],
      };
    }),
    {
      id: 'generaciones/tabla',
      padre: 'generaciones',
      nombre: 'La tabla',
      valor: cantidad(huecos.length, 'hueco', 'huecos'),
      explicacion: `Todos miden ${bytes(CASILLA)}. El contador de cada uno tiene ${cantidad(bits, 'bit', 'bits')}: de 0 a ${numero(2 ** bits - 1)}.`,
      partes: casillas.filter((una) => una.padre === 'generaciones/tabla').map(({ id }) => id),
    },
    ...casillas,
  ];
}

function piezasDeCapacidades(estado: EstadoDeCapacidades): readonly Ficha[] {
  const { asignador, variables, guardadas, reparto, cuarentena, barrerCon } = estado;
  return [
    ...piezasDeVariables(
      'capacidades',
      variables,
      (suya) => {
        if (suya === null) return NULO;
        return {
          valor: `${entre(suya.direccion, suya.bytes)}, ${suya.valida ? 'con' : 'sin'} etiqueta`,
          explicacion: suya.valida
            ? 'El puntero lleva dentro dónde empieza su bloque y dónde acaba. El procesador no le deja salir de ahí.'
            : 'El barrido le ha quitado la etiqueta. Sigue teniendo los mismos números, pero ya no sirve para acceder a nada.',
          relaciones: [queApunta(`capacidades/trozo/${suya.direccion}`, 'Es el trozo para el que se hizo.')],
        };
      },
      barrerCon === null
        ? undefined
        : 'Liberar un bloque no cambia ninguna. El barrido sí: les quita la etiqueta a las que llevan a lo liberado.',
    ),
    ...piezasDelTerreno('capacidades', asignador, reparto, guardadas),
    ...(barrerCon === null
      ? []
      : [
          {
            id: 'capacidades/cuarentena',
            padre: 'capacidades',
            nombre: 'La cuarentena',
            valor: cuarentena.length === 0 ? 'Vacía' : enumerar(cuarentena),
            explicacion: `Cuando junta ${bytes(barrerCon)} se barre la memoria: se anulan todas las capacidades que llevan a lo liberado, y entonces se puede entregar otra vez.`,
          },
        ]),
  ];
}

function piezasDeMemoria({ memoria }: Puesto): readonly Ficha[] {
  switch (memoria.clase) {
    case 'nada':
      return piezasDeNada(memoria.estado);
    case 'sombra':
      return piezasDeSombra(memoria.estado);
    case 'valores':
      return piezasDeValores(memoria.estado);
    case 'generaciones':
      return piezasDeGeneraciones(memoria.estado);
    case 'capacidades':
      return piezasDeCapacidades(memoria.estado);
  }
}

const COMO_VA: Readonly<Record<Respuesta['final']['clase'], string>> = {
  niega: 'Se niega',
  avisa: 'Avisa y para',
  muere: 'El programa muere',
};

function piezasDePuesto(puesto: Puesto): readonly PiezaViva[] {
  const { clase } = puesto.memoria;
  const { explicacion, cita } = COMO_FUNCIONA[clase];
  const suyas = piezasDeMemoria(puesto);
  const ultima = puesto.respuestas.at(-1);
  const raiz: Ficha = {
    id: clase,
    padre: null,
    nombre: NOMBRES[clase],
    valor:
      ultima === undefined
        ? 'No ha dicho nada'
        : `${COMO_VA[ultima.final.clase]} en la línea ${numero(ultima.linea)}`,
    explicacion: ultima === undefined ? explicacion : `${explicacion} ${contarFinal(ultima.final, clase)}`,
    partes: suyas.filter(({ padre }) => padre === clase).map(({ id }) => id),
  };
  return [raiz, ...suyas].map((ficha) => ({
    partes: [],
    relaciones: [],
    ...ficha,
    categoria: 'implementacion',
    cita,
  }));
}

function piezasDelPrograma({ programa, hechas, faltas, puestos }: EstadoDeErrores): readonly PiezaViva[] {
  const comun = { categoria: 'norma', cita: CITA_VIDA, relaciones: [] } as const;
  const lineas = programa.map((linea, lugar): PiezaViva => {
    const suya = faltas.find((una) => una.linea === linea.numero)?.falta;
    const ejecutada = lugar < hechas;
    const acierto = ejecutada ? 'Está bien' : 'Todavía no se ha ejecutado';
    return {
      ...comun,
      cita: suya === undefined ? CITA_VIDA : CITA_DE[suya],
      id: idDeLinea(linea.numero),
      padre: 'programa',
      nombre: `Línea ${numero(linea.numero)}`,
      valor: `\`${escribirEnC(linea)}\``,
      explicacion:
        lugar === hechas ? 'Es la siguiente.' : ejecutada ? 'Ya se ha ejecutado.' : 'Todavía no le toca.',
      cifras: [
        {
          nombre: 'Según C',
          valor: suya === undefined ? acierto : FALTAS_EN_CORTO[suya],
          categoria: 'norma',
        },
        ...puestos.flatMap(({ memoria, respuestas }) => {
          const respuesta = respuestas.find((una) => una.linea === linea.numero);
          return respuesta === undefined
            ? []
            : [
                {
                  nombre: NOMBRES[memoria.clase],
                  valor: COMO_VA[respuesta.final.clase],
                  categoria: 'implementacion' as const,
                },
              ];
        }),
      ],
      partes: [],
    };
  });
  return [
    {
      ...comun,
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      valor: `${cantidad(hechas, 'línea ejecutada', 'líneas ejecutadas')} de ${numero(programa.length)}`,
      explicacion:
        'Todas las protecciones ejecutan las mismas líneas. Las variables son globales, así que siguen ahí cuando `main` termina. `tomar` suma uno a la cuenta que guarda el bloque en sus 4 primeros bytes; `soltar` resta uno y, si queda a cero, lo libera.',
      partes: lineas.map(({ id }) => id),
    },
    ...lineas,
  ];
}

const recuerdo = new WeakMap<EstadoDeErrores, ReadonlyMap<IdPieza, PiezaViva>>();

/** Todas las piezas de un estado. Se calculan una sola vez: el estado no cambia nunca. */
export function todasLasPiezas(estado: EstadoDeErrores): ReadonlyMap<IdPieza, PiezaViva> {
  const sabidas = recuerdo.get(estado);
  if (sabidas !== undefined) return sabidas;
  const piezas = new Map(
    [...piezasDelPrograma(estado), ...estado.puestos.flatMap(piezasDePuesto)].map((pieza) => [
      pieza.id,
      pieza,
    ]),
  );
  recuerdo.set(estado, piezas);
  return piezas;
}

export const examinarPieza = (estado: EstadoDeErrores, id: IdPieza): PiezaViva | null =>
  todasLasPiezas(estado).get(id) ?? null;

/** Las que no van dentro de ninguna otra. */
export const piezasDePrimerNivel = (estado: EstadoDeErrores): readonly IdPieza[] => [
  'programa',
  ...estado.puestos.map(({ memoria }) => memoria.clase),
];

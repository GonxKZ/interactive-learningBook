/** Lo que contesta cada cosa que se puede señalar en la mesa de las arquitecturas. */
import { REGLAS_DE_CLASE } from '../../../particulas/clases.ts';
import type { ClaseDeParticula } from '../../../particulas/clases.ts';
import { hexDeFloat } from '../../../particulas/binario32.ts';
import { ladoDeCaja } from '../../../particulas/modelo.ts';
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { cifra, contar, enumerar, hexadecimal, tamano } from '../comun/texto.ts';
import { unaVezPorObjeto } from '../comun/recordar.ts';
import { contenidoDe, lineasDe } from './contenido.ts';
import type { Campo } from './contenido.ts';
import { COSTURAS } from './costuras.ts';
import type { Bloque, Disposicion, IdPrograma } from './disposicion.ts';
import { disposicionDe } from './estado.ts';
import type { Estado, ProgramaEnMarcha } from './estado.ts';
import { enMayuscula, LENGUETA, nombreDeParticula, QUIEN } from './palabras.ts';
import { BYTES_POR_LINEA, nivelQueLaGuarda, pisada } from './pisada.ts';
import { particulaEn } from './programas.ts';
import { bytesDe, bytesTocados, bytesUsados } from './rastro.ts';

const NOMBRE: Readonly<Record<IdPrograma, string>> = {
  objetos: 'Objetos con método virtual',
  tabla: 'Tabla de funciones en C',
  variante: 'Un `std::variant` por partícula',
  campos: 'Un array por campo',
  ecs: 'Entidades, componentes y sistemas',
  mezcla: 'ECS y objetos juntos',
};

const COMO_GUARDA: Readonly<Record<IdPrograma, string>> = {
  objetos:
    'Cada partícula es un objeto pedido por separado con `new`. El programa recorre un array de punteros y llama al método virtual de cada una.',
  tabla:
    'Todas las partículas van seguidas en un array de C. Cada una lleva un número con su clase, que elige la función en una tabla.',
  variante:
    'Las partículas van seguidas en un vector. Cada elemento reserva sitio para la clase más grande y un índice que dice cuál guarda.',
  campos:
    'Cada clase tiene un array para cada campo, y hay un bucle por clase. Al bucle solo le hacen falta siete de los arrays.',
  ecs: 'Las partículas con los mismos componentes comparten tabla, y cada sistema recorre solo las columnas que necesita. El peso, el freno y el rebote de cada partícula son datos, no código.',
  mezcla:
    'Las chispas y el humo van en las tablas del ECS, y la metralla, en objetos con método virtual. Un programa puede usar las dos cosas.',
};

/** Cómo se llama cada dato dentro de una frase. */
const DATO: Readonly<Record<Campo, string>> = {
  puntero: 'el puntero',
  'puntero-a-la-tabla': 'el puntero a la tabla virtual',
  funcion: 'la dirección de su función',
  marca: 'la marca de la clase',
  id: 'el identificador',
  x: '`x`',
  y: '`y`',
  vx: '`vx`',
  vy: '`vy`',
  fx: '`fx`',
  fy: '`fy`',
  brillo: 'el brillo',
  color: 'el color',
  edad: 'la edad',
  frio: 'lo que solo lee el dibujo',
  propio: 'lo propio de su clase',
  peso: 'el peso',
  freno: 'el freno',
  ligereza: 'la ligereza',
  rebote: 'el rebote',
};

const idDeLinea = (programa: IdPrograma, linea: number): string => `${programa}/linea-${linea.toString(16)}`;

const enNumero = (nombre: string, valor: string, matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria: 'ilustracion',
  ...(matiz === undefined ? {} : { matiz }),
});

function pecera({ configuracion, fotograma, visita, mirado }: Estado): PiezaViva {
  const { cuantas } = configuracion;
  const lado = cifra(ladoDeCaja(cuantas), 2);
  return {
    id: 'pecera',
    padre: null,
    nombre: 'La pecera',
    valor: `Fotograma ${cifra(fotograma)}${visita === null ? '' : `, visita ${cifra(visita)}`}`,
    explicacion:
      `Una caja cuadrada de ${lado} de lado con ${contar(cuantas, 'partícula', 'partículas')}. ` +
      `Se dibuja con los números que hay en la memoria que recorre ${QUIEN[mirado]}.`,
    categoria: 'ilustracion',
    partes: Array.from({ length: cuantas }, (_, particula) => `particula-${particula}`),
    relaciones: [],
  };
}

/** En las tablas del ECS, el empujón que se lee después de pasar «amortiguar» no es el que llegó. */
function yaAmortiguada(
  { fotograma, visita }: Estado,
  { visitas, fichas }: Disposicion,
  cual: number,
): boolean {
  // El sistema pasa por todas, y solo cambia algo en las que tienen ligereza.
  const pasa = visitas.findIndex(({ particula: suya, sistema }) => suya === cual && sistema === 'amortiguar');
  if (pasa === -1 || (fichas[cual]?.regla?.ligereza ?? null) === null) return false;
  return visita === null ? fotograma > 0 : pasa < visita;
}

function particula(estado: Estado, cual: number): PiezaViva | null {
  const { configuracion, programas, mirado } = estado;
  const suyo = programas.find(({ programa }) => programa === mirado);
  const disposicion = disposicionDe(configuracion, mirado);
  const ficha = disposicion.fichas[cual];
  if (ficha === undefined || suyo === undefined) return null;
  const leida = particulaEn(disposicion, suyo.memoria, ficha);
  const { descripcion } = REGLAS_DE_CLASE[ficha.clase];
  const numero = (nombre: string, valor: number, matiz = 'en decimal y con sus 32 bits'): Cifra =>
    enNumero(nombre, `${cifra(valor, 4)} · 0x${hexDeFloat(valor)}`, matiz);
  // El único dato que no es igual en todos los programas: hay que decir por qué.
  const empujon = yaAmortiguada(estado, disposicion, cual)
    ? 'ya reducido: el sistema «amortiguar» lo guarda encima del que llegó'
    : undefined;
  return {
    id: `particula-${cual}`,
    padre: 'pecera',
    nombre: nombreDeParticula(ficha.clase, cual),
    valor: `x ${cifra(leida.x, 3)} · y ${cifra(leida.y, 3)}`,
    explicacion: `${descripcion}.`,
    categoria: 'ilustracion',
    cifras: [
      numero('x', leida.x),
      numero('y', leida.y),
      numero('vx', leida.vx),
      numero('vy', leida.vy),
      numero('Empujón en x', leida.fx, empujon),
      numero('Empujón en y', leida.fy, empujon),
      numero('Brillo', leida.brillo),
    ],
    partes: [],
    // Dónde están sus datos lo dice cada línea, que es quien la nombra a ella.
    relaciones: [],
  };
}

/** Punteros que se siguen y llamadas que no se saben hasta ejecutarlas, en un fotograma. */
function indirecciones({ fichas }: Disposicion): { readonly punteros: number; readonly llamadas: number } {
  return {
    punteros: fichas.filter(({ llegar }) => llegar.length === 3).length * 2,
    llamadas: fichas.filter(({ llegar }) => llegar.length > 0).length,
  };
}

function programa(estado: Estado, { programa: id, rastro }: ProgramaEnMarcha): PiezaViva {
  const { configuracion, visita, fotograma, mirado } = estado;
  const disposicion = disposicionDe(configuracion, id);
  const { base, pedida, bloques, visitas } = disposicion;
  const dinamicos = bloques.filter(({ direccion }) => direccion >= base);
  const { punteros, llamadas } = indirecciones(disposicion);
  const lineas = rastro.lineas.length;
  const media = lineas === 0 ? 0 : bytesUsados(rastro) / lineas;
  const cuando =
    visita !== null && id === mirado
      ? `Visita ${cifra(visita)} de ${cifra(visitas.length)}`
      : `Fotograma ${cifra(fotograma)}`;
  const { lineas: nuevas, sitios } = COSTURAS[id];
  return {
    id,
    padre: null,
    nombre: NOMBRE[id],
    valor: `${cuando}: ${contar(lineas, 'línea', 'líneas')}`,
    explicacion: COMO_GUARDA[id],
    categoria: 'implementacion',
    cifras: [
      enNumero('Líneas que toca', cifra(lineas)),
      enNumero('Bytes que usa de cada línea', cifra(media, 1), 'de media, de 64'),
      enNumero('Lecturas y escrituras', cifra(rastro.accesos), 'las del código fuente, sin optimizar'),
      enNumero('Fallos en L1', cifra(rastro.fallos), `con una L1 de ${tamano(configuracion.bytesDeL1)}`),
      enNumero('Peticiones de memoria', cifra(dinamicos.length), 'al crearse'),
      enNumero('Memoria pedida', tamano(pedida), 'con las cabeceras de `malloc`'),
      enNumero('Punteros que sigue', cifra(punteros), 'por fotograma'),
      enNumero('Funciones que elige al ejecutarse', cifra(llamadas), 'por fotograma'),
      ...(configuracion.clases === 4
        ? [
            enNumero(
              'Código para añadir la brasa',
              `${contar(nuevas, 'línea', 'líneas')} en ${contar(sitios, 'sitio', 'sitios')}`,
              'contadas en el programa de C++',
            ),
          ]
        : []),
    ],
    // Solo se ve por dentro la memoria del programa que se mira: de los demás asoma la lengüeta.
    partes:
      id === mirado
        ? [
            ...bloques.map((bloque) => `${id}/${bloque.id}`),
            ...lineasDe(disposicion).map((linea) => idDeLinea(id, linea)),
          ]
        : [],
    relaciones: [
      { tipo: 'controla', hacia: 'pecera', explicacion: 'Da las posiciones nuevas de todas las partículas.' },
    ],
  };
}

const COLUMNA: Readonly<Record<string, string>> = {
  id: 'los identificadores',
  entidad: 'los identificadores de entidad',
  x: 'las `x`',
  y: 'las `y`',
  vx: 'las `vx`',
  vy: 'las `vy`',
  fx: 'las `fx`',
  fy: 'las `fy`',
  empuje: 'los empujones',
  posicion: 'las posiciones',
  velocidad: 'las velocidades',
  brillo: 'el brillo',
  color: 'el color',
  edad: 'la edad',
  aspecto: 'el color, la edad y lo que solo lee el dibujo',
  frio: 'lo que solo lee el dibujo',
  propio: 'lo propio de la clase',
  peso: 'el peso',
  freno: 'el freno',
  ligereza: 'la ligereza',
  rebote: 'el rebote',
};

const DE_TODAS: Readonly<Record<ClaseDeParticula, string>> = {
  chispa: 'de las chispas',
  humo: 'del humo',
  metralla: 'de la metralla',
  brasa: 'de las brasas',
};

function comoEsElBloque(disposicion: Disposicion, bloque: Bloque): Pick<PiezaViva, 'nombre' | 'explicacion'> {
  const { id, bytes, guarda } = bloque;
  const deQuien = bloque.clase === null ? '' : ` ${DE_TODAS[bloque.clase]}`;
  switch (guarda) {
    case 'punteros':
      return {
        nombre: 'Los punteros',
        explicacion:
          'Un puntero de 8 bytes por objeto. El orden en que están es el orden en que se recorren.',
      };
    case 'objeto': {
      const numero = id.replace('objeto-', '');
      return {
        nombre: `Objeto ${numero}`,
        explicacion: `Pedido con su propio \`new\`: ${bytes} bytes, y los 8 primeros son el puntero a la tabla virtual de su clase.`,
      };
    }
    case 'elementos': {
      const cada = bytes / disposicion.fichas.length;
      return {
        nombre: 'Las partículas',
        explicacion: `Un solo array con las de todas las clases mezcladas. Cada una ocupa ${cada} bytes, tenga lo que tenga dentro.`,
      };
    }
    case 'campo': {
      const campo = COLUMNA[id.slice(id.indexOf('-') + 1)] ?? 'otros datos';
      return {
        nombre: enMayuscula(`${campo}${deQuien}`),
        explicacion: `Un array con ${campo}${deQuien}, y nada más: ${tamano(bytes)}.`,
      };
    }
    case 'tabla-virtual':
      return {
        nombre: `Tabla virtual${deQuien}`,
        explicacion:
          'La escribe el compilador, una por clase, en la parte del ejecutable que no se modifica. Dice dónde está la versión de cada método.',
      };
    case 'funciones':
      return {
        nombre: 'La tabla de funciones',
        explicacion:
          'Una dirección de función por clase. La clase de la partícula es la posición en la tabla.',
      };
  }
}

function relacionesDelBloque(disposicion: Disposicion, { id, guarda, clase }: Bloque): RelacionViva[] {
  const { programa: suyo, bloques } = disposicion;
  if (guarda === 'punteros') {
    return bloques
      .filter((otro) => otro.guarda === 'objeto')
      .map((otro) => ({
        tipo: 'apunta',
        hacia: `${suyo}/${otro.id}`,
        explicacion: 'Guarda la dirección que dio `new` al crearlo.',
      }));
  }
  if (guarda !== 'objeto') return [];
  return [
    {
      tipo: 'apunta',
      hacia: `${suyo}/tabla-virtual-${clase ?? ''}`,
      explicacion: 'Sus 8 primeros bytes son la dirección de esta tabla.',
    },
    {
      tipo: 'describe',
      hacia: id.replace('objeto', 'particula'),
      explicacion: 'Dentro están todos sus datos.',
    },
  ];
}

function bloque(estado: Estado, suyo: IdPrograma, cual: string): PiezaViva | null {
  const disposicion = disposicionDe(estado.configuracion, suyo);
  const encontrado = disposicion.bloques.find(({ id }) => id === cual);
  if (encontrado === undefined) return null;
  const { direccion, bytes } = encontrado;
  const { nombre, explicacion } = comoEsElBloque(disposicion, encontrado);
  return {
    id: `${suyo}/${cual}`,
    padre: suyo,
    nombre: `${nombre} (${LENGUETA[suyo]})`,
    explicacion,
    valor: `${hexadecimal(direccion)} · ${tamano(bytes)}`,
    categoria: 'implementacion',
    partes: [],
    relaciones: relacionesDelBloque(disposicion, encontrado),
  };
}

const VIENE: Readonly<Record<'L1' | 'L2' | 'memoria', string>> = {
  L1: 'ya estaba en L1',
  L2: 'ha venido de L2',
  memoria: 'ha venido de la memoria',
};

type LoQueGuarda = Pick<PiezaViva, 'explicacion' | 'relaciones'>;

/** De quién es lo que hay en una línea. No cambia mientras el programa corre. */
function loQueGuarda(disposicion: Disposicion, numero: number): LoQueGuarda {
  const datos = contenidoDe(disposicion, numero);
  const porParticula = new Map<number, Campo[]>();
  for (const { particula: cual, campo } of datos) {
    if (cual !== null) porParticula.set(cual, [...(porParticula.get(cual) ?? []), campo]);
  }
  const quienes = [...porParticula].flatMap(([cual, campos]) => {
    const ficha = disposicion.fichas[cual];
    return ficha === undefined ? [] : [{ cual, clase: ficha.clase, campos }];
  });
  const campos = new Set(datos.map(({ campo }) => DATO[campo]));
  const quien = quienes.length === 1 ? 'una partícula' : `${cifra(quienes.length)} partículas`;
  return {
    explicacion:
      quienes.length === 0
        ? 'Es del ejecutable: guarda direcciones de funciones, que comparten todas las partículas de una clase.'
        : `Guarda datos de ${quien}: ${enumerar([...campos])}.`,
    relaciones: quienes.map(({ cual, campos: suyos }) => ({
      tipo: 'describe',
      hacia: `particula-${cual}`,
      explicacion: `Aquí está ${enumerar([...new Set(suyos)].map((campo) => DATO[campo]))} de esta partícula.`,
    })),
  };
}

const loQueGuardaCadaLinea = unaVezPorObjeto(
  (disposicion: Disposicion) =>
    new Map(lineasDe(disposicion).map((numero) => [numero, loQueGuarda(disposicion, numero)])),
);

function linea(estado: Estado, enMarcha: ProgramaEnMarcha, numero: number): PiezaViva | null {
  const { programa: suyo, rastro } = enMarcha;
  const guarda = loQueGuardaCadaLinea(disposicionDe(estado.configuracion, suyo)).get(numero);
  if (guarda === undefined) return null;
  const tocada = rastro.lineas.find((una) => una.linea === numero);
  return {
    ...guarda,
    id: idDeLinea(suyo, numero),
    padre: suyo,
    nombre: `Línea ${hexadecimal(numero * BYTES_POR_LINEA)} (${LENGUETA[suyo]})`,
    valor:
      tocada === undefined
        ? 'Sin tocar'
        : `${cifra(bytesTocados(tocada))} de 64 bytes usados, ${VIENE[tocada.desde]}`,
    categoria: 'implementacion',
    cifras:
      tocada === undefined
        ? []
        : [
            enNumero('Bytes leídos', cifra(bytesDe(tocada.leidos))),
            enNumero('Bytes escritos', cifra(bytesDe(tocada.escritos))),
            enNumero('Veces que ha faltado en L1', cifra(tocada.fallos)),
          ],
    partes: [],
  };
}

const CABE = {
  L1d: 'cabe en L1',
  L2: 'cabe en L2',
  L3: 'cabe en L3',
  memoria: 'no cabe en ninguna caché',
} as const;

function escala({ poblacion, programas }: Estado): PiezaViva {
  return {
    id: 'escala',
    padre: null,
    nombre: 'La escala de la caché',
    valor: `${cifra(poblacion)} partículas`,
    explicacion:
      'Lo que recorre cada programa en un fotograma con todas esas partículas, frente a los 32 KiB de L1, 1 MiB de L2 y 16 MiB de L3 de un Zen 4.',
    categoria: 'ilustracion',
    partes: programas.map(({ programa: id }) => `escala/${id}`),
    relaciones: [],
  };
}

function peldano({ poblacion, configuracion, programas }: Estado, id: string): PiezaViva | null {
  const suyo = programas.find(({ programa: uno }) => uno === id)?.programa;
  if (suyo === undefined) return null;
  const { lineas, bytes, pedidas } = pisada(suyo, { ...configuracion, cuantas: poblacion });
  const pasadas =
    pedidas > lineas
      ? `Pasa más de una vez por algunas: contando cada pasada, pide ${cifra(pedidas)}.`
      : 'Pasa una sola vez por cada una.';
  return {
    id: `escala/${suyo}`,
    padre: 'escala',
    nombre: `${NOMBRE[suyo]}, con todas`,
    valor: `${tamano(lineas * BYTES_POR_LINEA)}: ${CABE[nivelQueLaGuarda(lineas)]}`,
    explicacion: `En un fotograma toca ${contar(lineas, 'línea', 'líneas')} y usa ${tamano(bytes)} de lo que hay en ellas. ${pasadas}`,
    categoria: 'ilustracion',
    cifras: [
      enNumero('Líneas', cifra(lineas)),
      enNumero('Líneas contando cada pasada', cifra(pedidas)),
      enNumero('Bytes usados de cada línea', cifra(bytes / lineas, 1), 'de media, de 64'),
    ],
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: suyo, explicacion: 'Es el mismo programa con muchas más partículas.' },
    ],
  };
}

export const piezas = ({ programas }: Estado): readonly string[] => [
  'pecera',
  ...programas.map(({ programa: id }) => id),
  'escala',
];

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'pecera') return pecera(estado);
  if (id === 'escala') return escala(estado);
  const suelta = /^particula-(0|[1-9]\d*)$/u.exec(id);
  if (suelta !== null) return particula(estado, Number(suelta[1]));
  const [primero = '', resto] = id.split('/');
  if (primero === 'escala') return peldano(estado, resto ?? '');
  const suyo = estado.programas.find(({ programa: uno }) => uno === primero);
  if (suyo === undefined) return null;
  if (resto === undefined) return programa(estado, suyo);
  if (suyo.programa !== estado.mirado) return null;
  const numero = /^linea-([1-9a-f][0-9a-f]*)$/u.exec(resto)?.[1];
  return numero === undefined
    ? bloque(estado, suyo.programa, resto)
    : linea(estado, suyo, Number.parseInt(numero, 16));
}

/** Las piezas de la mesa `mapa`: el código, el ejecutable con sus secciones y el proceso con sus zonas. */
import type { Cita, IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cantidad, enumerar, numero } from '../comun/textos.ts';
import { FUERA, LITERAL, bytesDe, cabeceraDe, esAutomatico, escribirObjeto } from './codigo.ts';
import type { Objeto } from './codigo.ts';
import { SECCIONES, SEGMENTOS, SIN_BYTES, bytesDeSeccion, literalDe, seccionDe } from './colocar.ts';
import type { IdDeSegmento, Seccion } from './colocar.ts';
import type { EstadoDeMapa, MarcoVivo } from './motor.ts';
import { NOMBRE_DE_SECCION, alturaDe, enBytes, enElMarco, porQueAhi, sitioDe } from './narrar.ts';

export const CITA_SECCIONES: Cita = {
  recurso: '03-especificacion-1995-tis-elf-1.2',
  lugar: 'figuras 1-1 y 1-13, p. 1-1 y 1-11 a 1-16',
};
export const CITA_SEGMENTOS: Cita = {
  recurso: '03-especificacion-2025-man-man5_elf',
  lugar: 'Program header (Phdr), PT_LOAD',
};
export const CITA_EXEC: Cita = { recurso: '03-especificacion-2025-man-man2_execve', lugar: 'DESCRIPTION' };
export const CITA_MARCO: Cita = { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.2, figura 3.3' };
export const CITA_TLS: Cita = { recurso: '03-especificacion-2013-drepper-tls', lugar: 'p. 3-6' };
export const CITA_RELRO: Cita = {
  recurso: '03-especificacion-2011-drepper-dsohowto',
  lugar: 'p. 32-33',
};
export const CITA_MAPAS: Cita = {
  recurso: '03-especificacion-2025-man-man5_proc_pid_maps',
  lugar: 'DESCRIPTION',
};

type Ficha = Omit<PiezaViva, 'partes' | 'relaciones'> & Partial<Pick<PiezaViva, 'partes' | 'relaciones'>>;

/** Los nombres de C pueden llevar guiones bajos; los de las piezas, no. */
const slug = (nombre: string): string => nombre.replaceAll('_', '-').toLowerCase();

export const idDeCodigo = (nombre: string): IdPieza => `codigo/${slug(nombre)}`;
export const idDeObjeto = (nombre: string): IdPieza => `objeto/${slug(nombre)}`;
export const idDeSeccion = (seccion: Seccion): IdPieza => `seccion/${seccion}`;
export const idDeSegmento = (segmento: IdDeSegmento): IdPieza => `segmento/${segmento}`;
export const idDeMarco = (numero_: number): IdPieza => `marco/${numero_}`;
const LITERALES: IdPieza = 'literal/hola';

const relacion = (tipo: RelacionViva['tipo'], hacia: IdPieza, explicacion: string): RelacionViva => ({
  tipo,
  hacia,
  explicacion,
});

const estaColocado = ({ colocados }: EstadoDeMapa, nombre: string): boolean => colocados.includes(nombre);

/** Los objetos colocados en una sección, en el orden en que se declaran. */
const colocadosEn = (estado: EstadoDeMapa, seccion: Seccion): readonly Objeto[] =>
  estado.archivo.objetos.filter(
    (uno) => estaColocado(estado, uno.nombre) && seccionDe(uno, estado.compilador) === seccion,
  );

const conLiterales = (estado: EstadoDeMapa): readonly Objeto[] =>
  estado.archivo.objetos.filter(
    (uno) => !esAutomatico(uno) && estaColocado(estado, uno.nombre) && literalDe(uno) !== null,
  );

/** Quién cuenta cómo es el sitio al que va algo. `null` es la pila. */
function citaDe(seccion: Seccion | null): Cita {
  if (seccion === null) return CITA_MARCO;
  if (seccion === 'data-rel-ro') return CITA_RELRO;
  return seccion === 'tdata' || seccion === 'tbss' ? CITA_TLS : CITA_SECCIONES;
}

function piezasDelCodigo(estado: EstadoDeMapa): readonly Ficha[] {
  const { archivo, compilador, marcos } = estado;
  const comun = { categoria: 'implementacion', cita: CITA_SECCIONES } as const;
  const funciones = archivo.funciones.map(({ nombre: funcion }): Ficha => {
    const suyos = archivo.objetos.filter(({ donde }) => donde === funcion);
    return {
      ...comun,
      id: idDeCodigo(funcion),
      padre: 'codigo',
      nombre: `La función \`${funcion}\``,
      valor: `\`${cabeceraDe(archivo, funcion)}\``,
      explicacion:
        'Sus instrucciones están una sola vez en el ejecutable. Su marco, una vez por cada llamada.',
      partes: suyos.map(({ nombre }) => idDeCodigo(nombre)),
      relaciones: estaColocado(estado, funcion)
        ? [relacion('transforma', idDeObjeto(funcion), 'El compilador la convierte en instrucciones.')]
        : [],
    };
  });
  const lineas = archivo.objetos.map((objeto): Ficha => {
    const { nombre, donde } = objeto;
    const marco = marcos.findLast((uno) => uno.funcion === donde);
    const colocado = !esAutomatico(objeto) && estaColocado(estado, nombre);
    const relaciones = colocado
      ? [relacion('transforma', idDeObjeto(nombre), 'Es el sitio que le toca.')]
      : esAutomatico(objeto) && marco !== undefined
        ? [
            relacion(
              'transforma',
              `${idDeMarco(marco.numero)}/${slug(nombre)}`,
              'Es el sitio que tiene en esta llamada.',
            ),
          ]
        : [];
    return {
      ...comun,
      cita: citaDe(seccionDe(objeto, compilador)),
      id: idDeCodigo(nombre),
      padre: donde === FUERA ? 'codigo' : idDeCodigo(donde),
      nombre: `\`${nombre}\``,
      valor: `\`${escribirObjeto(objeto)}\``,
      explicacion: porQueAhi(objeto, compilador),
      cifras: [
        { nombre: 'Mide', valor: enBytes(bytesDe(objeto)), categoria: 'abi' },
        { nombre: 'Va a', valor: sitioDe(objeto, compilador), categoria: 'implementacion' },
      ],
      relaciones,
    };
  });
  return [
    {
      ...comun,
      id: 'codigo',
      padre: null,
      nombre: 'El archivo de C',
      valor: `${cantidad(archivo.objetos.length, 'declaración', 'declaraciones')} y ${cantidad(archivo.funciones.length, 'función', 'funciones')}`,
      explicacion:
        'Cada declaración dice, sin nombrarlo, en qué sitio de la memoria va a vivir lo que declara.',
      partes: [
        ...archivo.objetos.filter(({ donde }) => donde === FUERA).map(({ nombre }) => idDeCodigo(nombre)),
        ...archivo.funciones.map(({ nombre }) => idDeCodigo(nombre)),
      ],
    },
    ...funciones,
    ...lineas,
  ];
}

const QUE_GUARDA: Readonly<Record<Seccion, string>> = {
  text: 'Las instrucciones. Se pueden leer y ejecutar, y nadie las escribe.',
  rodata: 'Lo que no cambia: las constantes y los textos literales.',
  tdata: 'El molde de las variables de hilo que empiezan con un valor. Cada hilo recibe una copia.',
  tbss: 'Las variables de hilo que empiezan a cero. En el archivo solo está lo que miden.',
  'data-rel-ro':
    'Constantes que valen una dirección. Se escriben una vez, al cargar el programa, y después quedan de solo lectura.',
  data: 'Lo que empieza con un valor y puede cambiar.',
  bss: 'Lo que empieza a cero y puede cambiar. En el archivo solo está lo que mide.',
};

function piezasDelEjecutable(estado: EstadoDeMapa): readonly Ficha[] {
  const { archivo, compilador } = estado;
  const funciones = archivo.funciones
    .map(({ nombre }) => nombre)
    .filter((nombre) => estaColocado(estado, nombre));
  const literales = conLiterales(estado);
  const secciones = SECCIONES.flatMap((seccion): readonly Ficha[] => {
    const objetos = colocadosEn(estado, seccion);
    const partes = [
      ...(seccion === 'text' ? funciones : objetos.map(({ nombre }) => nombre)).map(idDeObjeto),
      ...(seccion === 'rodata' && literales.length > 0 ? [LITERALES] : []),
    ];
    const sinBytes = SIN_BYTES.has(seccion);
    const mide = bytesDeSeccion(
      archivo.objetos.filter(({ nombre }) => estaColocado(estado, nombre)),
      seccion,
      compilador,
    );
    const ficha: Ficha = {
      id: idDeSeccion(seccion),
      padre: 'ejecutable',
      nombre: `\`${NOMBRE_DE_SECCION[seccion]}\``,
      valor: partes.length === 0 ? 'Vacía' : cantidad(partes.length, 'cosa', 'cosas'),
      explicacion: QUE_GUARDA[seccion],
      categoria: 'implementacion',
      cita: citaDe(seccion),
      cifras:
        seccion === 'text'
          ? []
          : [
              { nombre: 'En el archivo', valor: enBytes(sinBytes ? 0 : mide), categoria: 'implementacion' },
              {
                nombre: seccion === 'tbss' ? 'En la memoria de cada hilo' : 'En la memoria',
                valor: enBytes(mide),
                categoria: 'implementacion',
              },
            ],
      partes,
    };
    const suyos = objetos.map((objeto): Ficha => ({
      id: idDeObjeto(objeto.nombre),
      padre: idDeSeccion(seccion),
      nombre: `\`${objeto.nombre}\``,
      valor: enBytes(bytesDe(objeto)),
      explicacion: porQueAhi(objeto, compilador),
      categoria: 'implementacion',
      cita: CITA_SECCIONES,
      relaciones:
        literalDe(objeto) === null
          ? []
          : [relacion('apunta', LITERALES, 'Guarda la dirección del texto, y no el texto.')],
    }));
    return [ficha, ...suyos];
  });
  return [
    {
      id: 'ejecutable',
      padre: null,
      nombre: 'El ejecutable',
      valor: cantidad(
        secciones.filter(({ id, partes = [] }) => id.startsWith('seccion/') && partes.length > 0).length,
        'sección con algo de este programa',
        'secciones con algo de este programa',
      ),
      explicacion:
        'Está en el disco. Lo parten en secciones el compilador y el enlazador, y cada una junta lo que se va a tratar igual.',
      categoria: 'implementacion',
      cita: CITA_SECCIONES,
      cifras: [
        {
          nombre: 'Lo que ocupan los datos en el archivo',
          valor: enBytes(bytesEnElArchivo(estado)),
          categoria: 'implementacion',
        },
      ],
      partes: SECCIONES.map(idDeSeccion),
    },
    ...secciones,
    ...funciones.map((funcion): Ficha => ({
      id: idDeObjeto(funcion),
      padre: idDeSeccion('text'),
      nombre: `\`${funcion}\``,
      valor: 'Instrucciones',
      explicacion: 'Hay una sola copia, la llamen las veces que la llamen y desde el hilo que sea.',
      categoria: 'implementacion',
      cita: CITA_SECCIONES,
    })),
    ...(literales.length === 0
      ? []
      : [
          {
            id: LITERALES,
            padre: idDeSeccion('rodata'),
            nombre: 'Texto literal',
            valor: `\`"${LITERAL}"\``,
            explicacion: `Son ${cantidad(LITERAL.length + 1, 'byte', 'bytes')}, con el cero del final. Aunque lo usen varias declaraciones, aquí está una sola vez.`,
            categoria: 'implementacion' as const,
            cita: CITA_SECCIONES,
          },
        ]),
  ];
}

/** Lo que los datos de este programa ocupan en el disco: todo menos lo que empieza a cero. */
export const bytesEnElArchivo = ({ archivo, compilador, colocados }: EstadoDeMapa): number =>
  SECCIONES.filter((seccion) => !SIN_BYTES.has(seccion)).reduce(
    (suma, seccion) =>
      suma +
      bytesDeSeccion(
        archivo.objetos.filter(({ nombre }) => colocados.includes(nombre)),
        seccion,
        compilador,
      ),
    0,
  );

const QUE_ES_EL_SEGMENTO: Readonly<
  Record<IdDeSegmento, { readonly nombre: string; readonly explicacion: string }>
> = {
  cabeceras: {
    nombre: 'Cabeceras',
    explicacion:
      'Con ellas empieza el archivo. Van también los nombres que el enlazador dinámico tiene que buscar en las bibliotecas.',
  },
  codigo: { nombre: 'Código', explicacion: 'Se ejecuta y no se escribe.' },
  constantes: { nombre: 'Constantes', explicacion: 'Se lee. Escribir aquí mata el programa.' },
  datos: {
    nombre: 'Datos',
    explicacion:
      'Aquí van juntas todas las secciones que se escriben alguna vez. Las que solo se escriben al cargar quedan después de solo lectura.',
  },
};

function piezasDeUnMarco(estado: EstadoDeMapa, marco: MarcoVivo): readonly Ficha[] {
  const { numero: cual, funcion, objetos, reserva } = marco;
  const id = idDeMarco(cual);
  const lugar = estado.marcos.indexOf(marco);
  const quienLlama = estado.marcos[lugar - 1];
  const comun = { padre: id, categoria: 'abi', cita: CITA_MARCO } as const;
  const usados = objetos.reduce((suma, { bytes }) => suma + bytes, 0);
  const suyos = objetos.map(({ nombre, desde, bytes }): Ficha => {
    const objeto = estado.archivo.objetos.find((uno) => uno.nombre === nombre);
    const bloque = estado.bloques.find((uno) => uno.marco === cual && uno.puntero === nombre);
    return {
      ...comun,
      id: `${id}/${slug(nombre)}`,
      nombre: `\`${nombre}\``,
      valor: `\`${enElMarco(desde)}\``,
      explicacion: `${objeto?.parametro === true ? 'Llegó en un registro y, sin optimizar, la función lo guarda aquí' : 'Tiene sitio mientras dure la llamada'}. Ocupa ${cantidad(bytes, 'byte', 'bytes')}.`,
      categoria: 'implementacion',
      relaciones:
        bloque === undefined
          ? []
          : [relacion('apunta', `bloque/${bloque.numero}`, 'Es la dirección que devolvió `malloc`.')],
    };
  });
  const deVuelta: readonly Ficha[] = [
    {
      ...comun,
      id: `${id}/retorno`,
      nombre: 'Dirección de retorno',
      valor: quienLlama === undefined ? 'En la biblioteca de C' : `Dentro de \`${quienLlama.funcion}\``,
      explicacion: 'La deja la instrucción `call`. `ret` la recoge para saber por dónde seguir.',
    },
    {
      ...comun,
      id: `${id}/rbp`,
      nombre: '`%rbp` de quien llama',
      valor: quienLlama === undefined ? 'El que hubiera' : `El de \`${quienLlama.funcion}\``,
      explicacion:
        'Se guarda al entrar y se recupera al salir. Desde aquí se cuentan los sitios de este marco.',
      relaciones:
        quienLlama === undefined
          ? []
          : [relacion('apunta', idDeMarco(quienLlama.numero), 'Es el marco de quien llamó.')],
    },
  ];
  return [
    {
      id,
      padre: 'pila',
      nombre: `Marco de \`${funcion}\``,
      valor: alturaDe(marco),
      explicacion: `Llamada número ${numero(cual)}. Ocupa ${cantidad(reserva, 'byte', 'bytes')} por debajo de \`%rbp\`, con ${cantidad(usados, 'byte de datos', 'bytes de datos')} y lo que hace falta para alinear.`,
      categoria: 'implementacion',
      cita: CITA_MARCO,
      partes: [...deVuelta, ...suyos].map((una) => una.id),
    },
    ...deVuelta,
    ...suyos,
  ];
}

/** Las copias que tiene un hilo de las variables que son de cada uno. */
function piezasDeUnHilo(estado: EstadoDeMapa, nombre: string, esPrincipal: boolean): readonly Ficha[] {
  const id = `hilo/${slug(nombre)}`;
  const deHilo = [...colocadosEn(estado, 'tdata'), ...colocadosEn(estado, 'tbss')];
  const copias = deHilo.map((objeto): Ficha => {
    const conMolde = seccionDe(objeto, estado.compilador) === 'tdata';
    return {
      id: `${id}/${slug(objeto.nombre)}`,
      padre: id,
      nombre: `\`${objeto.nombre}\` del hilo ${nombre}`,
      valor: objeto.valor === 'otro' ? 'Con el valor del molde' : 'A cero',
      explicacion:
        'Los demás hilos no la ven al usar ese nombre: cada uno llega a la suya contando desde `%fs`.',
      categoria: 'abi',
      cita: CITA_TLS,
      relaciones: conMolde
        ? [
            relacion(
              'copia',
              idDeObjeto(objeto.nombre),
              `Se copió al ${esPrincipal ? 'empezar el programa' : 'crear el hilo'}.`,
            ),
          ]
        : [relacion('necesita', idDeObjeto(objeto.nombre), 'De ahí sale cuánto mide.')],
    };
  });
  const pila: readonly Ficha[] = esPrincipal
    ? []
    : [
        {
          id: `${id}/pila`,
          padre: id,
          nombre: `Pila del hilo ${nombre}`,
          valor: 'Propia',
          explicacion:
            'La pide `pthread_create` al sistema con `mmap`, y por eso está entre las proyecciones y no donde la pila principal.',
          categoria: 'implementacion',
          cita: CITA_MAPAS,
        },
      ];
  return [
    {
      id,
      padre: 'proceso',
      nombre: `Hilo ${nombre}`,
      valor: cantidad(copias.length, 'variable propia', 'variables propias'),
      explicacion: 'Comparte con los demás el código, los datos y el montón. Lo suyo es la pila y esto.',
      categoria: 'abi',
      cita: CITA_TLS,
      partes: [...pila, ...copias].map((una) => una.id),
    },
    ...pila,
    ...copias,
  ];
}

function piezasDelProceso(estado: EstadoDeMapa): readonly Ficha[] {
  const { proyectados, marcos, bloques, hilos } = estado;
  const segmentos = SEGMENTOS.filter(({ id }) => proyectados.includes(id)).map(
    ({ id, permisos, secciones }): Ficha => ({
      id: idDeSegmento(id),
      padre: 'proceso',
      nombre: QUE_ES_EL_SEGMENTO[id].nombre,
      valor: `\`${permisos}\``,
      explicacion: QUE_ES_EL_SEGMENTO[id].explicacion,
      categoria: 'implementacion',
      cita: CITA_SEGMENTOS,
      relaciones: secciones.map((seccion) =>
        relacion(
          SIN_BYTES.has(seccion) ? 'necesita' : 'copia',
          idDeSeccion(seccion),
          SIN_BYTES.has(seccion)
            ? 'De ahí sale cuántos ceros hacen falta.'
            : 'Sus bytes salen de esa sección.',
        ),
      ),
    }),
  );
  const enElMonton = bloques.map(({ numero: cual, puntero, marco, bytes }): Ficha => {
    const sigue = marcos.some((uno) => uno.numero === marco);
    return {
      id: `bloque/${cual}`,
      padre: 'monton',
      nombre: `Bloque de \`${puntero}\``,
      valor: cantidad(bytes, 'byte', 'bytes'),
      explicacion: sigue
        ? 'Sigue aquí hasta que alguien lo libere, aunque vuelva la función que lo pidió.'
        : 'La función que lo pidió ya ha vuelto, y su puntero ha desaparecido con ella. Es una fuga.',
      categoria: 'implementacion',
      cita: CITA_MAPAS,
    };
  });
  const deMarcos = marcos.flatMap((marco) => piezasDeUnMarco(estado, marco));
  const conHilos =
    hilos.length > 0 || colocadosEn(estado, 'tdata').length + colocadosEn(estado, 'tbss').length > 0;
  const deHilos =
    conHilos && marcos.length > 0
      ? [
          ...hilos.toReversed().flatMap((nombre) => piezasDeUnHilo(estado, nombre, false)),
          ...piezasDeUnHilo(estado, 'principal', true),
        ]
      : [];
  const monton: Ficha = {
    id: 'monton',
    padre: 'proceso',
    nombre: 'El montón',
    valor: bloques.length === 0 ? 'Vacío' : cantidad(bloques.length, 'bloque', 'bloques'),
    explicacion: 'De aquí salen los bloques de `malloc`. Crece hacia direcciones más altas.',
    categoria: 'implementacion',
    cita: CITA_MAPAS,
    partes: enElMonton.map(({ id }) => id),
  };
  const pila: Ficha = {
    id: 'pila',
    padre: 'proceso',
    nombre: 'La pila',
    valor: marcos.length === 0 ? 'Sin marcos' : cantidad(marcos.length, 'marco', 'marcos'),
    explicacion:
      'Está arriba del todo y crece hacia direcciones más bajas: cada llamada va debajo de la anterior.',
    categoria: 'abi',
    cita: CITA_MARCO,
    partes: deMarcos.filter(({ padre }) => padre === 'pila').map(({ id }) => id),
  };
  const zonas = [...segmentos, monton, ...deHilos.filter(({ padre }) => padre === 'proceso'), pila];
  return [
    {
      id: 'proceso',
      padre: null,
      nombre: 'El proceso',
      valor:
        proyectados.length === 0 && marcos.length === 0
          ? 'Todavía sin empezar'
          : `De abajo arriba: ${enumerar(zonas.map(({ nombre }) => nombre.replace(/^(El|La) /u, (articulo) => articulo.toLowerCase())))}`,
      explicacion:
        'Está en la memoria. Cada zona tiene sus permisos, y entre unas y otras hay direcciones que no llevan a nada.',
      categoria: 'implementacion',
      cita: CITA_MAPAS,
      partes: zonas.map(({ id }) => id),
    },
    ...segmentos,
    monton,
    ...enElMonton,
    ...deHilos,
    pila,
    ...deMarcos,
  ];
}

const recuerdo = new WeakMap<EstadoDeMapa, ReadonlyMap<IdPieza, PiezaViva>>();

/** Todas las piezas de un estado. Se calculan una sola vez: el estado no cambia nunca. */
export function todasLasPiezas(estado: EstadoDeMapa): ReadonlyMap<IdPieza, PiezaViva> {
  const sabidas = recuerdo.get(estado);
  if (sabidas !== undefined) return sabidas;
  const fichas = [...piezasDelCodigo(estado), ...piezasDelEjecutable(estado), ...piezasDelProceso(estado)];
  const piezas = new Map(
    fichas.map((ficha): [IdPieza, PiezaViva] => [ficha.id, { partes: [], relaciones: [], ...ficha }]),
  );
  recuerdo.set(estado, piezas);
  return piezas;
}

export const examinarPieza = (estado: EstadoDeMapa, id: IdPieza): PiezaViva | null =>
  todasLasPiezas(estado).get(id) ?? null;

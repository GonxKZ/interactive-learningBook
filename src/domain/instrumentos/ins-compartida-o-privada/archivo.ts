/**
 * Un archivo de cuatro páginas, la caché donde el sistema guarda las que se han leído y dos procesos que
 * llegan a él. De cada página se sigue una sola letra, que hace de todo su contenido.
 *
 * Una operación se da a trozos, uno por cada cosa que hay que contar: el fallo, el viaje al disco, el
 * cambio en la tabla y, por fin, la lectura o la escritura. `siguienteMovimiento` dice cuál toca, y se
 * deduce del estado, así que quien mira la mesa a mitad de una operación ve lo mismo que el motor.
 */

export const PAGINAS = 4;
const EN_EL_DISCO: readonly string[] = ['a', 'b', 'c', 'd'];

export type Quien = 'a' | 'b';
export const QUIENES: readonly Quien[] = ['a', 'b'];

/** Cómo llega un proceso al archivo: con `read` y `write`, o con una proyección. */
export type Acceso = 'read' | 'compartida' | 'privada';

export interface PaginaEnCache {
  readonly valor: string;
  /** Tiene algo que el disco todavía no sabe. */
  readonly sucia: boolean;
}

/** Una entrada de la tabla de páginas: lleva a la caché, con permiso de escritura o sin él, o a una copia. */
export type Entrada =
  | { readonly lleva: 'cache'; readonly escribe: boolean }
  | { readonly lleva: 'copia'; readonly valor: string };

export interface Proceso {
  readonly acceso: Acceso;
  readonly vivo: boolean;
  /** Solo la usan las proyecciones. */
  readonly tabla: readonly (Entrada | null)[];
  /** Lo que `read` ha ido copiando en el programa. */
  readonly bufer: readonly (string | null)[];
}

interface Lectura {
  readonly tipo: 'leer';
  readonly quien: Quien;
  readonly pagina: number;
}
interface Escritura {
  readonly tipo: 'escribir';
  readonly quien: Quien;
  readonly pagina: number;
  readonly valor: string;
}
interface Guardado {
  readonly tipo: 'guardar';
  readonly quien: Quien;
}

export type Paso =
  | Lectura
  | Escritura
  | Guardado
  | { readonly tipo: 'terminar'; readonly quien: Quien }
  | { readonly tipo: 'apagon' };

/** Lo que está a medias, y si el fallo de página ya ha ocurrido. */
export interface EnCurso {
  readonly paso: Lectura | Escritura | Guardado;
  readonly fallado: boolean;
}

export interface Configuracion {
  readonly a: Acceso;
  readonly b: Acceso;
  /** Lo que ocurre si nadie interviene, en orden. */
  readonly guion: readonly Paso[];
  /** Lo que se ofrece al lector en cada momento cuando no hay guion. */
  readonly opciones: readonly Paso[];
}

export interface Estado {
  readonly disco: readonly string[];
  readonly cache: readonly (PaginaEnCache | null)[];
  readonly procesos: Readonly<Record<Quien, Proceso>>;
  readonly enCurso: EnCurso | null;
  readonly guion: readonly Paso[];
  readonly hechos: number;
  readonly opciones: readonly Paso[];
  readonly luz: boolean;
  readonly cuentas: { readonly lecturas: number; readonly escrituras: number; readonly fallos: number };
}

/** Los trozos en que se da una lectura o una escritura. */
export type Movimiento =
  | 'falla'
  | 'trae'
  | 'proyecta'
  | 'da-permiso'
  | 'copia-la-pagina'
  | 'copia-al-programa'
  | 'write'
  | 'lee'
  | 'escribe';

type AccesoEnCurso = EnCurso & { readonly paso: Lectura | Escritura };

/** Lo que ha pasado en un paso, con lo que hace falta para contarlo sin mirar el estado. */
export type Hecho =
  | {
      readonly tipo: 'falla';
      readonly quien: Quien;
      readonly pagina: number;
      readonly alEscribir: boolean;
      /** La entrada llevaba ya a la página y lo que faltaba era el permiso. */
      readonly sinPermiso: boolean;
    }
  | { readonly tipo: 'trae'; readonly pagina: number }
  | {
      readonly tipo: 'proyecta' | 'da-permiso' | 'copia-la-pagina';
      readonly quien: Quien;
      readonly pagina: number;
    }
  | {
      readonly tipo: 'copia-al-programa' | 'write' | 'lee';
      readonly quien: Quien;
      readonly pagina: number;
      readonly valor: string;
    }
  | {
      readonly tipo: 'escribe';
      readonly quien: Quien;
      readonly pagina: number;
      readonly valor: string;
      readonly enSuCopia: boolean;
    }
  | {
      readonly tipo: 'guarda';
      readonly quien: Quien;
      readonly pagina: number;
      readonly acceso: Acceso;
      readonly quedan: number;
    }
  | { readonly tipo: 'termina'; readonly quien: Quien; readonly acceso: Acceso }
  | { readonly tipo: 'apagon'; readonly perdidas: readonly number[] }
  | { readonly tipo: 'privada-no-guarda' | 'ya-terminado'; readonly quien: Quien }
  | {
      readonly tipo:
        'nada-que-guardar' | 'fuera-del-archivo' | 'valor-raro' | 'sin-luz' | 'ocupado' | 'nada-por-hacer';
    };

export interface Resultado {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

const vacias = (): readonly null[] => Array.from({ length: PAGINAS }, () => null);

const nuevoProceso = (acceso: Acceso): Proceso => ({
  acceso,
  vivo: true,
  tabla: vacias(),
  bufer: vacias(),
});

export const iniciar = ({ a, b, guion, opciones }: Configuracion): Estado => ({
  disco: EN_EL_DISCO,
  cache: vacias(),
  procesos: { a: nuevoProceso(a), b: nuevoProceso(b) },
  enCurso: null,
  guion,
  hechos: 0,
  opciones,
  luz: true,
  cuentas: { lecturas: 0, escrituras: 0, fallos: 0 },
});

export const apagada = ({ luz }: Estado): boolean => !luz;

/** Lo que un proceso tiene delante en una página, o `null` si aún no ha llegado a ella. */
export function loQueVe({ procesos, cache }: Estado, quien: Quien, pagina: number): string | null {
  const { acceso, tabla, bufer } = procesos[quien];
  if (acceso === 'read') return bufer[pagina] ?? null;
  const entrada = tabla[pagina] ?? null;
  if (entrada === null) return null;
  return entrada.lleva === 'copia' ? entrada.valor : (cache[pagina]?.valor ?? null);
}

const poner = <T>(lista: readonly T[], lugar: number, nuevo: T): readonly T[] =>
  lista.map((viejo, indice) => (indice === lugar ? nuevo : viejo));

const conProceso = (estado: Estado, quien: Quien, cambios: Partial<Proceso>): Estado => ({
  ...estado,
  procesos: { ...estado.procesos, [quien]: { ...estado.procesos[quien], ...cambios } },
});

const conEntrada = (estado: Estado, quien: Quien, pagina: number, entrada: Entrada): Estado =>
  conProceso(estado, quien, { tabla: poner(estado.procesos[quien].tabla, pagina, entrada) });

const conPagina = (estado: Estado, pagina: number, valor: string, sucia: boolean): Estado => ({
  ...estado,
  cache: poner<PaginaEnCache | null>(estado.cache, pagina, { valor, sucia }),
});

export const sucias = ({ cache }: Estado): readonly number[] =>
  cache.flatMap((pagina, numero) => (pagina?.sucia === true ? [numero] : []));

/** Qué toca ahora en una lectura o una escritura. */
export function siguienteMovimiento(
  { procesos, cache }: Estado,
  { paso, fallado }: AccesoEnCurso,
): Movimiento {
  const { acceso, tabla } = procesos[paso.quien];
  const falta = (cache[paso.pagina] ?? null) === null;
  if (acceso === 'read') {
    if (falta) return 'trae';
    return paso.tipo === 'leer' ? 'copia-al-programa' : 'write';
  }
  const entrada = tabla[paso.pagina] ?? null;
  if (paso.tipo === 'leer' && entrada !== null) return 'lee';
  if (entrada !== null && (entrada.lleva === 'copia' || entrada.escribe)) return 'escribe';
  if (!fallado) return 'falla';
  if (falta) return 'trae';
  if (paso.tipo === 'leer') return 'proyecta';
  return acceso === 'compartida' ? 'da-permiso' : 'copia-la-pagina';
}

/** Da un trozo de una lectura o una escritura. */
function mover(estado: Estado, enCurso: AccesoEnCurso): Resultado {
  const { paso } = enCurso;
  const { quien, pagina } = paso;
  const { cuentas, disco, cache, procesos } = estado;
  const enCache = cache[pagina]?.valor ?? '';
  const aMedias: Estado = { ...estado, enCurso };
  const acabado: Estado = { ...estado, enCurso: null };
  const escrito = paso.tipo === 'escribir' ? paso.valor : '';
  const tipo = siguienteMovimiento(estado, enCurso);
  switch (tipo) {
    case 'trae':
      return {
        estado: {
          ...conPagina(aMedias, pagina, disco[pagina] ?? '', false),
          cuentas: { ...cuentas, lecturas: cuentas.lecturas + 1 },
        },
        hecho: { tipo, pagina },
      };
    case 'falla':
      return {
        estado: {
          ...estado,
          enCurso: { paso, fallado: true },
          cuentas: { ...cuentas, fallos: cuentas.fallos + 1 },
        },
        hecho: {
          tipo,
          quien,
          pagina,
          alEscribir: paso.tipo === 'escribir',
          sinPermiso: (procesos[quien].tabla[pagina] ?? null) !== null,
        },
      };
    case 'proyecta':
      return {
        estado: conEntrada(aMedias, quien, pagina, { lleva: 'cache', escribe: false }),
        hecho: { tipo, quien, pagina },
      };
    case 'da-permiso':
      return {
        estado: conEntrada(conPagina(aMedias, pagina, enCache, true), quien, pagina, {
          lleva: 'cache',
          escribe: true,
        }),
        hecho: { tipo, quien, pagina },
      };
    case 'copia-la-pagina':
      return {
        estado: conEntrada(aMedias, quien, pagina, { lleva: 'copia', valor: enCache }),
        hecho: { tipo, quien, pagina },
      };
    case 'copia-al-programa':
      return {
        estado: conProceso(acabado, quien, { bufer: poner(procesos[quien].bufer, pagina, enCache) }),
        hecho: { tipo, quien, pagina, valor: enCache },
      };
    case 'write':
      return {
        estado: conPagina(acabado, pagina, escrito, true),
        hecho: { tipo, quien, pagina, valor: escrito },
      };
    case 'lee':
      return {
        estado: acabado,
        hecho: { tipo, quien, pagina, valor: loQueVe(estado, quien, pagina) ?? '' },
      };
    case 'escribe': {
      const enSuCopia = procesos[quien].tabla[pagina]?.lleva === 'copia';
      return {
        estado: enSuCopia
          ? conEntrada(acabado, quien, pagina, { lleva: 'copia', valor: escrito })
          : conPagina(acabado, pagina, escrito, true),
        hecho: { tipo, quien, pagina, valor: escrito, enSuCopia },
      };
    }
  }
}

/** Lleva al disco la primera página sucia y le quita a todas las tablas el permiso de escribir en ella. */
function guardarUna(estado: Estado, paso: Guardado): Resultado {
  const { quien } = paso;
  const [pagina, ...quedan] = sucias(estado);
  const enCache = pagina === undefined ? undefined : estado.cache[pagina]?.valor;
  if (pagina === undefined || enCache === undefined) return { estado, hecho: { tipo: 'nada-que-guardar' } };
  const sinPermiso = ({ tabla }: Proceso): Pick<Proceso, 'tabla'> => ({
    tabla:
      tabla[pagina]?.lleva === 'cache' ? poner(tabla, pagina, { lleva: 'cache', escribe: false }) : tabla,
  });
  const limpia = conPagina(estado, pagina, enCache, false);
  const { a, b } = estado.procesos;
  return {
    estado: {
      ...conProceso(conProceso(limpia, 'a', sinPermiso(a)), 'b', sinPermiso(b)),
      disco: poner(estado.disco, pagina, enCache),
      enCurso: quedan.length === 0 ? null : { paso, fallado: false },
      cuentas: { ...estado.cuentas, escrituras: estado.cuentas.escrituras + 1 },
    },
    hecho: { tipo: 'guarda', quien, pagina, acceso: estado.procesos[quien].acceso, quedan: quedan.length },
  };
}

function continuar(estado: Estado, { paso, fallado }: EnCurso): Resultado {
  return paso.tipo === 'guardar' ? guardarUna(estado, paso) : mover(estado, { paso, fallado });
}

/** Se va la luz: solo queda el disco. Una página sucia en la que nadie ha llegado a escribir no pierde nada. */
function apagar(estado: Estado): Resultado {
  const sinNada = (proceso: Proceso): Proceso => ({ ...nuevoProceso(proceso.acceso), vivo: false });
  return {
    estado: {
      ...estado,
      cache: vacias(),
      procesos: { a: sinNada(estado.procesos.a), b: sinNada(estado.procesos.b) },
      enCurso: null,
      luz: false,
    },
    hecho: {
      tipo: 'apagon',
      perdidas: sucias(estado).filter((pagina) => estado.cache[pagina]?.valor !== estado.disco[pagina]),
    },
  };
}

/** Lo que cabe en una página del dibujo: una mayúscula. */
export const esUnaLetra = (valor: string): boolean => /^[A-Z]$/u.test(valor);

/** Por qué no se puede hacer algo ahora, si no se puede. */
function impedimento({ luz, enCurso, procesos }: Estado, paso: Paso): Hecho | null {
  if (!luz) return { tipo: 'sin-luz' };
  if (paso.tipo === 'apagon') return null;
  if (enCurso !== null) return { tipo: 'ocupado' };
  const { quien } = paso;
  if (!procesos[quien].vivo) return { tipo: 'ya-terminado', quien };
  if (paso.tipo === 'terminar') return null;
  if (paso.tipo === 'guardar')
    return procesos[quien].acceso === 'privada' ? { tipo: 'privada-no-guarda', quien } : null;
  if (!Number.isInteger(paso.pagina) || paso.pagina < 0 || paso.pagina >= PAGINAS)
    return { tipo: 'fuera-del-archivo' };
  if (paso.tipo === 'escribir' && !esUnaLetra(paso.valor)) return { tipo: 'valor-raro' };
  return null;
}

/** Empieza una operación y da su primer trozo. */
export function pedir(estado: Estado, paso: Paso): Resultado {
  const motivo = impedimento(estado, paso);
  if (motivo !== null) return { estado, hecho: motivo };
  if (paso.tipo === 'apagon') return apagar(estado);
  if (paso.tipo === 'terminar') {
    const { acceso } = estado.procesos[paso.quien];
    return {
      estado: conProceso(estado, paso.quien, { ...nuevoProceso(acceso), vivo: false }),
      hecho: { tipo: 'termina', quien: paso.quien, acceso },
    };
  }
  return continuar(estado, { paso, fallado: false });
}

/** Lo siguiente del guion que todavía se puede hacer, por si el lector se ha adelantado. */
export function proximo(estado: Estado): { readonly paso: Paso; readonly lugar: number } | null {
  const lugar = estado.guion.findIndex(
    (paso, indice) => indice >= estado.hechos && impedimento(estado, paso) === null,
  );
  const paso = estado.guion[lugar];
  return paso === undefined ? null : { paso, lugar };
}

/** Acaba lo que está a medias o, si no hay nada, hace lo siguiente del guion. */
export function seguir(estado: Estado): Resultado {
  if (estado.enCurso !== null) return continuar(estado, estado.enCurso);
  const siguiente = proximo(estado);
  if (siguiente === null) return { estado, hecho: { tipo: 'nada-por-hacer' } };
  const { estado: despues, hecho } = pedir(estado, siguiente.paso);
  return { estado: { ...despues, hechos: siguiente.lugar + 1 }, hecho };
}

/** Si pedir algo ahora cambiaría alguna cosa. */
export function serviria(estado: Estado, paso: Paso): boolean {
  const { estado: despues, hecho } = pedir(estado, paso);
  if (despues === estado || hecho.tipo === 'lee') return false;
  return hecho.tipo !== 'escribe' || loQueVe(estado, hecho.quien, hecho.pagina) !== hecho.valor;
}

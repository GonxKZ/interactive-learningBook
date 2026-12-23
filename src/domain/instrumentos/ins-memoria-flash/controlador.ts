/**
 * Lo que hace por dentro el controlador de un SSD para fingir que sus páginas se pueden sobrescribir.
 *
 * Una página de flash solo se programa si su bloque se ha borrado antes, y se borra el bloque entero. Hay
 * dos formas de vivir con eso: dejar cada página en su sitio, y entonces cambiar una obliga a rehacer el
 * bloque, o escribir la versión nueva en la siguiente página libre y apuntar dónde ha quedado.
 */

export type Pedido =
  | { readonly tipo: 'escribir'; readonly pagina: number }
  /** El aviso de que el contenido de esa página ya no le importa a nadie (en inglés, `trim`). */
  | { readonly tipo: 'olvidar'; readonly pagina: number };

export interface Configuracion {
  readonly politica: 'en-su-sitio' | 'por-registro';
  readonly bloques: number;
  readonly paginasPorBloque: number;
  /** Páginas que ve el ordenador. Tienen que ser menos que las que hay fuera del bloque de reserva. */
  readonly logicas: number;
  /** Cuántas de ellas están ya escritas al empezar. */
  readonly llenas: number;
  readonly pedidos: readonly Pedido[];
}

export type Celda =
  | { readonly clase: 'borrada' }
  | { readonly clase: 'viva' | 'vieja'; readonly pagina: number; readonly valor: string };

/** Una operación de la flash. Cada una es un paso. */
type Tarea =
  | { readonly que: 'salvar'; readonly bloque: number; readonly paginas: number }
  | { readonly que: 'borrar'; readonly bloque: number }
  | {
      readonly que: 'programar';
      readonly fisica: number;
      readonly pagina: number;
      readonly valor: string;
      readonly motivo: 'pedido' | 'copia';
    };

export interface Cuentas {
  readonly pedidas: number;
  readonly programadas: number;
  readonly borradas: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly celdas: readonly Celda[];
  /** En qué página física está cada página lógica. */
  readonly mapa: readonly (number | null)[];
  /** Cuántas veces se ha escrito cada página lógica: de ahí sale la versión, `a1`, `a2`… */
  readonly versiones: readonly number[];
  readonly borrados: readonly number[];
  readonly pendientes: readonly Pedido[];
  readonly tareas: readonly Tarea[];
  readonly cuentas: Cuentas;
}

export type Accion = { readonly tipo: 'avanzar' } | { readonly tipo: 'pedir'; readonly pedido: Pedido };

/** Una página de la flash y el bloque en el que está. */
export interface Sitio {
  readonly fisica: number;
  readonly bloque: number;
}

export type Suceso =
  | { readonly tipo: 'pide'; readonly pagina: number; readonly valor: string }
  | { readonly tipo: 'salva'; readonly bloque: number; readonly paginas: number }
  | {
      readonly tipo: 'borra';
      readonly bloque: number;
      readonly veces: number;
      /** Los números físicos de las páginas que tenía. */
      readonly paginas: readonly number[];
    }
  | {
      readonly tipo: 'programa';
      readonly fisica: number;
      readonly pagina: number;
      readonly valor: string;
      readonly motivo: 'pedido' | 'copia';
      readonly bloque: number;
      /** Dónde estaba la versión anterior, si la había. */
      readonly deja: Sitio | null;
    }
  | { readonly tipo: 'recoge'; readonly bloque: number; readonly vivas: number; readonly viejas: number }
  | { readonly tipo: 'olvida'; readonly pagina: number; readonly deja: Sitio | null }
  | { readonly tipo: 'encola'; readonly pedido: Pedido; readonly delante: number }
  | { readonly tipo: 'no-existe'; readonly ultima: number }
  | { readonly tipo: 'parado' };

export interface Transicion {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const BORRADA: Celda = { clase: 'borrada' };

const valorDe = (pagina: number, version: number): string =>
  `${String.fromCharCode(97 + (pagina % 26))}${version}`;

export function iniciar(configuracion: Configuracion): Estado {
  const { bloques, paginasPorBloque, logicas, llenas } = configuracion;
  const estaLlena = (pagina: number): boolean => pagina < Math.min(llenas, logicas);
  return {
    configuracion,
    celdas: Array.from({ length: bloques * paginasPorBloque }, (_, i) =>
      estaLlena(i) ? { clase: 'viva', pagina: i, valor: valorDe(i, 1) } : BORRADA,
    ),
    mapa: Array.from({ length: logicas }, (_, i) => (estaLlena(i) ? i : null)),
    versiones: Array.from({ length: logicas }, (_, i) => (estaLlena(i) ? 1 : 0)),
    borrados: Array.from({ length: bloques }, () => 0),
    pendientes: configuracion.pedidos,
    tareas: [],
    cuentas: { pedidas: 0, programadas: 0, borradas: 0 },
  };
}

/** Las páginas de un bloque, cada una con su número físico. */
export function paginasDelBloque(
  { celdas, configuracion: { paginasPorBloque } }: Estado,
  bloque: number,
): readonly { readonly fisica: number; readonly celda: Celda }[] {
  const primera = bloque * paginasPorBloque;
  return celdas
    .slice(primera, primera + paginasPorBloque)
    .map((celda, i) => ({ fisica: primera + i, celda }));
}

/** Una página que está solo en la memoria del controlador, o que lo estará en cuanto se borre su bloque. */
export interface EnEspera {
  readonly pagina: number;
  readonly valor: string;
  readonly motivo: 'pedido' | 'copia';
  /** La página de la flash en la que se va a programar. */
  readonly fisica: number;
}

/**
 * Lo que el controlador tiene en su memoria hasta que lo programe. Si trabaja por registro, lo que copia de un
 * bloque a otro no pasa por aquí: sigue en el bloque viejo hasta que la copia está hecha.
 */
export function enEspera({ tareas, configuracion: { politica } }: Estado): readonly EnEspera[] {
  return tareas.flatMap((tarea) => {
    if (tarea.que !== 'programar') return [];
    const { pagina, valor, motivo, fisica } = tarea;
    return motivo === 'pedido' || politica === 'en-su-sitio' ? [{ pagina, valor, motivo, fisica }] : [];
  });
}

/** Las que se perderían si la luz se fuera ahora: las copias cuyo bloque ya está borrado. */
export const enPeligro = (estado: Estado): readonly EnEspera[] =>
  enEspera(estado).filter(
    ({ motivo, fisica }) => motivo === 'copia' && estado.celdas[fisica]?.clase === 'borrada',
  );

/** Lo que devuelve el SSD al leer una página, o `null` si no hay nada que leer. */
export function leerPagina({ mapa, celdas }: Estado, pagina: number): string | null {
  const fisica = mapa[pagina] ?? null;
  const celda = fisica === null ? undefined : celdas[fisica];
  return celda?.clase === 'viva' && celda.pagina === pagina ? celda.valor : null;
}

function sitioDe({ mapa, configuracion: { paginasPorBloque } }: Estado, pagina: number): Sitio | null {
  const fisica = mapa[pagina] ?? null;
  return fisica === null ? null : { fisica, bloque: Math.floor(fisica / paginasPorBloque) };
}

const envejecer = (celdas: readonly Celda[], fisica: number | null | undefined): readonly Celda[] =>
  celdas.map((celda, i) =>
    i === fisica && celda.clase === 'viva' ? { ...celda, clase: 'vieja' as const } : celda,
  );

function ejecutar(estado: Estado, tarea: Tarea): Transicion {
  const { celdas, mapa, borrados, cuentas, configuracion } = estado;
  switch (tarea.que) {
    case 'salvar':
      return { estado, sucesos: [{ tipo: 'salva', bloque: tarea.bloque, paginas: tarea.paginas }] };
    case 'borrar': {
      const { bloque } = tarea;
      const veces = (borrados[bloque] ?? 0) + 1;
      return {
        estado: {
          ...estado,
          celdas: celdas.map((celda, i) =>
            Math.floor(i / configuracion.paginasPorBloque) === bloque ? BORRADA : celda,
          ),
          borrados: borrados.map((antes, i) => (i === bloque ? veces : antes)),
          cuentas: { ...cuentas, borradas: cuentas.borradas + 1 },
        },
        sucesos: [
          {
            tipo: 'borra',
            bloque,
            veces,
            paginas: paginasDelBloque(estado, bloque).map((una) => una.fisica),
          },
        ],
      };
    }
    case 'programar': {
      const { fisica, pagina, valor, motivo } = tarea;
      return {
        estado: {
          ...estado,
          celdas: envejecer(celdas, mapa[pagina]).map((celda, i) =>
            i === fisica ? { clase: 'viva', pagina, valor } : celda,
          ),
          mapa: mapa.map((antes, i) => (i === pagina ? fisica : antes)),
          cuentas: { ...cuentas, programadas: cuentas.programadas + 1 },
        },
        sucesos: [
          {
            tipo: 'programa',
            fisica,
            pagina,
            valor,
            motivo,
            bloque: Math.floor(fisica / configuracion.paginasPorBloque),
            deja: sitioDe(estado, pagina),
          },
        ],
      };
    }
  }
}

function enSuSitio(estado: Estado, pagina: number, valor: string): readonly Tarea[] {
  const pedido: Tarea = { que: 'programar', fisica: pagina, pagina, valor, motivo: 'pedido' };
  if (estado.celdas[pagina]?.clase === 'borrada') return [pedido];
  const bloque = Math.floor(pagina / estado.configuracion.paginasPorBloque);
  const otras = paginasDelBloque(estado, bloque).flatMap(({ fisica, celda }): Tarea[] =>
    celda.clase === 'viva' && fisica !== pagina
      ? [{ que: 'programar', fisica, pagina: celda.pagina, valor: celda.valor, motivo: 'copia' }]
      : [],
  );
  const salvar: readonly Tarea[] =
    otras.length === 0 ? [] : [{ que: 'salvar', bloque, paginas: otras.length }];
  const rehacer = [...otras, pedido].sort((a, b) =>
    a.que === 'programar' && b.que === 'programar' ? a.fisica - b.fisica : 0,
  );
  return [...salvar, { que: 'borrar', bloque }, ...rehacer];
}

interface Bloque {
  readonly numero: number;
  readonly libres: readonly number[];
  readonly vivas: readonly Extract<Celda, { clase: 'viva' | 'vieja' }>[];
  readonly viejas: number;
  readonly borrados: number;
}

function resumir(estado: Estado): readonly Bloque[] {
  return estado.borrados.map((borrados, numero) => {
    const paginas = paginasDelBloque(estado, numero);
    return {
      numero,
      borrados,
      libres: paginas.filter(({ celda }) => celda.clase === 'borrada').map(({ fisica }) => fisica),
      vivas: paginas.flatMap(({ celda }) => (celda.clase === 'viva' ? [celda] : [])),
      viejas: paginas.filter(({ celda }) => celda.clase === 'vieja').length,
    };
  });
}

const menosGastado = (bloques: readonly Bloque[]): Bloque | undefined =>
  [...bloques].sort((a, b) => a.borrados - b.borrados)[0];

interface Plan {
  readonly tareas: readonly Tarea[];
  readonly recogida: Extract<Suceso, { tipo: 'recoge' }> | null;
}

function porRegistro(estado: Estado, pagina: number, valor: string): Plan {
  const { paginasPorBloque } = estado.configuracion;
  const bloques = resumir(estado);
  const aMedias = bloques.find(({ libres }) => libres.length > 0 && libres.length < paginasPorBloque);
  const borrados = bloques.filter(({ libres }) => libres.length === paginasPorBloque);
  const reserva = menosGastado(borrados);
  const programar = (fisica: number): Tarea => ({
    que: 'programar',
    fisica,
    pagina,
    valor,
    motivo: 'pedido',
  });
  const abierto = aMedias ?? (borrados.length > 1 ? reserva : undefined);
  const [libre] = abierto?.libres ?? [];
  if (libre !== undefined) return { tareas: [programar(libre)], recogida: null };

  // Queda un solo bloque borrado: antes de gastarlo hay que conseguir otro.
  const [victima] = bloques
    .filter(({ libres }) => libres.length === 0)
    .sort((a, b) => b.viejas - a.viejas || a.borrados - b.borrados);
  if (victima === undefined || reserva === undefined) return { tareas: [], recogida: null };
  const [primera = 0] = reserva.libres;
  const copias = victima.vivas.map((celda, i): Tarea => ({
    que: 'programar',
    fisica: primera + i,
    pagina: celda.pagina,
    valor: celda.valor,
    motivo: 'copia',
  }));
  return {
    tareas: [...copias, { que: 'borrar', bloque: victima.numero }, programar(primera + copias.length)],
    recogida: { tipo: 'recoge', bloque: victima.numero, vivas: copias.length, viejas: victima.viejas },
  };
}

function atender(estado: Estado, pedido: Pedido): Transicion {
  const { mapa, celdas, versiones, cuentas, configuracion } = estado;
  const { pagina } = pedido;
  const resto = { ...estado, pendientes: estado.pendientes.slice(1) };
  if (pedido.tipo === 'olvidar') {
    const deja = sitioDe(estado, pagina);
    return {
      estado: {
        ...resto,
        celdas: envejecer(celdas, deja?.fisica),
        mapa: mapa.map((antes, i) => (i === pagina ? null : antes)),
      },
      sucesos: [{ tipo: 'olvida', pagina, deja }],
    };
  }
  const version = (versiones[pagina] ?? 0) + 1;
  const valor = valorDe(pagina, version);
  const { tareas, recogida } =
    configuracion.politica === 'en-su-sitio'
      ? { tareas: enSuSitio(estado, pagina, valor), recogida: null }
      : porRegistro(estado, pagina, valor);
  const [primera, ...siguientes] = tareas;
  const pedida: Estado = {
    ...resto,
    versiones: versiones.map((antes, i) => (i === pagina ? version : antes)),
    tareas: siguientes,
    cuentas: { ...cuentas, pedidas: cuentas.pedidas + 1 },
  };
  const anuncio: readonly Suceso[] = [
    { tipo: 'pide', pagina, valor },
    ...(recogida === null ? [] : [recogida]),
  ];
  if (primera === undefined) return { estado: pedida, sucesos: anuncio };
  const { estado: despues, sucesos } = ejecutar(pedida, primera);
  return { estado: despues, sucesos: [...anuncio, ...sucesos] };
}

export function reducir(estado: Estado, accion: Accion): Transicion {
  const { tareas, pendientes, configuracion } = estado;
  if (accion.tipo === 'pedir') {
    const { pedido } = accion;
    if (!Number.isInteger(pedido.pagina) || pedido.pagina < 0 || pedido.pagina >= configuracion.logicas) {
      return { estado, sucesos: [{ tipo: 'no-existe', ultima: configuracion.logicas - 1 }] };
    }
    return {
      estado: { ...estado, pendientes: [...pendientes, pedido] },
      sucesos: [{ tipo: 'encola', pedido, delante: pendientes.length }],
    };
  }
  const [tarea, ...quedan] = tareas;
  if (tarea !== undefined) return ejecutar({ ...estado, tareas: quedan }, tarea);
  const [pedido] = pendientes;
  return pedido === undefined ? { estado, sucesos: [{ tipo: 'parado' }] } : atender(estado, pedido);
}

export function siguiente({ tareas, pendientes }: Estado): Accion | null {
  return tareas.length + pendientes.length === 0 ? null : { tipo: 'avanzar' };
}

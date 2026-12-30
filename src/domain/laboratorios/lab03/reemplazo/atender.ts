/**
 * Cómo se atiende una petición, paso a paso: se busca la página en memoria; si no está, se elige qué
 * página sale (si no queda ningún marco libre), se escribe en el disco si está sucia y se trae la
 * pedida. Cada función devuelve el estado siguiente y lo que ha pasado.
 */
import { tirarEntero } from '#dominio/azar/azar.ts';
import type { Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { avanzarTurno, esperaAReanudarse, futuro, quienPide } from './planificador.ts';
import type {
  Atendida,
  EstadoDeReemplazo,
  FalloEnCurso,
  FalloPorElegir,
  Marco,
  MotivoDeNoProcede,
  MotivoDeVictima,
  Pagina,
  PaginaNombrada,
  PeticionEnCurso,
  Politica,
  SucesoDeReemplazo,
} from './tipos.ts';
import { PAGINA_MAXIMA, VENTANA_MAXIMA } from './tipos.ts';

export type Paso = Transicion<EstadoDeReemplazo, SucesoDeReemplazo>;

export const claveDePagina = ({ proceso, pagina }: Pagina): string => `${proceso}/${pagina}`;

export const esReloj = (politica: Politica): boolean =>
  politica === 'reloj' || politica === 'reloj-y-escritura';

export const nombrar = ({ procesos }: EstadoDeReemplazo, { proceso, pagina }: Pagina): PaginaNombrada => ({
  proceso,
  pagina,
  conProceso: procesos.length > 1,
});

export function noProcede(estado: EstadoDeReemplazo, motivo: MotivoDeNoProcede, proceso?: string): Paso {
  return {
    estado,
    sucesos: [
      proceso === undefined ? { tipo: 'no-procede', motivo } : { tipo: 'no-procede', motivo, proceso },
    ],
  };
}

const conMarco = (
  marcos: readonly (Marco | null)[],
  indice: number,
  marco: Marco | null,
): readonly (Marco | null)[] => marcos.map((otro, posicion) => (posicion === indice ? marco : otro));

const sumarEscritura = (escrituras: EstadoDeReemplazo['escrituras'], clave: string) => ({
  ...escrituras,
  [clave]: (escrituras[clave] ?? 0) + 1,
});

/** Si el disco tiene una copia de la página: la que escribió al echarla o, desde el principio, todas. */
export const tieneCopia = ({ disco, configuracion }: EstadoDeReemplazo, clave: string): boolean =>
  disco[clave] !== undefined || configuracion.primeraVez === 'disco';

/** Saca una página de su marco: si está sucia la escribe en el disco, y si está limpia la tira. */
function soltar(antes: EstadoDeReemplazo, indice: number, marco: Marco): Paso {
  const clave = claveDePagina(marco);
  const pagina = nombrar(antes, marco);
  const marcos = conMarco(antes.marcos, indice, null);
  const estado: EstadoDeReemplazo = {
    ...antes,
    estancias: antes.estancias.map((una) =>
      una.marco === indice && una.hasta === null ? { ...una, hasta: antes.instante } : una,
    ),
  };
  const { cuentas, configuracion } = estado;
  if (marco.sucia && configuracion.escribirSucias) {
    return {
      estado: {
        ...estado,
        marcos,
        disco: { ...estado.disco, [clave]: marco.version },
        cuentas: {
          ...cuentas,
          escriturasEnDisco: cuentas.escriturasEnDisco + 1,
          ns: cuentas.ns + configuracion.nsDisco,
        },
      },
      sucesos: [{ tipo: 'escrita-en-disco', pagina, marco: indice }],
    };
  }
  if (marco.sucia) {
    return {
      estado: {
        ...estado,
        marcos,
        cuentas: {
          ...cuentas,
          escriturasPerdidas: cuentas.escriturasPerdidas + marco.version - (estado.disco[clave] ?? 0),
        },
      },
      sucesos: [{ tipo: 'descartada', pagina, marco: indice, como: 'perdiendo-lo-escrito' }],
    };
  }
  const como = tieneCopia(estado, clave) ? 'con-copia-en-disco' : 'sin-nada-escrito';
  return { estado: { ...estado, marcos }, sucesos: [{ tipo: 'descartada', pagina, marco: indice, como }] };
}

/**
 * Con la política del conjunto de trabajo, las páginas de un proceso que lleva `ventana` peticiones
 * sin usar salen de la memoria aunque nadie necesite su marco.
 */
function liberarFueraDeVentana(estado: EstadoDeReemplazo, nombre: string): Paso {
  const proceso = estado.procesos.find((uno) => uno.nombre === nombre);
  if (proceso === undefined || estado.configuracion.politica !== 'conjunto-de-trabajo')
    return { estado, sucesos: [] };
  const limite = proceso.tiempo - estado.ventana;
  return estado.marcos.reduce<Paso>(
    (paso, marco, indice) => {
      if (marco?.proceso !== nombre || marco.usadaEnSuTiempo > limite) return paso;
      const soltado = soltar(paso.estado, indice, marco);
      return {
        estado: soltado.estado,
        sucesos: [
          ...paso.sucesos,
          { tipo: 'liberada', pagina: nombrar(estado, marco), marco: indice, ventana: estado.ventana },
          ...soltado.sucesos,
        ],
      };
    },
    { estado, sucesos: [] },
  );
}

/** Apunta la petición como atendida y cuántos marcos quedan ocupados. */
function terminar(
  estado: EstadoDeReemplazo,
  atendida: Atendida,
  sucesos: readonly SucesoDeReemplazo[],
): Paso {
  const ocupados = estado.marcos.filter((marco) => marco !== null).length;
  const { cuentas } = estado;
  return {
    estado: {
      ...estado,
      atendidas: [...estado.atendidas, atendida],
      cuentas: { ...cuentas, ocupacion: cuentas.ocupacion + ocupados },
    },
    sucesos,
  };
}

/**
 * Empieza una petición: si la página está en memoria es un acierto y se atiende entera.
 *
 * Con el conjunto de trabajo, contar la petición nueva puede sacar de la ventana una página del mismo
 * proceso. En un fallo esa página se suelta antes de buscar marco: si no, la memoria parecería llena y se
 * echaría una del conjunto de otro proceso, que es lo que Denning quiere evitar (p. 329). En un acierto se
 * suelta después, porque la que sale de la ventana puede ser la misma que se está pidiendo.
 */
function empezar(estado: EstadoDeReemplazo, indice: number, peticion: PeticionEnCurso): Paso {
  const instante = estado.instante + 1;
  const procesos = estado.procesos.map((proceso, posicion) =>
    posicion === indice
      ? {
          ...proceso,
          hechas: proceso.hechas + (peticion.orden === null ? 0 : 1),
          tiempo: proceso.tiempo + 1,
          recientes: [...proceso.recientes, peticion.pagina].slice(-VENTANA_MAXIMA),
        }
      : proceso,
  );
  const { configuracion, cuentas } = estado;
  const turno =
    peticion.orden === null ? estado.turno : avanzarTurno(estado.turno, indice, configuracion.turno);
  const base = { ...estado, procesos, turno, instante };
  const pagina = nombrar(estado, peticion);
  const enMemoria = estado.marcos.findIndex(
    (marco) => marco?.proceso === peticion.proceso && marco.pagina === peticion.pagina,
  );
  const marco = estado.marcos[enMemoria];
  if (marco !== undefined && marco !== null) {
    const clave = claveDePagina(peticion);
    const usado: Marco = {
      ...marco,
      uso: true,
      usadaEn: instante,
      usadaEnSuTiempo: procesos[indice]?.tiempo ?? 0,
      ...(peticion.escritura ? { sucia: true, version: marco.version + 1 } : {}),
    };
    const atendido: EstadoDeReemplazo = {
      ...base,
      marcos: conMarco(estado.marcos, enMemoria, usado),
      escrituras: peticion.escritura ? sumarEscritura(estado.escrituras, clave) : estado.escrituras,
      cuentas: {
        ...cuentas,
        aciertos: cuentas.aciertos + 1,
        ns: cuentas.ns + configuracion.nsMemoria,
        nsUtiles: cuentas.nsUtiles + configuracion.nsMemoria,
      },
    };
    const liberado = liberarFueraDeVentana(atendido, peticion.proceso);
    return terminar(
      liberado.estado,
      { ...peticion, resultado: 'acierto', origen: 'memoria', expulsada: null, instante },
      [
        { tipo: 'acierto', pagina, orden: peticion.orden, marco: enMemoria, escritura: peticion.escritura },
        ...liberado.sucesos,
      ],
    );
  }
  const liberado = liberarFueraDeVentana(base, peticion.proceso);
  const libre = liberado.estado.marcos.indexOf(null);
  const comun = { peticion, instante, vuelta: 1, examinados: 0, expulsada: null };
  const enCurso: FalloEnCurso =
    libre < 0 ? { ...comun, fase: 'elegir', marco: null } : { ...comun, fase: 'cargar', marco: libre };
  return {
    estado: {
      ...liberado.estado,
      enCurso,
      cuentas: { ...liberado.estado.cuentas, fallos: cuentas.fallos + 1 },
    },
    sucesos: [
      ...liberado.sucesos,
      { tipo: 'fallo', pagina, orden: peticion.orden, libre: libre < 0 ? null : libre },
    ],
  };
}

export function siguientePeticion(estado: EstadoDeReemplazo): Paso {
  if (estado.enCurso !== null) return noProcede(estado, 'hay-un-fallo-en-curso');
  const pedida = quienPide(estado);
  if (pedida === null) return noProcede(estado, 'nadie-tiene-nada-que-pedir');
  return empezar(estado, pedida.indice, pedida.peticion);
}

/** La víctima ya está elegida: sale de su marco y el marco queda para la página pedida. */
function expulsar(
  estado: EstadoDeReemplazo,
  fallo: FalloPorElegir,
  indice: number,
  marco: Marco,
  motivo: MotivoDeVictima,
  vuelveEn: number | null,
): Paso {
  const soltado = soltar(estado, indice, marco);
  const expulsada = { proceso: marco.proceso, pagina: marco.pagina, marco: indice, sucia: marco.sucia };
  return {
    estado: { ...soltado.estado, enCurso: { ...fallo, fase: 'cargar', marco: indice, expulsada } },
    sucesos: [
      { tipo: 'victima', pagina: nombrar(estado, marco), marco: indice, motivo, vuelveEn },
      ...soltado.sucesos,
    ],
  };
}

/** El marco preferido según `antes`, que dice si una página debe salir antes que otra. */
function preferido(marcos: readonly (Marco | null)[], antes: (una: Marco, otra: Marco) => boolean): number {
  let elegido = 0;
  let mejor: Marco | null = null;
  marcos.forEach((marco, indice) => {
    if (marco !== null && (mejor === null || antes(marco, mejor))) {
      elegido = indice;
      mejor = marco;
    }
  });
  return elegido;
}

interface Eleccion {
  readonly indice: number;
  readonly motivo: MotivoDeVictima;
  readonly vuelveEn: number | null;
  readonly estado: EstadoDeReemplazo;
}

/** FIFO, LRU, la óptima, el azar y el conjunto de trabajo eligen de una vez, sin recorrer nada. */
function eleccionDirecta(
  estado: EstadoDeReemplazo,
  politica: Exclude<Politica, 'reloj' | 'reloj-y-escritura'>,
): Eleccion {
  const { marcos } = estado;
  switch (politica) {
    case 'fifo':
      return {
        indice: preferido(marcos, (una, otra) => una.cargadaEn < otra.cargadaEn),
        motivo: 'entro-antes',
        vuelveEn: null,
        estado,
      };
    case 'optima': {
      const proximas = futuro(estado);
      const cuando = (marco: Marco): number => {
        const posicion = proximas.findIndex(
          ({ proceso, pagina }) => proceso === marco.proceso && pagina === marco.pagina,
        );
        if (posicion >= 0) return posicion;
        return esperaAReanudarse(estado, marco) ? Number.MAX_SAFE_INTEGER : Number.POSITIVE_INFINITY;
      };
      const indice = preferido(
        marcos,
        (una, otra) =>
          cuando(una) > cuando(otra) || (cuando(una) === cuando(otra) && una.cargadaEn > otra.cargadaEn),
      );
      const marco = marcos[indice];
      const falta = marco === null || marco === undefined ? Number.POSITIVE_INFINITY : cuando(marco);
      if (falta === Number.POSITIVE_INFINITY) return { indice, motivo: 'no-vuelve', vuelveEn: null, estado };
      return falta === Number.MAX_SAFE_INTEGER
        ? { indice, motivo: 'espera-a-reanudarse', vuelveEn: null, estado }
        : { indice, motivo: 'tarda-mas-en-volver', vuelveEn: falta + 1, estado };
    }
    case 'azar': {
      const { valor, azar } = tirarEntero(estado.azar, 0, marcos.length - 1);
      return { indice: valor, motivo: 'al-azar', vuelveEn: null, estado: { ...estado, azar } };
    }
    case 'lru':
    case 'conjunto-de-trabajo':
      return {
        indice: preferido(marcos, (una, otra) => una.usadaEn < otra.usadaEn),
        motivo: 'lleva-mas-sin-usarse',
        vuelveEn: null,
        estado,
      };
  }
}

/** Mientras se elige, todos los marcos están ocupados. Si alguno no lo estuviera, se usaría ese. */
function usarLibre(estado: EstadoDeReemplazo, fallo: FalloPorElegir, indice: number): Paso {
  return {
    estado: { ...estado, enCurso: { ...fallo, fase: 'cargar', marco: indice } },
    sucesos: [
      { tipo: 'fallo', pagina: nombrar(estado, fallo.peticion), orden: fallo.peticion.orden, libre: indice },
    ],
  };
}

/** Un paso de la manecilla: si la página tiene el bit de uso encendido lo apaga y sigue; si no, la elige. */
function pasoDelReloj(estado: EstadoDeReemplazo, fallo: FalloPorElegir): Paso {
  const indice = estado.manecilla;
  const marco = estado.marcos[indice] ?? null;
  if (marco === null) return usarLibre(estado, fallo, indice);
  if (!marco.uso) return expulsar(estado, fallo, indice, marco, 'bit-de-uso-apagado', null);
  return {
    estado: {
      ...estado,
      marcos: conMarco(estado.marcos, indice, { ...marco, uso: false }),
      manecilla: (indice + 1) % estado.marcos.length,
    },
    sucesos: [{ tipo: 'segunda-oportunidad', pagina: nombrar(estado, marco), marco: indice }],
  };
}

/**
 * Un paso del reloj que mira también el bit de modificada. En las vueltas impares busca una página ni
 * usada ni sucia, sin tocar nada; en las pares, una no usada aunque esté sucia, y apaga el bit de uso
 * de las que deja atrás. Tras una vuelta par todos los bits de uso están apagados, así que la búsqueda
 * acaba como mucho en la cuarta vuelta.
 */
function pasoDelRelojConEscritura(estado: EstadoDeReemplazo, fallo: FalloPorElegir): Paso {
  const indice = estado.manecilla;
  const marco = estado.marcos[indice] ?? null;
  if (marco === null) return usarLibre(estado, fallo, indice);
  const buscaLimpia = fallo.vuelta % 2 === 1;
  if (!marco.uso && marco.sucia !== buscaLimpia) {
    return expulsar(estado, fallo, indice, marco, buscaLimpia ? 'sin-uso-y-limpia' : 'sin-uso-y-sucia', null);
  }
  const total = estado.marcos.length;
  const examinados = fallo.examinados + 1;
  const enCurso: FalloPorElegir =
    examinados === total ? { ...fallo, vuelta: fallo.vuelta + 1, examinados: 0 } : { ...fallo, examinados };
  const pagina = nombrar(estado, marco);
  const manecilla = (indice + 1) % total;
  if (buscaLimpia) {
    return {
      estado: { ...estado, manecilla, enCurso },
      sucesos: [
        {
          tipo: 'pasa-de-largo',
          pagina,
          marco: indice,
          uso: marco.uso,
          sucia: marco.sucia,
          avanza: manecilla !== indice,
        },
      ],
    };
  }
  return {
    estado: {
      ...estado,
      marcos: conMarco(estado.marcos, indice, { ...marco, uso: false }),
      manecilla,
      enCurso,
    },
    sucesos: [{ tipo: 'segunda-oportunidad', pagina, marco: indice }],
  };
}

export function elegir(estado: EstadoDeReemplazo): Paso {
  const fallo = estado.enCurso;
  if (fallo === null) return noProcede(estado, 'no-hay-ningun-fallo-en-curso');
  if (fallo.fase === 'cargar') return noProcede(estado, 'ya-hay-marco-para-la-pagina');
  const { politica } = estado.configuracion;
  if (politica === 'reloj') return pasoDelReloj(estado, fallo);
  if (politica === 'reloj-y-escritura') return pasoDelRelojConEscritura(estado, fallo);
  const eleccion = eleccionDirecta(estado, politica);
  const marco = eleccion.estado.marcos[eleccion.indice] ?? null;
  if (marco === null) return usarLibre(eleccion.estado, fallo, eleccion.indice);
  return expulsar(eleccion.estado, fallo, eleccion.indice, marco, eleccion.motivo, eleccion.vuelveEn);
}

export function cargar(estado: EstadoDeReemplazo): Paso {
  const fallo = estado.enCurso;
  if (fallo === null) return noProcede(estado, 'no-hay-ningun-fallo-en-curso');
  if (fallo.fase === 'elegir') return noProcede(estado, 'falta-elegir-que-pagina-sale');
  const { peticion, marco: indice } = fallo;
  const { configuracion, cuentas } = estado;
  const clave = claveDePagina(peticion);
  const desdeDisco = tieneCopia(estado, clave);
  const proceso = estado.procesos.find(({ nombre }) => nombre === peticion.proceso);
  const marco: Marco = {
    proceso: peticion.proceso,
    pagina: peticion.pagina,
    uso: true,
    sucia: peticion.escritura,
    version: (estado.disco[clave] ?? 0) + (peticion.escritura ? 1 : 0),
    cargadaEn: fallo.instante,
    usadaEn: fallo.instante,
    usadaEnSuTiempo: proceso?.tiempo ?? 0,
  };
  const cargado: EstadoDeReemplazo = {
    ...estado,
    marcos: conMarco(estado.marcos, indice, marco),
    estancias: [
      ...estado.estancias,
      {
        proceso: peticion.proceso,
        pagina: peticion.pagina,
        marco: indice,
        desde: fallo.instante,
        hasta: null,
      },
    ],
    escrituras: peticion.escritura ? sumarEscritura(estado.escrituras, clave) : estado.escrituras,
    manecilla:
      esReloj(configuracion.politica) && fallo.expulsada !== null
        ? (indice + 1) % estado.marcos.length
        : estado.manecilla,
    enCurso: null,
    cuentas: {
      ...cuentas,
      lecturasDeDisco: cuentas.lecturasDeDisco + (desdeDisco ? 1 : 0),
      paginasACero: cuentas.paginasACero + (desdeDisco ? 0 : 1),
      ns: cuentas.ns + configuracion.nsMemoria + (desdeDisco ? configuracion.nsDisco : 0),
      nsUtiles: cuentas.nsUtiles + configuracion.nsMemoria,
    },
  };
  const desde = desdeDisco ? 'disco' : 'ceros';
  return terminar(
    cargado,
    { ...peticion, resultado: 'fallo', origen: desde, expulsada: fallo.expulsada, instante: fallo.instante },
    [
      {
        tipo: 'cargada',
        pagina: nombrar(estado, peticion),
        orden: peticion.orden,
        marco: indice,
        desde,
        escritura: peticion.escritura,
      },
    ],
  );
}

/** Sigue con la petición en curso hasta terminarla. */
export function hastaTerminar(inicio: Paso): Paso {
  let { estado } = inicio;
  const sucesos = [...inicio.sucesos];
  for (let fallo = estado.enCurso; fallo !== null; fallo = estado.enCurso) {
    const paso = fallo.fase === 'elegir' ? elegir(estado) : cargar(estado);
    estado = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  const avanza = estado.manecilla !== inicio.estado.manecilla;
  return {
    estado,
    sucesos: sucesos.map((suceso) => (suceso.tipo === 'pasa-de-largo' ? { ...suceso, avanza } : suceso)),
  };
}

export function peticionEntera(estado: EstadoDeReemplazo): Paso {
  return hastaTerminar(estado.enCurso === null ? siguientePeticion(estado) : { estado, sucesos: [] });
}

export function pedir(
  estado: EstadoDeReemplazo,
  {
    proceso,
    pagina,
    escritura,
  }: { readonly proceso: string; readonly pagina: number; readonly escritura: boolean },
): Paso {
  const indice = estado.procesos.findIndex(({ nombre }) => nombre === proceso);
  const suyo = estado.procesos[indice];
  if (suyo === undefined) return noProcede(estado, 'no-existe-el-proceso', proceso);
  if (suyo.suspendido) return noProcede(estado, 'el-proceso-esta-suspendido', proceso);
  if (!Number.isSafeInteger(pagina) || pagina < 0 || pagina > PAGINA_MAXIMA) {
    return noProcede(estado, 'pagina-fuera-de-rango');
  }
  if (estado.enCurso !== null) return noProcede(estado, 'hay-un-fallo-en-curso');
  const inicio = empezar(estado, indice, { proceso, pagina, escritura, orden: null });
  return estado.configuracion.detalle === 'peticiones' ? hastaTerminar(inicio) : inicio;
}

export function suspender(estado: EstadoDeReemplazo, proceso: string, suspendido: boolean): Paso {
  const indice = estado.procesos.findIndex(({ nombre }) => nombre === proceso);
  const suyo = estado.procesos[indice];
  if (suyo === undefined) return noProcede(estado, 'no-existe-el-proceso', proceso);
  if (suyo.suspendido === suspendido) {
    return noProcede(
      estado,
      suspendido ? 'el-proceso-ya-esta-suspendido' : 'el-proceso-no-esta-suspendido',
      proceso,
    );
  }
  return {
    estado: {
      ...estado,
      procesos: estado.procesos.map((otro, posicion) =>
        posicion === indice ? { ...otro, suspendido } : otro,
      ),
    },
    sucesos: [{ tipo: suspendido ? 'suspendido' : 'reanudado', proceso }],
  };
}

export function cambiarVentana(estado: EstadoDeReemplazo, ventana: number): Paso {
  if (!Number.isSafeInteger(ventana) || ventana < 1 || ventana > VENTANA_MAXIMA) {
    return noProcede(estado, 'ventana-fuera-de-rango');
  }
  if (ventana === estado.ventana) return noProcede(estado, 'ya-es-esa-ventana');
  if (estado.enCurso !== null) return noProcede(estado, 'hay-un-fallo-en-curso');
  const inicio: Paso = { estado: { ...estado, ventana }, sucesos: [{ tipo: 'ventana', ventana }] };
  if (estado.configuracion.politica !== 'conjunto-de-trabajo') return inicio;
  return estado.procesos.reduce<Paso>((paso, { nombre }) => {
    const liberado = liberarFueraDeVentana(paso.estado, nombre);
    return { estado: liberado.estado, sucesos: [...paso.sucesos, ...liberado.sucesos] };
  }, inicio);
}

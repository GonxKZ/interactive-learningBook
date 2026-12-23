/** Lo que hacen los núcleos: usar direcciones, cambiar de proceso, quitar páginas y avisarse unos a otros. */
import type { Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  ambos,
  esCanonica,
  indiceEn,
  lineaDePagina,
  marcar,
  mirarLinea,
  permite,
  queRecibeElSistema,
  SIN_LIMITES,
} from './arquitecturas.ts';
import type { Fallo, Permisos } from './arquitecturas.ts';
import {
  arquitecturaDe,
  estaEsperando,
  identificadorDe,
  lineaEn,
  ordenPendiente,
  primeraTabla,
  procesoLlamado,
  puedeAtender,
  recorrer,
  reglasDe,
  seVeLaLinea,
} from './consultas.ts';
import {
  apuntar,
  borrarPagina,
  borrarPorFallo,
  borrarTodo,
  buscarEnTlb,
  buscarNivel,
  mismaPagina,
  mismoNivel,
  prefijoDe,
  recordadoEn,
  recuerdanLoMismo,
} from './tlb.ts';
import type {
  AccesoHecho,
  Cuentas,
  EntradaDeTlb,
  EstadoDeTraduccion,
  LineaLeida,
  Mirada,
  MotivoDeNoProceder,
  Nucleo,
  Orden,
  OrdenDeAcceso,
  SucesoDeTraduccion,
  Tablas,
  Tarea,
} from './tipos.ts';

type Paso = Transicion<EstadoDeTraduccion, SucesoDeTraduccion>;
type TareaDeAcceso = Extract<Tarea, { tipo: 'acceder' }>;
type TareaDeRetirada = Extract<Tarea, { tipo: 'quitar' }>;

export const noProcede = (estado: EstadoDeTraduccion, motivo: MotivoDeNoProceder): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

const cambiarNucleo = (
  estado: EstadoDeTraduccion,
  indice: number,
  cambio: (nucleo: Nucleo) => Nucleo,
): EstadoDeTraduccion => ({
  ...estado,
  nucleos: estado.nucleos.map((nucleo, posicion) => (posicion === indice ? cambio(nucleo) : nucleo)),
});

const conTarea = (estado: EstadoDeTraduccion, indice: number, tarea: Tarea | null): EstadoDeTraduccion =>
  cambiarNucleo(estado, indice, (nucleo) => ({ ...nucleo, tarea }));

const contar = (estado: EstadoDeTraduccion, sumas: Partial<Cuentas>): EstadoDeTraduccion => ({
  ...estado,
  cuentas: {
    accesos: estado.cuentas.accesos + (sumas.accesos ?? 0),
    aciertosEnTlb1: estado.cuentas.aciertosEnTlb1 + (sumas.aciertosEnTlb1 ?? 0),
    aciertosEnTlb2: estado.cuentas.aciertosEnTlb2 + (sumas.aciertosEnTlb2 ?? 0),
    aciertosDeNiveles: estado.cuentas.aciertosDeNiveles + (sumas.aciertosDeNiveles ?? 0),
    recorridos: estado.cuentas.recorridos + (sumas.recorridos ?? 0),
    lecturasDeTablas: estado.cuentas.lecturasDeTablas + (sumas.lecturasDeTablas ?? 0),
    datos: estado.cuentas.datos + (sumas.datos ?? 0),
    excepciones: estado.cuentas.excepciones + (sumas.excepciones ?? 0),
    avisos: estado.cuentas.avisos + (sumas.avisos ?? 0),
    ajenos: estado.cuentas.ajenos + (sumas.ajenos ?? 0),
  },
});

const escribirLinea = (
  tablas: Tablas,
  { marco, linea }: Omit<LineaLeida, 'nivel'>,
  valor: bigint,
): Tablas => ({
  ...tablas,
  [marco]: { ...tablas[marco], [linea]: valor },
});

function apuntarHecho(
  estado: EstadoDeTraduccion,
  { orden, leidas }: TareaDeAcceso,
  resto: Pick<AccesoHecho, 'proceso'> & Partial<AccesoHecho>,
): EstadoDeTraduccion {
  const { nucleo, direccion, clase, modo, variable = null } = orden;
  const hecho: AccesoHecho = {
    nucleo,
    direccion,
    clase,
    modo,
    variable,
    lecturas: leidas.length,
    leidas,
    sinAtajos: esCanonica(arquitecturaDe(estado), direccion)
      ? recorrer(estado, resto.proceso, direccion).leidas.length
      : 0,
    por: null,
    fisica: null,
    bits: null,
    contenido: null,
    fallo: null,
    ajeno: false,
    ...resto,
  };
  return { ...estado, hechos: [...estado.hechos, hecho] };
}

/** Termina el acceso con una excepción. En x86-64, además, borra de la TLB lo que sabía de esa página. */
function fallar(
  estado: EstadoDeTraduccion,
  tarea: TareaDeAcceso,
  fallo: Fallo,
  culpable: LineaLeida | null = null,
  yaSePermite = false,
): Paso {
  const { orden } = tarea;
  const { nucleo: indice, direccion, clase, modo } = orden;
  const arquitectura = arquitecturaDe(estado);
  const proceso = estado.nucleos[indice]?.proceso ?? '';
  const olvida = arquitectura.identificador === 'PCID' && fallo.motivo !== 'no-canonica';
  const sinRecuerdos = cambiarNucleo(estado, indice, (nucleo) =>
    olvida ? borrarPorFallo(arquitectura, nucleo, direccion, identificadorDe(estado, proceso)) : nucleo,
  );
  const contado = contar(conTarea(sinRecuerdos, indice, null), { excepciones: 1 });
  return {
    estado: apuntarHecho(contado, tarea, { proceso, fallo }),
    sucesos: [
      {
        tipo: 'excepcion',
        nucleo: indice,
        acceso: { clase, modo },
        direccion,
        fallo,
        linea:
          culpable === null
            ? null
            : { ...culpable, nombre: arquitectura.niveles[culpable.nivel]?.nombre ?? '' },
        recibe: queRecibeElSistema(arquitectura.id, { clase, modo }, fallo, reglasDe(estado)),
        olvida,
        yaSePermite,
      },
    ],
  };
}

/** Si las tablas, leídas ahora y sin recordar nada, dejan hacer lo que se acaba de prohibir. */
function yaLoPermiten(estado: EstadoDeTraduccion, orden: OrdenDeAcceso): boolean {
  const { final } = recorrer(estado, estado.nucleos[orden.nucleo]?.proceso ?? '', orden.direccion);
  return final.clase === 'pagina' && permite(final.permisos, orden, reglasDe(estado));
}

type Fase = TareaDeAcceso['fase'];

/** La primera consulta que tiene este procesador a partir de `fase`: una memoria de cero entradas no existe. */
function faseDesde({ configuracion }: EstadoDeTraduccion, fase: 'tlb1' | 'tlb2' | 'niveles'): Fase {
  if (fase === 'tlb1' && configuracion.tlb1 > 0) return 'tlb1';
  if (fase !== 'niveles' && configuracion.tlb2 > 0) return 'tlb2';
  return configuracion.cacheDeNiveles > 0 ? 'niveles' : 'tabla';
}

function empezarAcceso(estado: EstadoDeTraduccion, orden: OrdenDeAcceso): Paso {
  const arquitectura = arquitecturaDe(estado);
  const { nucleo: indice, direccion } = orden;
  const proceso = estado.nucleos[indice]?.proceso ?? '';
  const tarea: Tarea = {
    tipo: 'acceder',
    orden,
    fase: faseDesde(estado, 'tlb1'),
    nivel: 0,
    marco: primeraTabla(estado, proceso, direccion),
    permisos: SIN_LIMITES,
    leidas: [],
    traduccion: null,
  };
  const pedido = contar({ ...estado, direccion }, { accesos: 1 });
  if (!esCanonica(arquitectura, direccion)) {
    return fallar(pedido, tarea, { motivo: 'no-canonica', nivel: null });
  }
  return {
    estado: conTarea(pedido, indice, tarea),
    sucesos: [{ tipo: 'pide', orden, proceso, registro: arquitectura.registro }],
  };
}

const fisicaDe = ({ marco, bits }: Pick<EntradaDeTlb, 'marco' | 'bits'>, direccion: bigint): bigint =>
  (BigInt(marco) << 12n) | BigInt.asUintN(bits, direccion);

/** Apunta una traducción en las dos TLB. */
const recordar = (estado: EstadoDeTraduccion, indice: number, entrada: EntradaDeTlb): EstadoDeTraduccion => {
  const { tlb1, tlb2 } = estado.configuracion;
  const esLaMisma = mismaPagina(entrada);
  return cambiarNucleo(estado, indice, (nucleo) => ({
    ...nucleo,
    tlb1: apuntar(nucleo.tlb1, entrada, { capacidad: tlb1, esLaMisma }),
    tlb2: apuntar(nucleo.tlb2, entrada, { capacidad: tlb2, esLaMisma }),
  }));
};

function mirarTlb(estado: EstadoDeTraduccion, tarea: TareaDeAcceso, cual: 1 | 2): Paso {
  const { orden } = tarea;
  const { nucleo: indice, direccion, clase } = orden;
  const { tlb1 } = estado.configuracion;
  const reglas = reglasDe(estado);
  const nucleo = estado.nucleos[indice];
  const identificador = identificadorDe(estado, nucleo?.proceso ?? '');
  const entrada = buscarEnTlb((cual === 1 ? nucleo?.tlb1 : nucleo?.tlb2) ?? [], direccion, identificador);
  if (entrada === undefined) {
    const fase = faseDesde(estado, cual === 1 ? 'tlb2' : 'niveles');
    return {
      estado: conTarea(estado, indice, { ...tarea, fase }),
      sucesos: [{ tipo: 'tlb-falla', nucleo: indice, cual, direccion }],
    };
  }
  if (!permite(entrada.permisos, orden, reglas)) {
    const nivel = arquitecturaDe(estado).niveles.findIndex(({ pagina }) => pagina === entrada.bits);
    return fallar(estado, tarea, { motivo: 'permiso', nivel }, null, yaLoPermiten(estado, orden));
  }
  if (clase === 'escribir' && !entrada.modificada) {
    return {
      estado: conTarea(estado, indice, { ...tarea, fase: faseDesde(estado, 'niveles') }),
      sucesos: [{ tipo: 'limpia-en-tlb', nucleo: indice, direccion }],
    };
  }
  const { marco, bits } = entrada;
  const por = cual === 1 ? 'tlb1' : 'tlb2';
  const traduccion = { marco, bits, fisica: fisicaDe(entrada, direccion), por } as const;
  const contado = contar(
    recordar(estado, indice, entrada),
    cual === 1 ? { aciertosEnTlb1: 1 } : { aciertosEnTlb2: 1 },
  );
  return {
    estado: conTarea(contado, indice, { ...tarea, fase: 'dato', traduccion }),
    sucesos: [
      {
        tipo: 'tlb-acierta',
        nucleo: indice,
        cual,
        direccion,
        fisica: traduccion.fisica,
        copia: cual === 2 && tlb1 > 0,
      },
    ],
  };
}

function mirarNiveles(estado: EstadoDeTraduccion, tarea: TareaDeAcceso): Paso {
  const { nucleo: indice, direccion } = tarea.orden;
  const arquitectura = arquitecturaDe(estado);
  const nucleo = estado.nucleos[indice];
  const identificador = identificadorDe(estado, nucleo?.proceso ?? '');
  const recordado = buscarNivel(arquitectura, nucleo?.niveles ?? [], direccion, identificador);
  if (recordado === undefined) {
    return {
      estado: conTarea(estado, indice, { ...tarea, fase: 'tabla' }),
      sucesos: [{ tipo: 'nivel-olvidado', nucleo: indice }],
    };
  }
  const { nivel, marco, permisos } = recordado;
  const usado = cambiarNucleo(estado, indice, (antes) => ({
    ...antes,
    niveles: apuntar(antes.niveles, recordado, {
      capacidad: estado.configuracion.cacheDeNiveles,
      esLaMisma: mismoNivel(recordado),
    }),
  }));
  return {
    estado: conTarea(contar(usado, { aciertosDeNiveles: 1 }), indice, {
      ...tarea,
      fase: 'tabla',
      nivel: nivel + 1,
      marco,
      permisos,
    }),
    sucesos: [
      {
        tipo: 'nivel-recordado',
        nucleo: indice,
        nivel: arquitectura.niveles[nivel + 1]?.nombre ?? '',
        ahorradas: nivel + 1,
        marco,
      },
    ],
  };
}

interface Lugar {
  readonly indice: number;
  readonly leida: LineaLeida;
  readonly linea: bigint;
}

/** La línea lleva a otra tabla: se apunta en la caché de niveles y se sigue por ella. */
function bajar(
  estado: EstadoDeTraduccion,
  tarea: TareaDeAcceso,
  { indice, leida, linea }: Lugar,
  siguiente: { readonly marco: number; readonly permisos: Permisos },
): Paso {
  const arquitectura = arquitecturaDe(estado);
  const { cacheDeNiveles } = estado.configuracion;
  const { nivel } = leida;
  const { direccion } = tarea.orden;
  const recordado = {
    nivel,
    prefijo: prefijoDe(arquitectura, direccion, nivel),
    marco: siguiente.marco,
    permisos: siguiente.permisos,
    identificador: identificadorDe(estado, estado.nucleos[indice]?.proceso ?? ''),
  };
  const marcada = marcar(arquitectura, linea, { esPagina: false, escribe: false });
  const apuntado = cambiarNucleo(
    { ...estado, tablas: escribirLinea(estado.tablas, leida, marcada) },
    indice,
    (nucleo) => ({
      ...nucleo,
      niveles: apuntar(nucleo.niveles, recordado, {
        capacidad: cacheDeNiveles,
        esLaMisma: mismoNivel(recordado),
      }),
    }),
  );
  return {
    estado: conTarea(apuntado, indice, {
      ...tarea,
      ...siguiente,
      nivel: nivel + 1,
      leidas: [...tarea.leidas, leida],
    }),
    sucesos: [
      {
        tipo: 'linea-lleva-a-tabla',
        ...leida,
        nucleo: indice,
        nombre: arquitectura.niveles[nivel]?.nombre ?? '',
        siguiente: arquitectura.niveles[nivel + 1]?.nombre ?? '',
        hacia: siguiente.marco,
        recordada: cacheDeNiveles > 0,
        marcada: marcada !== linea,
        seVe: seVeLaLinea(apuntado, leida),
      },
    ],
  };
}

function mirarTabla(estado: EstadoDeTraduccion, tarea: TareaDeAcceso): Paso {
  const arquitectura = arquitecturaDe(estado);
  const { tlb1, tlb2 } = estado.configuracion;
  const reglas = reglasDe(estado);
  const { orden, nivel, marco } = tarea;
  const { nucleo: indice, direccion } = orden;
  const donde = arquitectura.niveles[nivel];
  const leida: LineaLeida = { marco, linea: indiceEn(direccion, donde?.bit ?? 0), nivel };
  const linea = lineaEn(estado.tablas, marco, leida.linea);
  const lectura = mirarLinea(arquitectura, linea, nivel, reglas);
  const trasLeer = { ...tarea, leidas: [...tarea.leidas, leida] };
  const contado = contar(estado, { lecturasDeTablas: 1, recorridos: tarea.leidas.length === 0 ? 1 : 0 });
  if (lectura.clase === 'ausente' || lectura.clase === 'reservada') {
    return fallar(contado, trasLeer, { motivo: lectura.clase, nivel }, leida);
  }
  const permisos = ambos(tarea.permisos, lectura.permisos);
  const lugar = { indice, leida, linea };
  if (lectura.clase === 'tabla') return bajar(contado, tarea, lugar, { marco: lectura.marco, permisos });
  if (arquitectura.id === 'aarch64' && !lectura.usada) {
    return fallar(contado, trasLeer, { motivo: 'sin-usar', nivel }, leida);
  }
  if (!permite(permisos, orden, reglas)) {
    return fallar(contado, trasLeer, { motivo: 'permiso', nivel }, leida, yaLoPermiten(estado, orden));
  }
  const escribe = orden.clase === 'escribir';
  const marcada = marcar(arquitectura, linea, { esPagina: true, escribe });
  const bits = donde?.pagina ?? 12;
  const entrada: EntradaDeTlb = {
    pagina: direccion >> BigInt(bits),
    bits,
    marco: lectura.marco,
    permisos,
    global: lectura.global,
    modificada: escribe || lectura.modificada || arquitectura.id === 'aarch64',
    identificador: identificadorDe(estado, estado.nucleos[indice]?.proceso ?? ''),
  };
  const traduccion = {
    marco: lectura.marco,
    bits,
    fisica: fisicaDe(entrada, direccion),
    por: 'tablas',
  } as const;
  const apuntado = recordar(
    { ...contado, tablas: escribirLinea(contado.tablas, leida, marcada) },
    indice,
    entrada,
  );
  return {
    estado: conTarea(apuntado, indice, { ...trasLeer, permisos, fase: 'dato', traduccion }),
    sucesos: [
      {
        tipo: 'linea-lleva-a-pagina',
        ...leida,
        nucleo: indice,
        nombre: donde?.nombre ?? '',
        hacia: lectura.marco,
        bits,
        fisica: traduccion.fisica,
        marcada: marcada !== linea,
        seVe: seVeLaLinea(apuntado, leida),
        enTlb: tlb1 + tlb2 > 0,
      },
    ],
  };
}

function usarDato(estado: EstadoDeTraduccion, tarea: TareaDeAcceso): Paso {
  const { orden, traduccion, leidas } = tarea;
  const { nucleo: indice, clase, modo, valor } = orden;
  const proceso = estado.nucleos[indice]?.proceso ?? '';
  const fisica = traduccion?.fisica ?? 0n;
  // Una página grande ocupa muchos marcos seguidos, y lo que hay en ella consta en el primero.
  const clave = String(traduccion?.marco ?? 0);
  const marco = estado.marcos[clave];
  const contenido = clase === 'escribir' ? (valor ?? marco?.contenido ?? null) : (marco?.contenido ?? null);
  const ajeno = marco !== undefined && !marco.de.includes(proceso);
  const marcos =
    marco === undefined || contenido === null
      ? estado.marcos
      : { ...estado.marcos, [clave]: { ...marco, contenido } };
  const contado = contar(conTarea({ ...estado, marcos }, indice, null), { datos: 1, ajenos: ajeno ? 1 : 0 });
  const por = traduccion?.por ?? null;
  return {
    estado: apuntarHecho(contado, tarea, {
      proceso,
      por,
      fisica,
      bits: traduccion?.bits ?? null,
      contenido,
      ajeno,
    }),
    sucesos: [
      {
        tipo: 'dato',
        nucleo: indice,
        proceso,
        acceso: { clase, modo },
        fisica,
        contenido,
        lecturas: leidas.length,
        ajeno: ajeno ? marco.de : null,
      },
    ],
  };
}

function seguirAcceso(estado: EstadoDeTraduccion, tarea: TareaDeAcceso): Paso {
  switch (tarea.fase) {
    case 'tlb1':
      return mirarTlb(estado, tarea, 1);
    case 'tlb2':
      return mirarTlb(estado, tarea, 2);
    case 'niveles':
      return mirarNiveles(estado, tarea);
    case 'tabla':
      return mirarTabla(estado, tarea);
    case 'dato':
      return usarDato(estado, tarea);
  }
}

function cambiarDeProceso(estado: EstadoDeTraduccion, indice: number, nombre: string): Paso {
  const proceso = procesoLlamado(estado, nombre);
  const nucleo = estado.nucleos[indice];
  if (proceso === undefined || nucleo === undefined) return noProcede(estado, 'proceso-desconocido');
  if (nucleo.proceso === nombre) return noProcede(estado, 'ya-corre');
  const { conIdentificador } = estado.configuracion;
  const cambiado = conIdentificador ? nucleo : borrarTodo(nucleo);
  const antes = recordadoEn(nucleo);
  const queda = recordadoEn(cambiado);
  return {
    estado: cambiarNucleo(estado, indice, () => ({ ...cambiado, proceso: nombre })),
    sucesos: [
      {
        tipo: 'cambia-de-proceso',
        nucleo: indice,
        proceso: nombre,
        registro: arquitecturaDe(estado).registro,
        marco: proceso.raiz,
        olvida: {
          traducciones: antes.traducciones - queda.traducciones,
          lineas: antes.lineas - queda.lineas,
        },
        queda,
        conIdentificador,
      },
    ],
  };
}

/** Primer paso para quitar una página: borrar su línea. Los demás borran lo que recuerdan las TLB. */
function empezarRetirada(estado: EstadoDeTraduccion, orden: Extract<Orden, { tipo: 'quitar' }>): Paso {
  const { nucleo: indice, direccion } = orden;
  const proceso = estado.nucleos[indice]?.proceso ?? '';
  const { leidas, final } = recorrer(estado, proceso, direccion);
  const ultima = leidas.at(-1);
  if (final.clase !== 'pagina' || ultima === undefined) return noProcede(estado, 'sin-pagina');
  const borrada = { ...estado, direccion, tablas: escribirLinea(estado.tablas, ultima, 0n) };
  const tarea: Tarea = { tipo: 'quitar', orden, fase: 'invalidar', marco: final.marco, proceso };
  return {
    estado: conTarea(borrada, indice, tarea),
    sucesos: [{ tipo: 'linea-borrada', nucleo: indice, proceso, direccion, ...ultima }],
  };
}

function invalidar(
  estado: EstadoDeTraduccion,
  indice: number,
  {
    direccion,
    proceso,
    avisoDe,
  }: { readonly direccion: bigint; readonly proceso: string; readonly avisoDe: number | null },
): Paso {
  const nucleo = estado.nucleos[indice];
  const identificador = identificadorDe(estado, proceso);
  const estaba =
    buscarEnTlb([...(nucleo?.tlb1 ?? []), ...(nucleo?.tlb2 ?? [])], direccion, identificador) !== undefined;
  return {
    estado: cambiarNucleo(estado, indice, (antes) => borrarPagina(antes, direccion, identificador)),
    sucesos: [
      {
        tipo: 'invalida',
        nucleo: indice,
        direccion,
        instruccion: arquitecturaDe(estado).invalidar,
        estaba,
        avisoDe,
      },
    ],
  };
}

function seguirRetirada(estado: EstadoDeTraduccion, tarea: TareaDeRetirada): Paso {
  const { orden, proceso, marco } = tarea;
  const { nucleo: indice, direccion } = orden;
  const demas = estado.nucleos.flatMap((_, otro) => (otro === indice ? [] : [otro]));
  const { avisar } = estado.configuracion;
  if (tarea.fase === 'invalidar') {
    const { estado: borrado, sucesos } = invalidar(estado, indice, { direccion, proceso, avisoDe: null });
    const fase = avisar && demas.length > 0 ? 'avisar' : 'soltar';
    return { estado: conTarea(borrado, indice, { ...tarea, fase }), sucesos };
  }
  if (tarea.fase === 'avisar') {
    const aviso = { de: indice, direccion, proceso };
    const avisados = demas.reduce(
      (antes, otro) =>
        cambiarNucleo(antes, otro, (nucleo) => ({ ...nucleo, avisos: [...nucleo.avisos, aviso] })),
      contar(estado, { avisos: demas.length }),
    );
    return {
      estado: conTarea(avisados, indice, { ...tarea, fase: 'esperar' }),
      sucesos: [{ tipo: 'avisa', nucleo: indice, a: demas, direccion }],
    };
  }
  if (estaEsperando(estado, indice)) return noProcede(estado, 'esperando');
  const suelto = estado.marcos[marco];
  const quedan = suelto?.de.filter((nombre) => nombre !== proceso) ?? [];
  const marcos =
    suelto === undefined ? estado.marcos : { ...estado.marcos, [marco]: { ...suelto, de: quedan } };
  return {
    estado: conTarea({ ...estado, marcos }, indice, null),
    sucesos: [{ tipo: 'suelta', nucleo: indice, marco, avisando: avisar && demas.length > 0, quedan }],
  };
}

function dar(estado: EstadoDeTraduccion, orden: Extract<Orden, { tipo: 'dar' }>): Paso {
  const { nucleo: indice, proceso, direccion, marco, contenido } = orden;
  if (procesoLlamado(estado, proceso) === undefined) return noProcede(estado, 'proceso-desconocido');
  if ((estado.marcos[marco]?.de.length ?? 0) > 0) return noProcede(estado, 'marco-ocupado');
  const arquitectura = arquitecturaDe(estado);
  const { leidas, final } = recorrer(estado, proceso, direccion);
  if (final.clase === 'pagina') return noProcede(estado, 'pagina-puesta');
  const ultima = leidas.at(-1);
  if (ultima?.nivel !== arquitectura.niveles.length - 1) return noProcede(estado, 'sin-tabla');
  const nueva = { marco, usuario: true, escribir: true, ejecutar: false, global: false };
  return {
    estado: {
      ...estado,
      direccion,
      tablas: escribirLinea(estado.tablas, ultima, lineaDePagina(arquitectura, ultima.nivel, nueva)),
      marcos: { ...estado.marcos, [marco]: { de: [proceso], contenido } },
    },
    sucesos: [{ tipo: 'da', nucleo: indice, proceso, direccion, hacia: marco, ...ultima }],
  };
}

function vaciar(estado: EstadoDeTraduccion, indice: number): Paso {
  const olvida = recordadoEn(estado.nucleos[indice] ?? { tlb1: [], tlb2: [], niveles: [] });
  return {
    estado: cambiarNucleo(estado, indice, (antes) => ({ ...antes, tlb1: [], tlb2: [], niveles: [] })),
    sucesos: [{ tipo: 'vacia', nucleo: indice, olvida }],
  };
}

export const esDireccion = (valor: bigint): boolean => valor === BigInt.asUintN(64, valor);

/** Los ojos se van a lo que hace este núcleo. */
const mirando = (estado: EstadoDeTraduccion, direccion: bigint, mirada: Mirada): EstadoDeTraduccion => ({
  ...estado,
  direccion,
  mirada,
});

/** El núcleo empieza una orden. Las que no son un acceso ni una retirada se cumplen en este mismo paso. */
export function empezar(antes: EstadoDeTraduccion, orden: Orden): Paso {
  const { estado, sucesos } = cumplirOrden(antes, orden);
  if (estado === antes) return { estado, sucesos };
  // Lo que se da es para el proceso que lo recibe, aunque en el núcleo corra otro.
  const proceso = orden.tipo === 'dar' ? orden.proceso : null;
  const mirada = { nucleo: orden.nucleo, proceso, enUnAcceso: orden.tipo === 'acceder' };
  return { estado: mirando(estado, estado.direccion, mirada), sucesos };
}

function cumplirOrden(estado: EstadoDeTraduccion, orden: Orden): Paso {
  if ('direccion' in orden && !esDireccion(orden.direccion)) return noProcede(estado, 'direccion-imposible');
  switch (orden.tipo) {
    case 'acceder':
      return empezarAcceso(estado, orden);
    case 'cambiar-de-proceso':
      return cambiarDeProceso(estado, orden.nucleo, orden.proceso);
    case 'quitar':
      return empezarRetirada(estado, orden);
    case 'dar':
      return dar(estado, orden);
    case 'vaciar':
      return vaciar(estado, orden.nucleo);
  }
}

/** Lo siguiente que hace un núcleo: seguir con lo que tiene a medias o empezar su próxima orden. */
export function paso(estado: EstadoDeTraduccion, indice: number): Paso {
  const nucleo = estado.nucleos[indice];
  if (nucleo === undefined) return noProcede(estado, 'nucleo-desconocido');
  const { tarea } = nucleo;
  if (tarea !== null) {
    const seguido = tarea.tipo === 'acceder' ? seguirAcceso(estado, tarea) : seguirRetirada(estado, tarea);
    if (seguido.estado === estado) return seguido;
    const mirada = { nucleo: indice, proceso: null, enUnAcceso: tarea.tipo === 'acceder' };
    return { ...seguido, estado: mirando(seguido.estado, tarea.orden.direccion, mirada) };
  }
  const orden = ordenPendiente(estado, indice);
  if (orden === undefined) return noProcede(estado, 'nada-que-hacer');
  const empezada = cambiarNucleo(estado, indice, (antes) => ({ ...antes, empezadas: antes.empezadas + 1 }));
  return empezar(empezada, orden);
}

/** Lo que falta para que `indice` pueda seguir: que otro núcleo atienda su aviso o acabe lo que le impide hacerlo. */
function avanzarHacia(estado: EstadoDeTraduccion, indice: number): Paso {
  const otro = estado.nucleos.findIndex(({ avisos }) => avisos.some(({ de }) => de === indice));
  const avisado = estado.nucleos[otro];
  if (!estaEsperando(estado, indice) || avisado === undefined) return paso(estado, indice);
  return puedeAtender(avisado) ? atenderAviso(estado, otro) : paso(estado, otro);
}

/** Todos los pasos seguidos de una orden, con lo que tengan que hacer los demás núcleos para que termine. */
export function ordenEntera(estado: EstadoDeTraduccion, indice: number): Paso {
  const primero = paso(estado, indice);
  if (primero.sucesos.some(({ tipo }) => tipo === 'no-procede')) return primero;
  let { estado: actual, sucesos } = primero;
  while ((actual.nucleos[indice]?.tarea ?? null) !== null) {
    const siguiente = avanzarHacia(actual, indice);
    actual = siguiente.estado;
    sucesos = [...sucesos, ...siguiente.sucesos];
  }
  // Una excepción borra lo que el núcleo recordaba, así que lo que se apunta en este paso puede no llegar al final.
  const seOlvida = (nucleo: number): boolean =>
    recuerdanLoMismo(estado.nucleos[nucleo]?.niveles ?? [], actual.nucleos[nucleo]?.niveles ?? []);
  return {
    estado: actual,
    sucesos: sucesos.map((suceso) =>
      suceso.tipo === 'linea-lleva-a-tabla' && seOlvida(suceso.nucleo)
        ? { ...suceso, recordada: false, deUnaVez: true }
        : { ...suceso, deUnaVez: true },
    ),
  };
}

export function atenderAviso(estado: EstadoDeTraduccion, indice: number): Paso {
  const nucleo = estado.nucleos[indice];
  if (nucleo === undefined) return noProcede(estado, 'nucleo-desconocido');
  const [aviso, ...resto] = nucleo.avisos;
  if (aviso === undefined) return noProcede(estado, 'sin-avisos');
  if (!puedeAtender(nucleo)) return noProcede(estado, 'a-medias');
  const atendido = cambiarNucleo(estado, indice, (antes) => ({ ...antes, avisos: resto }));
  const { direccion, proceso, de } = aviso;
  return invalidar(atendido, indice, { direccion, proceso, avisoDe: de });
}

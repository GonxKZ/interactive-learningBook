/**
 * El motor de `ins-base-y-limite`: un sistema operativo que reparte la RAM entre varios programas y un
 * procesador que traduce cada dirección con lo que ese reparto le ha dejado apuntado.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  Acceso,
  Accion,
  Bajada,
  Configuracion,
  Estado,
  Motivo,
  Orden,
  Suceso,
  Tarea,
} from './estado.ts';
import { narrar } from './narracion.ts';
import { describir } from './textos.ts';
import { examinar, piezas } from './piezas.ts';
import {
  DIRECCIONES,
  ESPACIO,
  MEMORIA,
  PAGINA,
  SISTEMA,
  colocar,
  cuentas,
  huecos,
  traducir,
  trozosDe,
} from './reparto.ts';
import type { Trozo, Zona } from './reparto.ts';

export type { Accion, Configuracion, Estado, Orden, Suceso } from './estado.ts';

type Paso = Transicion<Estado, Suceso>;

const noProcede = (estado: Estado, motivo: Motivo, programa: string | null = null): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo, programa }],
});

const existe = (estado: Estado, programa: string): boolean =>
  estado.programas.some(({ id }) => id === programa);

const estaCargado = (estado: Estado, programa: string): boolean =>
  estado.zonas.some((zona) => zona.programa === programa);

const listaDe = (trozo: Trozo): readonly Omit<Zona, 'base'>[] => ('tamano' in trozo ? [trozo] : trozo);

const suma = (numeros: readonly number[]): number => numeros.reduce((total, numero) => total + numero, 0);

const ocupa = (estado: Estado, programa: string): number =>
  suma(estado.zonas.filter((zona) => zona.programa === programa).map(({ tamano }) => tamano));

function trozosDelPrograma(estado: Estado, programa: string): readonly Trozo[] {
  const encontrado = estado.programas.find(({ id }) => id === programa);
  return encontrado === undefined ? [] : trozosDe(estado.esquema, encontrado);
}

// — Cargar —————————————————————————————————————————————————————————————————

function empezarACargar(estado: Estado, programa: string): Paso {
  if (estaCargado(estado, programa)) return noProcede(estado, 'ya-cargado', programa);
  const pide = trozosDelPrograma(estado, programa).map((trozo) =>
    'tamano' in trozo ? trozo.tamano : trozo.length,
  );
  return {
    estado: {
      ...estado,
      tarea: { tipo: 'cargar', programa, puestos: 0 },
      acceso: null,
      rechazados: estado.rechazados.filter((otro) => otro !== programa),
    },
    sucesos: [{ tipo: 'empieza', programa, esquema: estado.esquema, pide }],
  };
}

/** Se queda fuera, y lo que ya se hubiera puesto de él se quita. */
const rechazar = (estado: Estado, programa: string, suceso: Suceso): Paso => ({
  estado: {
    ...estado,
    zonas: estado.zonas.filter((zona) => zona.programa !== programa),
    tarea: null,
    rechazados: [...estado.rechazados, programa],
  },
  sucesos: [suceso],
});

function seguirCargando(estado: Estado, { programa, puestos }: Extract<Tarea, { tipo: 'cargar' }>): Paso {
  const trozos = trozosDelPrograma(estado, programa);
  const trozo = trozos[puestos];
  if (trozo === undefined) return { estado: { ...estado, tarea: null }, sucesos: [] };
  if (estado.esquema === 'paginas' && puestos === 0) {
    const pide = trozos.flatMap(listaDe).length;
    const hay = cuentas(estado.zonas).libre / PAGINA;
    if (pide > hay) return rechazar(estado, programa, { tipo: 'faltan-marcos', programa, pide, hay });
  }
  const lista = listaDe(trozo);
  const tramo = lista[0]?.tramo ?? 'espacio';
  const zonas = colocar(estado.zonas, trozo);
  if (zonas === null) {
    const { libre, mayorHueco } = cuentas(estado.zonas);
    return rechazar(estado, programa, {
      tipo: 'no-cabe',
      programa,
      tramo,
      pide: suma(lista.map(({ tamano }) => tamano)),
      libre,
      mayorHueco,
      quita: ocupa(estado, programa),
    });
  }
  const nuevas = zonas.slice(estado.zonas.length);
  const coloca: Suceso = {
    tipo: 'coloca',
    programa,
    tramo,
    bases: nuevas.map(({ base }) => base),
    tamano: lista[0]?.tamano ?? 0,
    paginas: lista.flatMap(({ pagina }) => (pagina === null ? [] : [pagina])),
  };
  if (puestos + 1 < trozos.length) {
    const tarea: Tarea = { tipo: 'cargar', programa, puestos: puestos + 1 };
    return { estado: { ...estado, zonas, tarea }, sucesos: [coloca] };
  }
  const suyas = zonas.filter((zona) => zona.programa === programa);
  return {
    estado: { ...estado, zonas, tarea: null },
    sucesos: [
      coloca,
      {
        tipo: 'cargado',
        programa,
        usados: suma(suyas.map(({ usados }) => usados)),
        tiene: suma(suyas.map(({ tamano }) => tamano)),
      },
    ],
  };
}

function descargar(estado: Estado, programa: string): Paso {
  if (!estaCargado(estado, programa)) return noProcede(estado, 'sin-cargar', programa);
  return {
    estado: { ...estado, zonas: estado.zonas.filter((zona) => zona.programa !== programa), acceso: null },
    sucesos: [{ tipo: 'descarga', programa, libera: ocupa(estado, programa) }],
  };
}

// — Acceder ————————————————————————————————————————————————————————————————

function empezarAAcceder(estado: Estado, orden: Extract<Orden, { tipo: 'acceder' }>): Paso {
  const { programa, direccion, operacion } = orden;
  if (!estaCargado(estado, programa)) return noProcede(estado, 'sin-cargar', programa);
  if (!Number.isInteger(direccion) || direccion < 0 || direccion >= DIRECCIONES) {
    return noProcede(estado, 'direccion', programa);
  }
  const sinBase = estado.esquema === 'entero';
  const acceso: Acceso = {
    programa,
    direccion,
    operacion,
    fase: sinBase ? (estado.conLimite ? 'comprobar' : 'sumar') : 'elegir',
    trozo: sinBase ? 'espacio' : null,
    desplazamiento: direccion,
    base: null,
    limite: null,
    fisica: null,
    fallo: null,
    cae: null,
  };
  return {
    estado: { ...estado, tarea: { tipo: 'acceder' }, acceso },
    sucesos: [{ tipo: 'pide', programa, direccion, operacion }],
  };
}

function duenoDe(zonas: readonly Zona[], fisica: number): string | null {
  if (fisica < SISTEMA) return 'sistema';
  return zonas.find(({ base, tamano }) => fisica >= base && fisica < base + tamano)?.programa ?? null;
}

function seguirAccediendo(estado: Estado, acceso: Acceso): Paso {
  const { programa, direccion, operacion, fase } = acceso;
  const { trozo, desplazamiento, base, limite, fisica, fallo } = traducir(
    estado,
    estado.zonas,
    programa,
    direccion,
    operacion,
  );
  const acaba = (cambios: Partial<Acceso>, sucesos: readonly Suceso[]): Paso => ({
    estado: {
      ...estado,
      tarea: null,
      acceso: { ...acceso, trozo, desplazamiento, base, limite, ...cambios },
    },
    sucesos,
  });
  if (fase === 'elegir' && trozo !== 'espacio') {
    return {
      estado: { ...estado, acceso: { ...acceso, trozo, desplazamiento, fase: 'comprobar' } },
      sucesos: [{ tipo: 'elige', programa, direccion, trozo, desplazamiento }],
    };
  }
  const elegido = { programa, direccion, operacion, trozo, desplazamiento, limite };
  if (fallo !== null && (fase === 'comprobar' || fallo === 'fuera-de-la-ram')) {
    return acaba({ fase: 'excepcion', fallo }, [{ tipo: 'excepcion', ...elegido, fallo }]);
  }
  if (fase === 'comprobar') {
    return {
      estado: { ...estado, acceso: { ...acceso, trozo, desplazamiento, base, limite, fase: 'sumar' } },
      sucesos: [{ tipo: 'pasa', ...elegido, limite: limite ?? 0 }],
    };
  }
  const llegada = fisica ?? 0;
  const cae = duenoDe(estado.zonas, llegada);
  return acaba({ fase: 'hecho', fisica: llegada, cae }, [
    {
      tipo: 'llega',
      programa,
      trozo,
      base: base ?? 0,
      limite: limite ?? 0,
      desplazamiento,
      fisica: llegada,
      cae,
    },
  ]);
}

// — Cambiar de sitio ———————————————————————————————————————————————————————

function mudar(estado: Estado, programa: string): Paso {
  if (estado.esquema !== 'entero') return noProcede(estado, 'no-hace-falta', programa);
  const zona = estado.zonas.find((otra) => otra.programa === programa);
  if (zona === undefined) return noProcede(estado, 'sin-cargar', programa);
  const hueco = huecos(estado.zonas).find(({ tamano }) => tamano >= ESPACIO);
  if (hueco === undefined) return noProcede(estado, 'sin-sitio', programa);
  const copia = zona.tamano;
  return {
    estado: {
      ...estado,
      zonas: estado.zonas.map((otra) => (otra === zona ? { ...zona, base: hueco.base } : otra)),
      acceso: null,
      copiados: estado.copiados + copia,
    },
    sucesos: [{ tipo: 'muda', programa, de: zona.base, a: hueco.base, copia }],
  };
}

/** La primera zona, de abajo arriba, que tiene un hueco justo debajo. */
function primeraQueBaja(zonas: readonly Zona[]): Bajada | null {
  let hasta = SISTEMA;
  for (const zona of zonas.toSorted((una, otra) => una.base - otra.base)) {
    if (zona.base > hasta) return { zona, hasta };
    hasta = zona.base + zona.tamano;
  }
  return null;
}

function empezarACompactar(estado: Estado): Paso {
  if (estado.esquema === 'paginas') return noProcede(estado, 'huecos-sueltos');
  const primera = primeraQueBaja(estado.zonas);
  return primera === null
    ? noProcede(estado, 'no-hace-falta')
    : bajar({ ...estado, acceso: null }, primera, 0);
}

function bajar(estado: Estado, { zona, hasta }: Bajada, copiadosAntes: number): Paso {
  const { programa, tramo, base, tamano: copia } = zona;
  const zonas = estado.zonas.map((otra) => (otra.base === base ? { ...otra, base: hasta } : otra));
  const copiados = copiadosAntes + copia;
  const siguiente = primeraQueBaja(zonas);
  const baja: Suceso = { tipo: 'baja', programa, tramo, de: base, a: hasta, copia };
  return {
    estado: {
      ...estado,
      zonas,
      tarea: siguiente === null ? null : { tipo: 'compactar', copiados, siguiente },
      copiados: estado.copiados + copia,
    },
    sucesos:
      siguiente === null ? [baja, { tipo: 'compactado', copiados, libre: cuentas(zonas).libre }] : [baja],
  };
}

// — El motor ———————————————————————————————————————————————————————————————

function obedecer(estado: Estado, orden: Orden): Paso {
  if (orden.tipo === 'compactar') return empezarACompactar(estado);
  if (!existe(estado, orden.programa)) return noProcede(estado, 'no-existe', orden.programa);
  switch (orden.tipo) {
    case 'cargar':
      return empezarACargar(estado, orden.programa);
    case 'descargar':
      return descargar(estado, orden.programa);
    case 'acceder':
      return empezarAAcceder(estado, orden);
    case 'mudar':
      return mudar(estado, orden.programa);
  }
}

function seguir(estado: Estado): Paso {
  const { tarea, acceso } = estado;
  if (tarea?.tipo === 'cargar') return seguirCargando(estado, tarea);
  if (tarea?.tipo === 'compactar') return bajar(estado, tarea.siguiente, tarea.copiados);
  if (tarea?.tipo === 'acceder' && acceso !== null) return seguirAccediendo(estado, acceso);
  return noProcede(estado, 'nada-pendiente');
}

function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'seguir') return seguir(estado);
  if (estado.tarea !== null) return noProcede(estado, 'ocupado');
  if (accion.tipo !== 'guion') return obedecer(estado, accion);
  const [orden, ...guion] = estado.guion;
  if (orden === undefined) return noProcede(estado, 'nada-pendiente');
  return obedecer({ ...estado, guion }, orden);
}

const seTocan = (una: Zona, otra: Zona): boolean =>
  una !== otra && una.base < otra.base + otra.tamano && otra.base < una.base + una.tamano;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-base-y-limite',
  iniciar: ({ esquema, conLimite, programas, guion }) => ({
    esquema,
    conLimite,
    programas,
    zonas: [],
    guion,
    tarea: null,
    acceso: null,
    rechazados: [],
    copiados: 0,
  }),
  reducir,
  siguiente: ({ tarea, guion }) => {
    if (tarea !== null) return { tipo: 'seguir' };
    return guion.length > 0 ? { tipo: 'guion' } : null;
  },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'ningún acceso sale de la memoria de su programa',
      seCumple: ({ acceso }) => acceso?.fase !== 'hecho' || acceso.cae === acceso.programa,
      exigible: ({ esquema, conLimite }) => esquema !== 'entero' || conLimite,
    },
    {
      nombre: 'dos trozos no comparten ningún byte',
      seCumple: ({ zonas }) => !zonas.some((una) => zonas.some((otra) => seTocan(una, otra))),
    },
    {
      nombre: 'lo que tienen los programas y lo que está libre suman toda la memoria que no es del sistema',
      seCumple: ({ zonas }) =>
        suma(zonas.map(({ tamano }) => tamano)) + cuentas(zonas).libre === MEMORIA - SISTEMA,
    },
    {
      nombre: 'una página ocupa un marco entero',
      seCumple: ({ zonas }) => zonas.every(({ pagina, base }) => pagina === null || base % PAGINA === 0),
    },
  ],
};

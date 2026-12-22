/** El motor de la mesa «tres colores»: quién puede avanzar, qué pasa cuando avanza y qué se cumple siempre. */
import type { Invariante, Motor, Transicion } from '../../nucleo/motor.ts';
import {
  apuntado,
  alcanzables,
  celdaDelCampo,
  escondidos,
  esConcurrente,
  esJoven,
  finDe,
  tarjetaDe,
  zona,
  zonaDe,
  estaEn,
} from './monton.ts';
import { examinar, piezas } from './piezas.ts';
import { avanzarPrograma, ejecutarDelLector, haTerminado, impedimento } from './programa.ts';
import { avanzarRecolector, momento } from './recolector.ts';
import { celdasTocadas, describir, narrar } from './textos.ts';
import type {
  Accion,
  Ajustes,
  Algoritmo,
  Configuracion,
  Estado,
  Motivo,
  Objeto,
  ObjetoInicial,
  Quien,
  Suceso,
} from './tipos.ts';

type Paso = Transicion<Estado, Suceso>;

const noProcede = (estado: Estado, motivo: Motivo): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function iniciar({ objetos: iniciales, raices: suyas, ...ajustes }: Configuracion): Estado {
  const generacional = ajustes.algoritmo === 'generacional';
  const inicios = { joven: 0, vieja: generacional ? zona(ajustes, 'vieja').desde : 0 };
  const direcciones = new Map<string, number>();
  const colocar = ({ id, tamano, vieja = false }: ObjetoInicial): number => {
    const donde = generacional && vieja ? 'vieja' : 'joven';
    const dir = inicios[donde];
    inicios[donde] += tamano;
    direcciones.set(id, dir);
    return dir;
  };
  const colocados = iniciales.map((objeto) => ({ objeto, dir: colocar(objeto) }));
  const direccionDe = (id: string | null): number | null =>
    id === null ? null : (direcciones.get(id) ?? null);
  const objetos = colocados
    .map(({ objeto: { id, tamano, campos }, dir }): Objeto => ({
      id,
      dir,
      tamano,
      campos: campos.map(direccionDe),
      color: 'blanco',
      edad: 0,
      destino: null,
    }))
    .sort((uno, otro) => uno.dir - otro.dir);
  const raices = suyas.map(({ nombre, tipo, objeto }) => ({
    nombre,
    tipo,
    dir: direccionDe(objeto),
  }));
  const vieja = zona(ajustes, 'vieja');
  const tarjetas = ajustes.generaciones?.tarjeta ?? 0;
  const sinTarjetas: Estado = {
    ajustes,
    objetos,
    reenvios: [],
    raices,
    tarjetas: generacional
      ? Array.from({ length: Math.ceil((vieja.hasta - vieja.desde) / tarjetas) }, () => false)
      : [],
    liberados: [],
    recolector: {
      fase: 'reposo',
      grises: [],
      escondidos: [],
      cursor: 0,
      escaneo: 0,
      libre: 0,
      ciclos: 0,
      pedida: false,
    },
    programa: { siguiente: 0, espera: null, fallo: null },
    enLaMitadBaja: true,
    supervivientes: 0,
    elecciones: 0,
    trabajo: { programa: 0, recolector: 0 },
    pausas: [],
    pausaDesde: null,
    sinBarrera: false,
    sinTarjetas: false,
  };
  const sucias = new Set(punterosDeViejoAJoven(sinTarjetas).map(({ tarjeta }) => tarjeta));
  return { ...sinTarjetas, tarjetas: sinTarjetas.tarjetas.map((_, numero) => sucias.has(numero)) };
}

/** Cada puntero que va de un objeto viejo a uno joven, con la tarjeta en la que está. */
function punterosDeViejoAJoven(estado: Estado): readonly { readonly tarjeta: number }[] {
  return estado.objetos.flatMap((objeto) =>
    objeto.campos.flatMap((dir, campo) => {
      const tarjeta = tarjetaDe(estado, celdaDelCampo(objeto, campo));
      return tarjeta !== null && dir !== null && esJoven(estado, dir) ? [{ tarjeta }] : [];
    }),
  );
}

// -------------------------------------------------------------------------------- Quién avanza

const PROGRAMA: Accion = { tipo: 'avanzar', quien: 'programa' };
const RECOLECTOR: Accion = { tipo: 'avanzar', quien: 'recolector' };

const puedeElPrograma = (estado: Estado): boolean => !haTerminado(estado) && impedimento(estado) === null;

/** El recolector avanza si tiene un ciclo a medias o se lo han pedido. El concurrente empieza
 * también por su cuenta, una vez y cuando quiere; para que vuelva a pasar hay que pedírselo. */
function puedeElRecolector(estado: Estado): boolean {
  const { recolector, programa, ajustes } = estado;
  if (programa.fallo !== null) return false;
  if (recolector.fase !== 'reposo' || recolector.pedida) return true;
  return (
    esConcurrente(ajustes) && programa.espera === null && !haTerminado(estado) && recolector.ciclos === 0
  );
}

function alternativas(estado: Estado): readonly Accion[] {
  return [...(puedeElPrograma(estado) ? [PROGRAMA] : []), ...(puedeElRecolector(estado) ? [RECOLECTOR] : [])];
}

function siguiente(estado: Estado): Accion | null {
  const posibles = alternativas(estado);
  if (posibles.length < 2) return posibles[0] ?? null;
  const turno: Quien =
    estado.ajustes.turnos?.[estado.elecciones] ??
    (estado.recolector.fase === 'reposo' ? 'programa' : 'recolector');
  return turno === 'programa' ? PROGRAMA : RECOLECTOR;
}

// ------------------------------------------------------------------------------------- Reducir

function avanzar(estado: Estado, quien: Quien): Paso {
  const habiaEleccion = alternativas(estado).length === 2;
  const turnos = estado.ajustes.turnos?.length ?? 0;
  const contado =
    habiaEleccion && estado.elecciones < turnos ? { ...estado, elecciones: estado.elecciones + 1 } : estado;
  if (quien === 'programa') return avanzarPrograma(contado);
  if (estado.programa.fallo !== null) return noProcede(estado, { tipo: 'programa-detenido' });
  return puedeElRecolector(estado)
    ? avanzarRecolector(contado)
    : noProcede(estado, { tipo: 'recolector-quieto' });
}

/** De un ciclo contado de un golpe se dice en qué acaba cada cosa, y se calla lo que pasa por el camino. */
const SE_CUENTA_DE_UN_GOLPE: ReadonlySet<Suceso['tipo']> = new Set<Suceso['tipo']>([
  'empieza',
  'fin-del-marcado',
  'libera',
  'mueve',
  'copia',
  'vacia',
  'sin-garantia',
  'termina',
]);

/** El recolector acaba de un golpe lo que tenga a medias o hace un ciclo entero. */
function completar(estado: Estado): Paso {
  if (estado.programa.fallo !== null) return noProcede(estado, { tipo: 'programa-detenido' });
  let actual = avanzarRecolector(estado);
  const sucesos = [...actual.sucesos];
  while (actual.estado.recolector.fase !== 'reposo' && actual.estado.programa.fallo === null) {
    actual = avanzarRecolector(actual.estado);
    sucesos.push(...actual.sucesos);
  }
  return { estado: actual.estado, sucesos: sucesos.filter(({ tipo }) => SE_CUENTA_DE_UN_GOLPE.has(tipo)) };
}

/** Cambia un ajuste entre recolección y recolección: a mitad de un ciclo no se puede cambiar de reglas. */
function ajustar(estado: Estado, ajustes: Ajustes | Motivo, suceso: Suceso): Paso {
  if ('tipo' in ajustes) return noProcede(estado, ajustes);
  if (estado.programa.fallo !== null) return noProcede(estado, { tipo: 'programa-detenido' });
  if (estado.recolector.fase !== 'reposo') return noProcede(estado, { tipo: 'en-plena-recoleccion' });
  return { estado: { ...estado, ajustes }, sucesos: [suceso] };
}

const marca = (algoritmo: Algoritmo): boolean =>
  algoritmo === 'marcar-y-barrer' || algoritmo === 'marcar-y-compactar';

function actuar(estado: Estado, accion: Accion): Paso {
  const { ajustes } = estado;
  const { algoritmo, generaciones } = ajustes;
  const soloAlMarcar: Motivo | null = marca(algoritmo) ? null : { tipo: 'solo-al-marcar', algoritmo };
  const sinCambios: Motivo = { tipo: 'sin-cambios' };
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(estado, accion.quien);
    case 'instruccion':
      return ejecutarDelLector(estado, accion.instruccion);
    case 'completar':
      return completar(estado);
    case 'cambiar-barrera': {
      const { barrera } = accion;
      const nuevos = soloAlMarcar ?? (barrera === ajustes.barrera ? sinCambios : { ...ajustes, barrera });
      return ajustar(estado, nuevos, { tipo: 'cambia-barrera', barrera });
    }
    case 'cambiar-modo': {
      const { modo } = accion;
      const nuevos = soloAlMarcar ?? (modo === ajustes.modo ? sinCambios : { ...ajustes, modo });
      return ajustar(estado, nuevos, { tipo: 'cambia-modo', modo });
    }
    case 'cambiar-tarjetas': {
      const { activa } = accion;
      if (generaciones === undefined || algoritmo !== 'generacional') {
        return noProcede(estado, { tipo: 'sin-generaciones' });
      }
      const nuevos =
        generaciones.barreraDeTarjetas === activa
          ? sinCambios
          : { ...ajustes, generaciones: { ...generaciones, barreraDeTarjetas: activa } };
      return ajustar(estado, nuevos, { tipo: 'cambia-tarjetas', activa });
    }
    case 'cambiar-compactacion': {
      const { activa } = accion;
      const nuevo = activa ? 'marcar-y-compactar' : 'marcar-y-barrer';
      const nuevos = soloAlMarcar ?? (nuevo === algoritmo ? sinCambios : { ...ajustes, algoritmo: nuevo });
      return ajustar(estado, nuevos, { tipo: 'cambia-compactacion', activa });
    }
  }
}

/** Las elecciones solo dicen por qué turno va el piloto. Cuando ya no hay nada que elegir no distinguen nada. */
function reducir(estado: Estado, accion: Accion): Paso {
  const paso = actuar(estado, accion);
  return paso.estado.elecciones === 0 || alternativas(paso.estado).length > 0
    ? paso
    : { ...paso, estado: { ...paso.estado, elecciones: 0 } };
}

// --------------------------------------------------------------------------- Lo que se cumple siempre

const conBarreras = ({ sinBarrera, sinTarjetas }: Estado): boolean => !sinBarrera && !sinTarjetas;

const esDeMarcado = ({ recolector }: Estado): boolean =>
  recolector.fase === 'marcado' || recolector.fase === 'remate';

function ningunPunteroCuelga(estado: Estado): boolean {
  const vivos = alcanzables(estado);
  return (
    estado.raices.every(({ dir }) => dir === null || apuntado(estado, 'raiz', dir) !== undefined) &&
    estado.objetos
      .filter(({ id }) => vivos.has(id))
      .every((objeto) =>
        objeto.campos.every((dir) => dir === null || apuntado(estado, objeto.dir, dir) !== undefined),
      )
  );
}

/** Los objetos y los reenvíos caben en su zona y no se pisan. */
function nadaSePisa(estado: Estado): boolean {
  const cosas = [...estado.objetos, ...estado.reenvios].sort((uno, otro) => uno.dir - otro.dir);
  return cosas.every((cosa, lugar) => {
    const anterior = cosas[lugar - 1];
    return (
      cosa.dir >= 0 &&
      cosa.tamano >= 1 &&
      estaEn(zonaDe(estado.ajustes, cosa.dir), finDe(cosa) - 1) &&
      (anterior === undefined || finDe(anterior) <= cosa.dir)
    );
  });
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'ningún objeto alcanzable se libera',
    seCumple: ({ liberados }) => liberados.every(({ enUso }) => !enUso),
    exigible: conBarreras,
  },
  {
    nombre: 'mientras se marca, a todo objeto alcanzable que sigue blanco se llega desde uno gris',
    seCumple: (estado) => escondidos(estado).length === 0,
    exigible: ({ sinBarrera }) => !sinBarrera,
  },
  {
    nombre: 'con la barrera de inserción, ningún objeto negro apunta a uno blanco',
    seCumple: (estado) =>
      !esDeMarcado(estado) ||
      estado.ajustes.barrera !== 'insercion' ||
      estado.objetos
        .filter(({ color }) => color === 'negro')
        .every((objeto) =>
          objeto.campos.every((dir) => apuntado(estado, objeto.dir, dir)?.color !== 'blanco'),
        ),
  },
  {
    nombre: 'todo puntero de un objeto viejo a uno joven está en una tarjeta sucia',
    seCumple: (estado) =>
      estado.recolector.fase !== 'reposo' ||
      punterosDeViejoAJoven(estado).every(({ tarjeta }) => estado.tarjetas[tarjeta] === true),
    exigible: ({ sinTarjetas }) => !sinTarjetas,
  },
  {
    nombre: 'todo puntero que el programa alcanza lleva a un objeto',
    seCumple: ningunPunteroCuelga,
    exigible: conBarreras,
  },
  { nombre: 'cada celda es de un solo objeto como mucho', seCumple: nadaSePisa },
];

export const motorDeTresColores: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab07/tres-colores',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  reloj: {
    momento,
    describir: celdasTocadas,
  },
  narrar,
  piezas,
  examinar,
  invariantes,
};

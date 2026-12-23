/**
 * La mesa de los componentes: qué cuesta ponerle y quitarle cosas a una entidad, y qué cuesta después
 * encontrar a las que las tienen todas.
 *
 * Las dos maneras de guardar reciben las mismas órdenes. `pruebas/lab10/componentes/` se las da también
 * a EnTT y a Flecs, y comprueba que dejan cada cosa en el mismo sitio.
 */
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { ordenar, sumar } from './componentes.ts';
import type { Componente } from './componentes.ts';
import { grupoPara, lugarDe, poner, quitar } from './dispersos.ts';
import type { Dispersos, Hecho } from './dispersos.ts';
import { crear, destruir, lasVivas, vivaEn } from './entidades.ts';
import {
  anotar,
  cambiosPosibles,
  generacionQueVe,
  iniciar,
  LIMITES,
  medidasDe,
  tieneTodo,
  TODOS,
  unaViva,
} from './estado.ts';
import type { Accion, Configuracion, Cuenta, Estado, Orden, Suceso } from './estado.ts';
import { queToca } from './guion.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';
import { recorridos, resolver } from './recorridos.ts';
import { filaDe, mudar, sacar } from './tablas.ts';
import type { Mudanza, Tablas } from './tablas.ts';

type Paso = Transicion<Estado, Suceso>;

function contarMudanza(indice: number, antes: Tablas, mudanza: Mudanza): Suceso[] {
  const { desde, hacia, nueva, equipaje, movimiento, tapa, tablas } = mudanza;
  const sucesos: Suceso[] = [];
  if (hacia !== null) {
    if (nueva) {
      sucesos.push({
        tipo: 'tabla-nueva',
        tabla: hacia.tabla,
        componentes: tablas.tablas[hacia.tabla]?.componentes ?? [],
        encaja: tablas.consulta.encajan.length > antes.consulta.encajan.length,
      });
    }
    sucesos.push({
      tipo: 'mudanza',
      indice,
      desde: desde?.tabla ?? null,
      hacia: hacia.tabla,
      fila: hacia.fila,
      equipaje,
    });
  }
  if (desde !== null && tapa !== null) {
    sucesos.push({ tipo: 'hueco', ...desde, tapa, bytes: movimiento.bytes - equipaje });
  }
  return sucesos;
}

interface Cambio {
  readonly indice: number;
  readonly componente: Componente;
  readonly orden: 'poner' | 'quitar';
}

/** Hace un cambio en las dos maneras de guardar y anota lo que ha costado en cada una. */
function cambiar(estado: Estado, { indice, componente, orden }: Cambio): Paso {
  const { configuracion, escritos, gasto } = estado;
  const medidas = medidasDe(configuracion);
  const hecho =
    orden === 'poner'
      ? poner(estado.dispersos, { indice, componente, valor: escritos }, medidas)
      : quitar(estado.dispersos, { indice, componente }, medidas);
  const suyos = {
    ...filaDe(estado.tablas, indice)?.valores,
    [componente]: orden === 'poner' ? escritos : undefined,
  };
  const mudanza = mudar(estado.tablas, indice, suyos, medidas);
  const { enElGrupo, lugar, tapa, movimiento, dispersos } = hecho;
  const cuantas = dispersos.grupo?.cuantas ?? 0;
  const delGrupo: Suceso[] =
    enElGrupo === null
      ? []
      : [{ tipo: 'en-el-grupo', entra: orden === 'poner', indice, cuantas, bytes: enElGrupo.bytes }];
  const enDispersos: Suceso[] =
    orden === 'poner'
      ? [{ tipo: 'puesto', indice, componente, lugar, entra: enElGrupo !== null }, ...delGrupo]
      : [
          ...delGrupo,
          {
            tipo: 'quitado',
            indice,
            componente,
            lugar,
            tapa,
            bytes: movimiento.bytes - (enElGrupo?.bytes ?? 0),
          },
        ];
  return {
    estado: {
      ...estado,
      dispersos,
      tablas: mudanza.tablas,
      escritos: escritos + (orden === 'poner' ? 1 : 0),
      cambios: estado.cambios + 1,
      gasto: {
        dispersos: anotar(gasto.dispersos, movimiento),
        tablas: anotar(gasto.tablas, mudanza.movimiento),
      },
      consulta: null,
    },
    sucesos: [
      { tipo: 'orden', orden, indice, componente },
      ...enDispersos,
      ...contarMudanza(indice, estado.tablas, mudanza),
    ],
  };
}

/** Lo que han hecho los conjuntos con una entidad entera. Si no tenía nada, no hay nada que contar. */
function contarConjuntos(orden: 'crear' | 'destruir', hechos: readonly Hecho[]): readonly Suceso[] {
  if (hechos.length === 0) return [];
  const delGrupo = hechos.flatMap(({ enElGrupo }) => enElGrupo ?? []);
  return [
    {
      tipo: 'en-los-conjuntos',
      orden,
      cuantos: hechos.length,
      bytes: sumar(...hechos.map(({ movimiento }) => movimiento)).bytes,
      delGrupo: delGrupo.length === 0 ? null : sumar(...delGrupo).bytes,
    },
  ];
}

/** Una orden es un solo cambio: la línea que se toca en dos conjuntos del grupo se cuenta una vez. */
const anotarTodos = (cuenta: Cuenta, hechos: readonly Hecho[]): Cuenta =>
  anotar(cuenta, sumar(...hechos.map(({ movimiento }) => movimiento)));

function ponerOQuitar(estado: Estado, cambio: Cambio): Paso {
  const { indice, componente, orden } = cambio;
  const negar = (motivo: 'ya-lo-tiene' | 'no-lo-tiene' | 'no-existe'): Paso => ({
    estado,
    sucesos: [{ tipo: 'no-procede', motivo, indice, componente }],
  });
  if (vivaEn(estado.entidades, indice) === undefined) return negar('no-existe');
  const loTiene = lugarDe(estado.dispersos, componente, indice) !== null;
  if (loTiene === (orden === 'poner')) return negar(loTiene ? 'ya-lo-tiene' : 'no-lo-tiene');
  return cambiar(estado, cambio);
}

function nacer(estado: Estado, pedidos: readonly Componente[]): Paso {
  const { entidades, configuracion, gasto } = estado;
  if (entidades.vivas >= LIMITES.indices) {
    return {
      estado,
      sucesos: [{ tipo: 'no-procede', motivo: 'no-cabe', indice: entidades.vivas, componente: null }],
    };
  }
  const medidas = medidasDe(configuracion);
  const { entidades: despues, entidad, reciclada } = crear(entidades);
  const { indice, generacion } = entidad;
  const valores: Partial<Record<Componente, number>> = {};
  const hechos: Hecho[] = [];
  let { dispersos, escritos } = estado;
  for (const componente of ordenar(pedidos)) {
    valores[componente] = escritos;
    const hecho = poner(dispersos, { indice, componente, valor: escritos }, medidas);
    hechos.push(hecho);
    dispersos = hecho.dispersos;
    escritos += 1;
  }
  const mudanza = mudar(estado.tablas, indice, valores, medidas);
  return {
    estado: {
      ...estado,
      entidades: despues,
      dispersos,
      escritos,
      tablas: mudanza.tablas,
      gasto: {
        dispersos: anotarTodos(gasto.dispersos, hechos),
        tablas: anotar(gasto.tablas, mudanza.movimiento),
      },
      consulta: null,
    },
    sucesos: [
      { tipo: 'nace', indice, generacion: generacionQueVe(estado.configuracion, generacion), reciclada },
      ...contarConjuntos('crear', hechos),
      ...contarMudanza(indice, estado.tablas, mudanza),
    ],
  };
}

function morir(estado: Estado, indice: number): Paso {
  const { entidades, configuracion, gasto } = estado;
  if (vivaEn(entidades, indice) === undefined) {
    return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'no-existe', indice, componente: null }] };
  }
  const medidas = medidasDe(configuracion);
  const hechos: Hecho[] = [];
  let { dispersos } = estado;
  // EnTT pasa por todos los conjuntos que conoce, del último que se creó al primero.
  for (const componente of TODOS.toReversed()) {
    if (lugarDe(dispersos, componente, indice) === null) continue;
    const hecho = quitar(dispersos, { indice, componente }, medidas);
    hechos.push(hecho);
    dispersos = hecho.dispersos;
  }
  const mudanza = sacar(estado.tablas, indice, medidas);
  const despues = destruir(entidades, indice, configuracion.bitsDeGeneracion);
  return {
    estado: {
      ...estado,
      entidades: despues,
      dispersos,
      tablas: mudanza.tablas,
      gasto: {
        dispersos: anotarTodos(gasto.dispersos, hechos),
        tablas: anotar(gasto.tablas, mudanza.movimiento),
      },
      consulta: null,
    },
    sucesos: [
      {
        tipo: 'muere',
        indice,
        generacion: generacionQueVe(estado.configuracion, despues.lista[despues.vivas]?.generacion ?? 0),
      },
      ...contarConjuntos('destruir', hechos),
      ...contarMudanza(indice, estado.tablas, mudanza),
    ],
  };
}

function rafaga(estado: Estado, pedidos: number): Paso {
  const cambios = estado.entidades.vivas === 0 ? 0 : cambiosPosibles(pedidos);
  let actual = estado;
  for (let hechos = 0; hechos < cambios; hechos += 1) {
    const { azar, indice } = unaViva(actual);
    if (indice === null) break;
    const loTiene = lugarDe(actual.dispersos, 'veneno', indice) !== null;
    actual = cambiar(
      { ...actual, azar },
      { indice, componente: 'veneno', orden: loTiene ? 'quitar' : 'poner' },
    ).estado;
  }
  const restar = (lado: 'dispersos' | 'tablas') => ({
    copias: actual.gasto[lado].copias - estado.gasto[lado].copias,
    bytes: actual.gasto[lado].bytes - estado.gasto[lado].bytes,
    lineas: actual.gasto[lado].lineas - estado.gasto[lado].lineas,
  });
  return {
    estado: actual,
    sucesos: [{ tipo: 'rafaga', cambios, dispersos: restar('dispersos'), tablas: restar('tablas') }],
  };
}

function consultar(estado: Estado): Paso {
  const { dispersos, configuracion } = estado;
  const { enDispersos, enTablas, lineas, encontradas } = recorridos(estado);
  const parada = estado.consulta ?? 0;
  const paradas = Math.max(enDispersos.length, enTablas.length);
  const aqui = enDispersos[parada];
  const alli = enTablas[parada];
  const acaba = parada + 1 >= paradas;
  return {
    estado: { ...estado, consulta: acaba ? null : parada + 1 },
    sucesos: [
      ...(aqui === undefined
        ? []
        : [
            {
              tipo: 'parada' as const,
              lado: 'dispersos' as const,
              indice: aqui.indice,
              encaja: aqui.encaja,
              preguntas: aqui.preguntas.map(({ componente }) => componente),
              falta: aqui.preguntas.find(({ esta }) => !esta)?.componente ?? null,
              conGrupo: grupoPara(dispersos, configuracion.consulta) !== null,
            },
          ]),
      ...(alli === undefined
        ? []
        : [{ tipo: 'parada-en-tabla' as const, indice: alli.indice, tabla: alli.tabla, fila: alli.fila }]),
      ...(acaba
        ? [
            {
              tipo: 'consulta-acabada' as const,
              encontradas,
              dispersos: lineas.dispersos,
              tablas: lineas.tablas,
            },
          ]
        : []),
    ],
  };
}

function apuntar(estado: Estado, indice: number): Paso {
  const suya = vivaEn(estado.entidades, indice);
  if (suya === undefined || estado.apuntes.length >= LIMITES.apuntes) {
    const motivo = suya === undefined ? 'no-existe' : 'no-cabe';
    return { estado, sucesos: [{ tipo: 'no-procede', motivo, indice, componente: null }] };
  }
  return {
    estado: { ...estado, apuntes: [...estado.apuntes, suya] },
    sucesos: [
      {
        tipo: 'apuntada',
        indice,
        generacion: generacionQueVe(estado.configuracion, suya.generacion),
        apunte: estado.apuntes.length,
      },
    ],
  };
}

function usar(estado: Estado, cual: number): Paso {
  const apunte = estado.apuntes[cual];
  if (apunte === undefined) {
    return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'no-existe', indice: cual, componente: null }] };
  }
  const { destino, ahora } = resolver(estado, apunte);
  const { indice, generacion: suya } = apunte;
  const bits = estado.configuracion.bitsDeGeneracion;
  return {
    estado: { ...estado, ultimoUso: { apunte: cual, destino } },
    sucesos: [{ tipo: 'usado', indice, suya, ahora, destino, bits }],
  };
}

function cumplir(estado: Estado, orden: Orden): Paso {
  switch (orden.tipo) {
    case 'poner':
    case 'quitar':
      return ponerOQuitar(estado, { ...orden, orden: orden.tipo });
    case 'crear':
      return nacer(estado, orden.componentes);
    case 'destruir':
      return morir(estado, orden.indice);
    case 'rafaga':
      return rafaga(estado, orden.cambios);
    case 'consultar':
      return consultar(estado);
    case 'apuntar':
      return apuntar(estado, orden.indice);
    case 'usar':
      return usar(estado, orden.apunte);
  }
}

export function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo !== 'seguir') return cumplir(estado, accion);
  const orden = queToca(estado);
  if (orden === null) return { estado, sucesos: [{ tipo: 'acabado' }] };
  const { estado: despues, sucesos } = cumplir(estado, orden);
  return {
    estado: estado.consulta === null ? { ...despues, hechas: estado.hechas + 1 } : despues,
    sucesos,
  };
}

const mismos = (unos: readonly unknown[], otros: readonly unknown[]): boolean =>
  unos.length === otros.length && unos.every((uno, lugar) => uno === otros[lugar]);

/** En las dos maneras de guardar, cada entidad tiene lo mismo y con los mismos valores. */
function guardanLoMismo({ entidades, dispersos, tablas }: Estado): boolean {
  return entidades.lista.every(({ indice }) => {
    const fila = filaDe(tablas, indice)?.valores ?? {};
    return TODOS.every((uno) => {
      const lugar = lugarDe(dispersos, uno, indice);
      return (lugar === null ? undefined : dispersos.conjuntos[uno].valores[lugar]) === fila[uno];
    });
  });
}

const dispersaYDensaCuadran = ({ conjuntos }: Dispersos): boolean =>
  TODOS.every((uno) => {
    const { densa, valores, dispersa } = conjuntos[uno];
    return (
      densa.length === valores.length &&
      densa.every((indice, lugar) => dispersa[indice] === lugar) &&
      dispersa.filter((lugar) => lugar !== null).length === densa.length
    );
  });

function elRegistroAcierta({ entidades, tablas }: Estado): boolean {
  const filas = tablas.tablas.reduce((suma, tabla) => suma + tabla.filas.length, 0);
  return (
    filas === entidades.vivas &&
    lasVivas(entidades).every(({ indice }) => filaDe(tablas, indice)?.indice === indice)
  );
}

function elGrupoVaDelante({ dispersos, entidades }: Estado): boolean {
  const { grupo, conjuntos } = dispersos;
  if (grupo === null) return true;
  const [primero = 'posicion', ...otros] = grupo.de;
  const suyas = conjuntos[primero].densa.slice(0, grupo.cuantas);
  return (
    suyas.length ===
      lasVivas(entidades).filter(({ indice }) => tieneTodo(dispersos, grupo.de, indice)).length &&
    suyas.every((indice) => tieneTodo(dispersos, grupo.de, indice)) &&
    otros.every((uno) => mismos(conjuntos[uno].densa.slice(0, grupo.cuantas), suyas))
  );
}

const laConsultaEstaAlDia = ({ tablas: { tablas, consulta } }: Estado): boolean =>
  mismos(
    consulta.encajan,
    tablas.flatMap(({ componentes }, cual) =>
      consulta.de.every((uno) => componentes.includes(uno)) ? [cual] : [],
    ),
  );

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab10/componentes',
  iniciar,
  reducir,
  siguiente: (estado) => (queToca(estado) === null ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    { nombre: 'las dos maneras de guardar tienen lo mismo', seCumple: guardanLoMismo },
    {
      nombre: 'lo que dice el array disperso es donde está cada entidad en el denso',
      seCumple: ({ dispersos }) => dispersaYDensaCuadran(dispersos),
    },
    { nombre: 'el registro dice en qué fila está cada entidad viva', seCumple: elRegistroAcierta },
    {
      nombre: 'las del grupo van delante y en el mismo orden en todos sus conjuntos',
      seCumple: elGrupoVaDelante,
    },
    {
      nombre: 'la consulta guardada tiene todas las tablas que encajan y ninguna más',
      seCumple: laConsultaEstaAlDia,
    },
    {
      nombre: 'un apunte nunca lleva a una entidad distinta de la que se apuntó',
      seCumple: (estado) => estado.apuntes.every((uno) => resolver(estado, uno).destino !== 'otra'),
      exigible: ({ configuracion }) => configuracion.bitsDeGeneracion === 12,
    },
  ],
};

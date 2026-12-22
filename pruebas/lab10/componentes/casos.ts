/**
 * Los casos del contraste y lo que dice de ellos el motor, escrito igual que lo que escriben los programas
 * que usan EnTT y Flecs. Lo usan el guion que graba y la prueba que compara.
 */
import { crearAzar, elegir, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { COMPONENTES } from '#dominio/laboratorios/lab10/componentes/componentes.ts';
import type { Componente } from '#dominio/laboratorios/lab10/componentes/componentes.ts';
import { lugarDe } from '#dominio/laboratorios/lab10/componentes/dispersos.ts';
import { lasVivas, vivaEn } from '#dominio/laboratorios/lab10/componentes/entidades.ts';
import { LIMITES } from '#dominio/laboratorios/lab10/componentes/estado.ts';
import type { Configuracion, Cuenta, Estado, Orden } from '#dominio/laboratorios/lab10/componentes/estado.ts';
import { motor } from '#dominio/laboratorios/lab10/componentes/motor.ts';
import { recorridos } from '#dominio/laboratorios/lab10/componentes/recorridos.ts';
import { sitioDe } from '#dominio/laboratorios/lab10/componentes/tablas.ts';

export type Biblioteca = 'entt' | 'flecs';

export interface Caso {
  readonly configuracion: Configuracion;
  readonly ordenes: readonly Orden[];
}

const CONSULTAS: readonly [readonly Componente[], ...(readonly Componente[])[]] = [
  ['posicion', 'velocidad'],
  ['posicion', 'velocidad', 'veneno'],
  ['vida', 'dibujo'],
  ['velocidad', 'vida', 'dibujo', 'veneno'],
];

const mascaraDe = (componentes: readonly Componente[]): number =>
  componentes.reduce((suma, uno) => suma + 2 ** COMPONENTES.indexOf(uno), 0);
const deMascara = (mascara: number): readonly Componente[] =>
  COMPONENTES.filter((_, bit) => Math.floor(mascara / 2 ** bit) % 2 === 1);

const vacia = (consulta: readonly Componente[], grupo: boolean): Configuracion => ({
  semilla: 1,
  cuantas: 1,
  reparto: 'juego',
  bytesDeDibujo: 16,
  consulta,
  grupo,
  bitsDeGeneracion: 12,
  guion: [],
});

/** El mundo sin nadie: `iniciar` siempre crea alguna entidad, y aquí las crean las órdenes. */
function desdeCero(configuracion: Configuracion): Estado {
  const estado = motor.iniciar(configuracion);
  const { dispersos, tablas } = estado;
  const conjunto = { densa: [], valores: [], dispersa: [] };
  return {
    ...estado,
    escritos: 0,
    entidades: { lista: [], vivas: 0, creadas: 0 },
    dispersos: {
      conjuntos: {
        posicion: conjunto,
        velocidad: conjunto,
        vida: conjunto,
        dibujo: conjunto,
        veneno: conjunto,
      },
      grupo: dispersos.grupo === null ? null : { ...dispersos.grupo, cuantas: 0 },
    },
    tablas: { tablas: [], registro: [], consulta: { ...tablas.consulta, encajan: [] } },
  };
}

/** Una orden que se puede cumplir en ese estado: crear, destruir, poner o quitar. */
function sortearOrden(estado: Estado, azarDeAntes: Azar): { readonly azar: Azar; readonly orden: Orden } {
  let azar = azarDeAntes;
  const hasta = (maximo: number): number => {
    const tirada = tirarEntero(azar, 0, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const vivas = lasVivas(estado.entidades);
  const suerte = hasta(9);
  const cual = vivas[hasta(Math.max(0, vivas.length - 1))]?.indice;
  if (cual === undefined || (suerte < 3 && vivas.length < LIMITES.indices)) {
    const orden: Orden = { tipo: 'crear', componentes: deMascara(hasta(31)) };
    return { azar, orden };
  }
  if (suerte === 3) return { azar, orden: { tipo: 'destruir', indice: cual } };
  const componente = COMPONENTES[hasta(COMPONENTES.length - 1)] ?? 'veneno';
  const loTiene = lugarDe(estado.dispersos, componente, cual) !== null;
  return { azar, orden: { tipo: loTiene ? 'quitar' : 'poner', indice: cual, componente } };
}

/** Casos al azar, siempre los mismos. */
export function sortearCasos(cuantos: number): readonly Caso[] {
  let azar = crearAzar(20_261_222);
  return Array.from({ length: cuantos }, (_, numero): Caso => {
    const consulta = elegir(azar, CONSULTAS);
    const largo = tirarEntero(consulta.azar, 10, 80);
    azar = largo.azar;
    const configuracion = vacia(consulta.valor, numero % 2 === 1);
    const ordenes: Orden[] = [];
    let estado = desdeCero(configuracion);
    while (ordenes.length < largo.valor) {
      const sorteada = sortearOrden(estado, azar);
      azar = sorteada.azar;
      ordenes.push(sorteada.orden);
      estado = motor.reducir(estado, sorteada.orden).estado;
    }
    return { configuracion, ordenes };
  });
}

function escribirOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'poner':
      return `+ ${orden.indice} ${COMPONENTES.indexOf(orden.componente)}`;
    case 'quitar':
      return `- ${orden.indice} ${COMPONENTES.indexOf(orden.componente)}`;
    case 'crear':
      return `n ${mascaraDe(orden.componentes)}`;
    case 'destruir':
      return `d ${orden.indice}`;
    case 'rafaga':
    case 'consultar':
    case 'apuntar':
    case 'usar':
      throw new Error(`«${orden.tipo}» no se les puede dar a las bibliotecas`);
  }
}

/** Un caso como lo leen los programas. */
export const escribirCaso = ({ configuracion: { grupo, consulta }, ordenes }: Caso): string =>
  [`C ${grupo ? 1 : 0} ${mascaraDe(consulta)}`, ...ordenes.map(escribirOrden)]
    .map((una) => `${una}\n`)
    .join('');

const copiado = ({ copias, bytes }: Cuenta): string => `copiado ${copias} ${bytes}\n`;

function comoEnTT(estado: Estado): string {
  const { dispersos, entidades, gasto } = estado;
  const conGeneracion = (indice: number): string =>
    ` ${indice}:${vivaEn(entidades, indice)?.generacion ?? '?'}`;
  const conjuntos = COMPONENTES.map((uno, cual) => {
    const { densa, valores } = dispersos.conjuntos[uno];
    return `${cual}${valores.map((valor) => ` ${valor}`).join('')} |${densa.map(conGeneracion).join('')}\n`;
  });
  const encajan = recorridos(estado).enDispersos.filter(({ encaja }) => encaja);
  return `${conjuntos.join('')}consulta${encajan.map(({ indice }) => conGeneracion(indice)).join('')}\n${copiado(gasto.dispersos)}`;
}

function comoFlecs(estado: Estado): string {
  const { tablas, entidades, gasto } = estado;
  const lineas = Array.from({ length: entidades.lista.length }, (_, indice) => {
    const viva = vivaEn(entidades, indice);
    const sitio = sitioDe(tablas, indice);
    if (viva === undefined || sitio === null) return `${indice} nadie\n`;
    const { valores = {} } = tablas.tablas[sitio.tabla]?.filas[sitio.fila] ?? {};
    const datos = COMPONENTES.flatMap((uno, cual) => {
      const valor = valores[uno];
      return valor === undefined ? [] : [` ${cual}=${valor}`];
    });
    return `${indice}:${viva.generacion} [${datos.join('')} ] ${sitio.fila}\n`;
  });
  const encajan = recorridos(estado).enTablas.map(({ indice }) => ` ${indice}`);
  return `${lineas.join('')}consulta${encajan.join('')}\n${copiado(gasto.tablas)}`;
}

/** Lo que pasa en un caso, según el motor, con el formato de una de las bibliotecas. */
export function contarCaso({ configuracion, ordenes }: Caso, biblioteca: Biblioteca): string {
  const escribir = biblioteca === 'entt' ? comoEnTT : comoFlecs;
  let estado = desdeCero(configuracion);
  const partes = ordenes.map((orden) => {
    estado = motor.reducir(estado, orden).estado;
    return escribir(estado);
  });
  return `${partes.join('')}fin\n`;
}

/** Los tres proxies del capítulo, cada uno delante de lo suyo: cien retratos, una mochila y una tienda lejana. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { CABEN, laMochila } from './mochila.ts';
import type { Mochila } from './mochila.ts';
import { alternativas, iniciar, reducir, siguiente } from './partida.ts';
import type { Accion, Configuracion, Estado, Mundo, Suceso } from './partida.ts';
import { examinar, piezas, todas } from './piezas.ts';
import { enMB, leidos, losRetratos } from './retratos.ts';
import type { Retratos } from './retratos.ts';
import { EL_QUE_REPITE, laTienda, MONEDAS, MS_POR_VIAJE, PRECIO } from './tienda.ts';
import type { Tienda } from './tienda.ts';

export type SucesoContado = Suceso & {
  /** Las piezas que este paso deja distintas. */
  readonly cambian: readonly IdPieza[];
};

function describir(accion: Accion, { mundo }: Estado): string {
  switch (accion.tipo) {
    case 'menu':
      if (accion.que === 'abre') return 'Se abre el menú';
      return accion.que === 'anchos' ? 'Pregunta los anchos' : `Dibuja el ${accion.que}`;
    case 'hilo': {
      const hilo = mundo.clase === 'mochila' ? mundo.hilos[accion.cual] : undefined;
      const que = { fuera: 'llama', dentro: 'usa la mochila', hecho: 'acaba la llamada' } as const;
      return `El hilo ${accion.cual + 1} ${que[hilo?.fase ?? 'fuera']}`;
    }
    case 'manda':
      return mundo.clase === 'tienda' && mundo.quienLlama === EL_QUE_REPITE
        ? 'El proxy repite la llamada'
        : 'El juego llama';
    case 'vuelve':
      return accion.llega ? 'Llega la respuesta' : 'La respuesta se pierde';
  }
}

const motor: Motor<Configuracion, Estado, Accion, SucesoContado> = {
  id: 'ins-tipos-de-proxy',
  iniciar,
  reducir: (antes, accion) => {
    const { estado, sucesos } = reducir(antes, accion);
    const cambian = todas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
    return { estado, sucesos: sucesos.map((suceso) => ({ ...suceso, cambian })) };
  },
  siguiente,
  alternativas,
  describir,
  narrar: ({ texto, cambian }) => ({ texto, piezas: cambian }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'solo está dentro el que tiene el cerrojo',
      seCumple: ({ mundo }) =>
        mundo.clase !== 'mochila' ||
        mundo.hilos.every(({ fase }, cual) => (fase === 'fuera') !== (mundo.cerrojo === cual)),
    },
    {
      nombre: 'en la mochila no hay más de las que caben',
      seCumple: ({ mundo }) => mundo.clase !== 'mochila' || mundo.cosas.length <= CABEN,
      exigible: ({ mundo }) => mundo.clase !== 'mochila' || mundo.deUnaVez,
    },
    {
      nombre: 'una compra se cobra una vez',
      seCumple: ({ mundo }) => mundo.clase !== 'tienda' || mundo.compras <= 1,
      exigible: ({ mundo }) => mundo.clase !== 'tienda' || mundo.que !== 'compra' || mundo.pensadaParaEsto,
    },
  ],
};

/** El final de una escena, que siempre es del mundo con el que empezó. */
const retratosDe = ({ mundo }: Estado): Retratos =>
  mundo.clase === 'retratos' ? mundo : losRetratos(true, []);
const mochilaDe = ({ mundo }: Estado): Mochila => (mundo.clase === 'mochila' ? mundo : laMochila(true));
const tiendaDe = ({ mundo }: Estado): Tienda => (mundo.clase === 'tienda' ? mundo : laTienda('compra', true));

/** Lo que puede haber detrás en la última escena, con el problema y sin él. */
export const DETRAS = ['compra', 'catalogo', 'mochila', 'retratos'] as const;
export type Detras = (typeof DETRAS)[number];
export function elMundo(detras: Detras, arreglado: boolean): Mundo {
  switch (detras) {
    case 'compra':
      return laTienda('compra', arreglado, { sePierden: [1, 2] });
    case 'catalogo':
      return laTienda('catalogo', arreglado, { sePierden: [2] });
    case 'mochila':
      return laMochila(arreglado, arreglado ? [] : LOS_DOS_MIRAN);
    case 'retratos':
      return losRetratos(arreglado, ['abre', 'anchos', 0, 1, 0, 2, 3, 1]);
  }
}

const DEL_MENU = ['abre', 'anchos', 0, 1, 2, 0] as const;
/** El primero mira y abre, el segundo mira y abre, y los dos han visto una. */
const LOS_DOS_MIRAN = [0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1] as const;

export const mesaDeLosProxies: Mesa<Configuracion, Estado, Accion, SucesoContado> = {
  ficha: {
    id: 'ins-tipos-de-proxy',
    titulo: '¿Hasta dónde llega cada llamada?',
    resumen:
      'Quien llama usa las mismas funciones que si el proxy no estuviera. El proxy contesta él, espera, cierra un cerrojo o manda la llamada a otro ordenador.',
    representa: [
      'Los tres proxies del capítulo, con lo que se lee del disco, las llamadas al cerrojo y los viajes que salen en sus programas.',
      'Entre mirar y meter el cerrojo se abre, y puede entrar otro hilo.',
      'Si se pierde una respuesta, lo que pidió esa llamada ya está hecho.',
    ],
    omite: [
      'La tienda contesta siempre a la primera. Solo se pierden respuestas, y nunca la llamada.',
      'Un hilo que espera el cerrojo se duerme, y despertarlo cuesta. Aquí solo se ve que espera.',
      'Una frase con dos flechas cierra dos veces antes de abrir, y con un cerrojo de verdad el hilo se espera a sí mismo.',
    ],
    fuentes: [
      {
        recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
        lugar: '«Surrogate», p. 14',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cuando-hace-falta',
      titulo: 'Cien retratos y tres que se ven',
      invitacion:
        'Al abrir el menú hacen falta los cien, pero solo se dibujan los de arriba. En las dos historias el menú llama a lo mismo.',
      configuracion: { mundo: losRetratos(false, DEL_MENU) },
      horizonte: 6,
      fotogramas: [0, 1, 3, 6],
      comparar: {
        rotulos: ['Retratos de verdad', 'Con proxies'],
        configuracion: { mundo: losRetratos(true, DEL_MENU) },
      },
      prediccion: {
        pregunta: '¿Cuánto se ha leído del disco con proxies cuando ya se han visto tres?',
        opciones: ['Lo de los cien', 'Lo de tres', 'Nada'],
        segun: 'las-dos-historias',
        correcta: ([, { estado }]) => {
          const cuantos = retratosDe(estado).cargados.length;
          if (cuantos === 0) return 2;
          return cuantos === 3 ? 1 : 0;
        },
        explicacion: ([{ estado: deVerdad }, { estado: conProxy }]) =>
          `Son ${enMB(leidos(retratosDe(conProxy)))}, contra ${enMB(leidos(retratosDe(deVerdad)))} al crear los de verdad. Preguntar el ancho no carga nada, y dibujar otra vez el primero tampoco.`,
      },
    },
    {
      id: 'con-un-cerrojo',
      titulo: 'Dos hilos y un hueco',
      invitacion:
        'En la mochila caben dos cosas y ya hay una. Los dos hilos quieren meter otra si cabe. Mira qué ha visto cada uno cuando la mete.',
      configuracion: { mundo: laMochila(false, LOS_DOS_MIRAN) },
      horizonte: 12,
      fotogramas: [0, 3, 6, 12],
      comparar: {
        rotulos: ['Mira, y después mete', 'Todo en una llamada'],
        configuracion: { mundo: laMochila(true) },
      },
      prediccion: {
        pregunta: '¿Cuántas cosas acaba habiendo en la mochila si cada llamada va con el cerrojo cerrado?',
        opciones: ['Dos en las dos historias', 'Tres si se mira y después se mete', 'Tres en las dos'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: sueltas }, { estado: junta }]) => {
          if (mochilaDe(sueltas).cosas.length <= CABEN) return 0;
          return mochilaDe(junta).cosas.length <= CABEN ? 1 : 2;
        },
        explicacion: ([{ estado: sueltas }, { estado: junta }]) =>
          `Acaba con ${mochilaDe(sueltas).cosas.length}. Cada llamada está protegida, pero entre mirar y meter se abre el cerrojo, y los dos han visto una. Con una función que lo hace todo de una vez son ${mochilaDe(junta).cosas.length}.`,
      },
    },
    {
      id: 'en-otro-ordenador',
      titulo: 'Cinco precios al otro lado de la red',
      invitacion:
        'La función que enseña los precios los pide de uno en uno, como cuando la tienda estaba en su ordenador. Ahora cada llamada es un viaje.',
      configuracion: { mundo: laTienda('catalogo', false) },
      horizonte: 12,
      fotogramas: [0, 2, 7, 12],
      comparar: {
        rotulos: ['De uno en uno', 'Todos juntos'],
        configuracion: { mundo: laTienda('catalogo', true) },
      },
      prediccion: {
        pregunta: '¿Cuántos viajes se hacen pidiéndolos de uno en uno?',
        opciones: ['Uno', 'Cinco', 'Seis'],
        segun: 'las-dos-historias',
        correcta: ([{ estado }]) => Math.max(0, [1, 5, 6].indexOf(tiendaDe(estado).viajes)),
        explicacion: ([{ estado: sueltos }, { estado: juntos }]) => {
          const { viajes, precios } = tiendaDe(sueltos);
          return `Son ${viajes}, uno para saber cuántos hay y ${precios} para los precios. A ${MS_POR_VIAJE} ms cada uno son ${viajes * MS_POR_VIAJE}, y pidiéndolos juntos ${tiendaDe(juntos).viajes * MS_POR_VIAJE}. Con los doscientos del capítulo se tardan seis segundos.`;
        },
      },
    },
    {
      id: 'se-pierde-la-respuesta',
      titulo: 'Una poción y una respuesta que se pierde',
      invitacion:
        'El juego compra una vez, y la primera respuesta no llega. El proxy hace lo que haría cualquiera y vuelve a intentarlo. Mira las monedas.',
      configuracion: { mundo: laTienda('compra', false, { sePierden: [1] }) },
      horizonte: 6,
      fotogramas: [0, 1, 2, 4],
      comparar: {
        rotulos: ['Compra', 'Compra con recibo'],
        configuracion: { mundo: laTienda('compra', true, { sePierden: [1] }) },
      },
      prediccion: {
        pregunta: `¿Cuántas monedas quedan sin recibo si había ${MONEDAS} y la poción cuesta ${PRECIO}?`,
        opciones: [String(MONEDAS), String(MONEDAS - PRECIO), String(MONEDAS - 2 * PRECIO)],
        segun: 'las-dos-historias',
        correcta: ([{ estado }]) => Math.min(2, tiendaDe(estado).compras),
        explicacion: ([{ estado: sin }, { estado: con }]) =>
          `Quedan ${tiendaDe(sin).monedas}, aunque el juego ha comprado una vez. La primera llamada también se había cobrado, y lo que se perdió fue la respuesta. Con un recibo la tienda ve que es la misma compra, y quedan ${tiendaDe(con).monedas}.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Lo que tú decidas',
      invitacion:
        'Elige qué hay detrás del proxy. En la tienda puedes perder la respuesta que quieras, en la mochila decides qué hilo sigue, y en el menú, qué retrato se dibuja.',
      configuracion: { mundo: elMundo('compra', false) },
      horizonte: 40,
      fotogramas: [0, 2, 5],
    },
  ],
};

export default registrar(mesaDeLosProxies);

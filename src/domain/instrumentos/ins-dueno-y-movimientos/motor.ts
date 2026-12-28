/** Un programa de Rust que se ejecuta línea a línea, para ver de quién es cada valor y dónde se destruye. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { analizar } from '#dominio/laboratorios/lab07/prestamos/analisis.ts';
import { explicarFallo } from '#dominio/laboratorios/lab07/prestamos/explicar.ts';
import { leerPrograma } from '#dominio/laboratorios/lab07/prestamos/leer.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { ejecutar } from './ejecutar.ts';
import type { Ejecucion, Hecho } from './ejecutar.ts';
import { cuantosPasos, pasoActual, porQueSePara } from './estado.ts';
import type { Estado, Fallo } from './estado.ts';
import { examinar, idDeValor, idsDe, idsDeTodo, laVariable, variablesDe } from './piezas.ts';

import { cambiar } from './programa.ts';
import type { Cambio } from './programa.ts';
import { decirElCambio, decirElHecho, decirLoQueHay } from './textos.ts';

export interface Configuracion {
  readonly codigo: string;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'desde-el-principio' }
  | { readonly tipo: 'cambia'; readonly cambio: Cambio };

interface ConPiezas {
  /** Las que este suceso ha dejado distintas. */
  readonly piezas: readonly IdPieza[];
}
export type Suceso =
  | ({ readonly tipo: 'hecho'; readonly hecho: Hecho; readonly linea: number } & ConPiezas)
  | ({ readonly tipo: 'no-pasa'; readonly texto: string } & ConPiezas)
  | ({ readonly tipo: 'otro-programa'; readonly hecho: string; readonly queda: string } & ConPiezas)
  | ({ readonly tipo: 'vuelve' } & ConPiezas)
  | { readonly tipo: 'no-se-puede'; readonly texto: string };

const SIN_PASOS: Ejecucion = { pasos: [], final: 'bien', linea: 1 };

function leer(codigo: string): Omit<Estado, 'dados'> {
  const programa = leerPrograma(codigo);
  const analisis = analizar(codigo, 'usos');
  const noSeLee = 'porque' in programa ? programa : analisis.noSeEntiende;
  if ('porque' in programa || noSeLee !== null)
    return { codigo, funciones: [], ejecucion: SIN_PASOS, fallos: [], noSeLee };
  const fallos = analisis.fallos.map((uno): Fallo => ({
    codigo: uno.codigo,
    linea: uno.linea,
    porque: explicarFallo(uno, analisis.bandas.find(({ id }) => id === uno.banda) ?? null),
  }));
  // Si lo que falla es la vuelta siguiente, la primera se puede seguir.
  const noPasar = analisis.fallos.filter(({ mudado }) => mudado !== 'en-otra-vuelta');
  return {
    codigo,
    funciones: programa.funciones,
    ejecucion: ejecutar(programa, new Set(noPasar.map(({ linea }) => linea))),
    fallos,
    noSeLee: null,
  };
}

/** Las piezas que un paso ha dejado distintas, con las que ya no existen. */
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...idsDeTodo(ahora), ...idsDeTodo(antes)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

/** De qué piezas habla un hecho. Las que cambian sin que se las nombre se añaden al último. */
function deQuienes(hecho: Hecho, antes: Estado, estado: Estado): readonly IdPieza[] {
  const variable = (nombre: string | null): readonly IdPieza[] => {
    const suya = laVariable(estado, nombre);
    return suya === null ? [] : [suya];
  };
  switch (hecho.que) {
    case 'tiene':
      return [...variable(hecho.variable), ...idDeValor(hecho.valor)];
    case 'mueve':
    case 'copia':
    case 'clona':
      return [...variable(hecho.de), ...variable(hecho.a), ...idDeValor(hecho.valor)];
    case 'entra':
      return hecho.lleva.flatMap(({ valor, a }) => [...variable(a), ...idDeValor(valor)]);
    case 'devuelve':
      return [...variable(hecho.de), ...idDeValor(hecho.valor)];
    case 'destruye': {
      // En una llave se destruye la última que se declaró, que ya no está entre las de ahora.
      const suya = laVariable(antes, hecho.de);
      return [...(suya === null ? [] : [suya]), ...idDeValor(hecho.valor)];
    }

    case 'mira':
      return hecho.nombres.flatMap(variable);
    case 'cambia':
    case 'declara':
      return variable(hecho.variable);
    case 'decide':
    case 'cierra':
    case 'se-para':
      return [];
  }
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  if (estado.dados >= cuantosPasos(estado))
    return {
      estado,
      sucesos: [
        {
          tipo: 'no-se-puede',
          texto:
            estado.noSeLee === null
              ? 'El programa ya ha acabado.'
              : `La línea ${String(estado.noSeLee.linea)} no se entiende: ${estado.noSeLee.porque}.`,
        },
      ],
    };
  const siguiente = { ...estado, dados: estado.dados + 1 };
  const piezas = cambiadas(estado, siguiente);
  const paso = pasoActual(siguiente);
  if (paso === null)
    return { estado: siguiente, sucesos: [{ tipo: 'no-pasa', texto: decirLoQueHay(siguiente), piezas }] };

  const sucesos = paso.hechos.map((hecho, cual): Suceso => {
    const suyas = deQuienes(hecho, estado, siguiente);

    const resto = cual === paso.hechos.length - 1 ? piezas : [];
    return { tipo: 'hecho', hecho, linea: paso.linea, piezas: [...new Set([...suyas, ...resto])] };
  });
  return { estado: siguiente, sucesos };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-dueno-y-movimientos',
  iniciar: ({ codigo }) => ({ ...leer(codigo), dados: 0 }),
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'desde-el-principio': {
        if (estado.dados === 0)
          return { estado, sucesos: [{ tipo: 'no-se-puede', texto: 'Ya se está al principio.' }] };
        const vuelto = { ...estado, dados: 0 };
        return { estado: vuelto, sucesos: [{ tipo: 'vuelve', piezas: cambiadas(estado, vuelto) }] };
      }
      case 'cambia': {
        const codigo = cambiar(estado.codigo, accion.cambio);
        if (codigo === null)
          return {
            estado,
            sucesos: [
              {
                tipo: 'no-se-puede',
                texto: `A la línea ${String(accion.cambio.linea)} no se le puede hacer eso.`,
              },
            ],
          };
        // Lo que se quiere ver es en qué acaba, así que se ejecuta entero.
        const leido = leer(codigo);
        const cambiado = { ...leido, dados: cuantosPasos(leido) };
        return {
          estado: cambiado,
          sucesos: [
            {
              tipo: 'otro-programa',
              hecho: decirElCambio(accion.cambio, estado.codigo),
              queda: decirLoQueHay(cambiado),
              piezas: cambiadas(estado, cambiado),
            },
          ],
        };
      }
    }
  },
  siguiente: (estado) => (estado.dados < cuantosPasos(estado) ? { tipo: 'sigue' } : null),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue': {
        const { linea } = estado.ejecucion.pasos[estado.dados] ?? porQueSePara(estado);
        return estado.dados >= cuantosPasos(estado)
          ? 'El programa ha acabado'
          : `Ejecuta la línea ${String(linea)}`;
      }
      case 'desde-el-principio':
        return 'Vuelve al principio';
      case 'cambia':
        return decirElCambio(accion.cambio, estado.codigo);
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'hecho':
        return { texto: decirElHecho(suceso.hecho), piezas: suceso.piezas };
      case 'no-pasa':
        return { texto: suceso.texto, piezas: suceso.piezas };
      case 'otro-programa':
        return { texto: `${suceso.hecho}. ${suceso.queda}`, piezas: suceso.piezas };
      case 'vuelve':
        return {
          texto: 'El programa vuelve a la primera línea, y todavía no hay ningún valor.',
          piezas: suceso.piezas,
        };
      case 'no-se-puede':
        return { texto: suceso.texto };
    }
  },
  piezas: idsDe,
  examinar,
  invariantes: [
    {
      nombre: 'cada valor tiene un solo dueño',
      seCumple: (estado) => {
        const duenos = idsDeTodo(estado).filter((id) => id.startsWith('variable-'));
        const suyos = duenos.flatMap(
          (id) =>
            examinar(estado, id)?.relaciones.flatMap(({ tipo, hacia }) =>
              tipo === 'posee' ? [hacia] : [],
            ) ?? [],
        );
        return new Set(suyos).size === suyos.length;
      },
    },
    {
      nombre: 'un valor se destruye una vez como mucho',
      seCumple: ({ ejecucion: { pasos }, dados }) => {
        const destruidos = pasos
          .slice(0, dados)
          .flatMap(({ hechos }) => hechos)
          .flatMap((hecho) => (hecho.que === 'destruye' ? [hecho.valor.id] : []));
        return new Set(destruidos).size === destruidos.length;
      },
    },
    {
      nombre: 'al acabar un programa que compila no queda ningún valor sin destruir',
      exigible: (estado) =>
        estado.fallos.length === 0 && estado.noSeLee === null && estado.dados === cuantosPasos(estado),
      seCumple: (estado) =>
        estado.ejecucion.final === 'sin-acabar' ||
        variablesDe(estado).every(({ tiene }) => tiene?.id == null),
    },
  ],
};

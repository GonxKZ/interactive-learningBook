/** Las operaciones de la mesa, planeadas enteras sobre la secuencia tal como está. */
import { aplicarGrabados, crearGrabadora, ensayar } from '../comun/grabadora.ts';
import type { Hecho, Paso, Resultado } from './hechos.ts';
import * as lista from './lista.ts';
import {
  DATO,
  DEL_NODO,
  DEL_VECTOR,
  ELEMENTOS_COMO_MUCHO,
  VALOR_COMO_MUCHO,
  cuantosHay,
  direccionesDe,
  nuevaSecuencia,
} from './modelo.ts';
import type {
  Cabecera,
  EstadoDeSecuencia,
  Forma,
  GrabadoraDeSecuencia,
  Operacion,
  Puntero,
} from './modelo.ts';
import * as vector from './vector.ts';

type G = GrabadoraDeSecuencia<Hecho>;

export interface Plan {
  readonly pasos: readonly Paso[];
  readonly resultado: Resultado;
}

/** La secuencia con la que empieza una escena. La montan las mismas operaciones que se ven después. */
export function montar(forma: Forma): EstadoDeSecuencia {
  const { estrategia, reserva, inicial } = forma;
  const montada = ensayar<Hecho, Cabecera, EstadoDeSecuencia>(nuevaSecuencia(forma), (g) => {
    if (estrategia === 'lista') {
      lista.crearLista(g, forma);
      return;
    }
    vector.vectorVacio(g);
    if (reserva > 0) vector.reservarCasillas(g, forma, reserva);
    for (const valor of inicial) vector.anadir(g, forma, valor);
  });
  return montada;
}

export type Motivo =
  | 'valor-raro'
  | 'cuantos-raros'
  | 'no-caben-mas'
  | 'no-hay-esa-posicion'
  | 'sin-puntero'
  | 'puntero-perdido'
  | 'puntero-corrido';

const valeComoNumero = (valor: number): boolean =>
  Number.isInteger(valor) && Math.abs(valor) <= VALOR_COMO_MUCHO;
const estaEntre = (numero: number, minimo: number, maximo: number): boolean =>
  Number.isInteger(numero) && numero >= minimo && numero <= maximo;

function motivoDelPuntero(puntero: Puntero | null, valeCorrido: boolean): Motivo | null {
  if (puntero === null) return 'sin-puntero';
  if (puntero.suerte === 'perdido') return 'puntero-perdido';
  return puntero.suerte === 'corrido' && !valeCorrido ? 'puntero-corrido' : null;
}

export function motivoParaNoHacer(estado: EstadoDeSecuencia, operacion: Operacion): Motivo | null {
  const n = cuantosHay(estado);
  const { puntero } = estado.cabecera;
  switch (operacion.tipo) {
    case 'anadir': {
      const { valor, cuantos } = operacion;
      if (!estaEntre(cuantos, 1, ELEMENTOS_COMO_MUCHO)) return 'cuantos-raros';
      if (!valeComoNumero(valor) || !valeComoNumero(valor + cuantos - 1)) return 'valor-raro';
      return n + cuantos > ELEMENTOS_COMO_MUCHO ? 'no-caben-mas' : null;
    }
    case 'meter':
    case 'meter-aqui': {
      if (!valeComoNumero(operacion.valor)) return 'valor-raro';
      if (n >= ELEMENTOS_COMO_MUCHO) return 'no-caben-mas';
      if (operacion.tipo === 'meter-aqui') return motivoDelPuntero(puntero, false);
      return estaEntre(operacion.posicion, 0, n) ? null : 'no-hay-esa-posicion';
    }
    case 'quitar':
    case 'apuntar':
      return estaEntre(operacion.posicion, 0, n - 1) ? null : 'no-hay-esa-posicion';
    case 'recorrer':
      return null;
    case 'seguir':
      return motivoDelPuntero(puntero, true);
  }
}

/** Guarda la dirección de un número. */
function apuntar(g: G, direccion: number, posicion: number): Resultado {
  const valor = g.mirar(direccion);
  const { puntero } = g.cabecera();
  const yaEstaba =
    puntero !== null &&
    puntero.direccion === direccion &&
    puntero.valor === valor &&
    puntero.suerte === 'vale';
  g.ponerCabecera({ puntero: { direccion, valor, suerte: 'vale' }, va: null });
  g.paso({ tipo: 'apunta', direccion, posicion, valor, yaEstaba });
  return { tipo: 'apuntado', valor };
}

/** Mete un número delante del apuntado. En la lista el puntero sigue valiendo; en el vector hay que rehacerlo. */
function meterAqui(
  g: G,
  { forma }: EstadoDeSecuencia,
  { direccion, valor: suyo }: Puntero,
  posicion: number,
  valor: number,
): number {
  if (forma.estrategia === 'lista') {
    lista.meterDelante(g, forma, direccion - DEL_NODO.valor, valor);
    return 0;
  }
  const movidos = vector.meter(g, forma, posicion, valor, true);
  const ahora = g.mirar(DEL_VECTOR.inicio) + (posicion + 1) * DATO;
  g.ponerCabecera({ puntero: { direccion: ahora, valor: suyo, suerte: 'vale' } });
  g.paso({ tipo: 'rehace-puntero', direccion: ahora, posicion: posicion + 1, valor: suyo });
  return movidos;
}

function hacer(g: G, estado: EstadoDeSecuencia, operacion: Operacion): Resultado {
  const { forma } = estado;
  const enLista = forma.estrategia === 'lista';
  const n = cuantosHay(estado);
  // La suma de la vez anterior se queda a la vista hasta que haya otra o se haga otra cosa.
  if (operacion.tipo !== 'recorrer') g.ponerCabecera({ lleva: null });
  switch (operacion.tipo) {
    case 'anadir': {
      const { valor, cuantos } = operacion;
      const total = n + cuantos;
      if (enLista) {
        if (cuantos === 1) lista.anadir(g, forma, valor);
        else lista.anadirSeguidos(g, forma, valor, cuantos);
        return { tipo: 'anadido', n: total, copias: 0, mudanzas: 0 };
      }
      if (cuantos > 1)
        return { tipo: 'anadido', n: total, ...vector.anadirSeguidos(g, forma, valor, cuantos) };
      const copias = vector.anadir(g, forma, valor);
      return { tipo: 'anadido', n: total, copias, mudanzas: copias === 0 ? 0 : 1 };
    }
    case 'meter': {
      const { valor, posicion } = operacion;
      if (enLista) {
        lista.meterDelante(g, forma, lista.irA(g, posicion), valor);
        return { tipo: 'metido', n: n + 1, movidos: 0, pasados: posicion };
      }
      return { tipo: 'metido', n: n + 1, movidos: vector.meter(g, forma, posicion, valor), pasados: 0 };
    }
    case 'meter-aqui': {
      const { puntero } = estado.cabecera;
      if (puntero === null) throw new Error('No hay ningún puntero guardado.');
      const posicion = direccionesDe(estado).indexOf(puntero.direccion);
      const movidos = meterAqui(g, estado, puntero, posicion, operacion.valor);
      return { tipo: 'metido', n: n + 1, movidos, pasados: 0 };
    }
    case 'quitar': {
      const { posicion } = operacion;
      const valor = g.mirar(direccionesDe(estado)[posicion] ?? 0);
      if (enLista) {
        lista.quitar(g, forma, posicion);
        return { tipo: 'quitado', valor, movidos: 0, pasados: posicion };
      }
      return { tipo: 'quitado', valor, movidos: vector.quitar(g, posicion), pasados: 0 };
    }
    case 'recorrer':
      return { tipo: 'suma', valor: enLista ? lista.recorrer(g) : vector.recorrer(g) };
    case 'apuntar': {
      const { posicion } = operacion;
      const direccion = enLista
        ? lista.irA(g, posicion) + DEL_NODO.valor
        : vector.direccionDeCasilla(g, posicion);
      return apuntar(g, direccion, posicion);
    }
    case 'seguir': {
      const { puntero } = estado.cabecera;
      if (puntero === null) throw new Error('No hay ningún puntero guardado.');
      const lee = g.leer(puntero.direccion, DATO);
      const donde = direccionesDe(estado).indexOf(puntero.direccion);
      g.paso({ tipo: 'sigue', puntero, lee, posicion: donde === -1 ? null : donde });
      return { tipo: 'leido', valor: lee, apuntado: puntero.valor };
    }
  }
}

export function planear(estado: EstadoDeSecuencia, operacion: Operacion): Plan {
  const g = crearGrabadora<Hecho, Cabecera>(estado);
  const resultado = hacer(g, estado, operacion);
  return { pasos: g.pasos(), resultado };
}

export const aplicarPaso = (estado: EstadoDeSecuencia, paso: Paso): EstadoDeSecuencia =>
  aplicarGrabados(estado, [paso]);

export const aplicarPlan = (estado: EstadoDeSecuencia, { pasos }: Plan): EstadoDeSecuencia =>
  aplicarGrabados(estado, pasos);

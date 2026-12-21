/**
 * Implementaciones puras de los predictores de saltos de la mesa `prediccion`:
 * estático (siempre tomado, no tomado y BTFNT), un bit, dos bits saturados (Smith 1981),
 * historia global (gshare), TAGE reducido con tablas etiquetadas (Seznec y Michaud 2006)
 * y pila de direcciones de retorno (RAS).
 */
import type {
  ConfiguracionDePrediccion,
  EntradaBtb,
  EntradaTage,
  EstadoInternoPredictor,
  EventoDeSalto,
  TablaTage,
} from './tipos.ts';

export const LONGITUDES_TAGE_DEFECTO: readonly number[] = [2, 4, 8, 16];

export function potenciaDeDos(valor: number): number {
  const acotado = Math.min(Math.max(Math.floor(valor), 4), 1024);
  let p = 4;
  while (p * 2 <= acotado) p *= 2;
  return p;
}

function log2Potencia(potencia: number): number {
  let bits = 0;
  let v = potencia;
  while (v > 1) {
    v >>>= 1;
    bits += 1;
  }
  return bits;
}

/** Pliega por XOR los `longitud` bits bajos de `historia` en un entero de `ancho` bits. */
export function plegarHistoria(historia: number, longitud: number, ancho: number): number {
  const mascaraAncho = (1 << ancho) - 1;
  let plegado = 0;
  let restante = longitud;
  let h = historia >>> 0;
  while (restante > 0) {
    const trozo = Math.min(ancho, restante);
    const mascaraTrozo = (1 << trozo) - 1;
    plegado ^= h & mascaraTrozo;
    h >>>= trozo;
    restante -= trozo;
  }
  return plegado & mascaraAncho;
}

export function indiceTage(pc: number, historia: number, longitud: number, tamano: number): number {
  const bits = log2Potencia(tamano);
  const pcPalabra = pc >>> 2;
  return (pcPalabra ^ plegarHistoria(historia, longitud, bits)) & (tamano - 1);
}

export function etiquetaTage(pc: number, historia: number, longitud: number): number {
  const pcPalabra = pc >>> 2;
  return (pcPalabra ^ plegarHistoria(historia, longitud, 8) ^ (plegarHistoria(historia, longitud, 7) << 1)) & 0xff;
}

export function crearEstadoPredictor(config: ConfiguracionDePrediccion): EstadoInternoPredictor {
  const tamano = potenciaDeDos(config.tamanoTabla);
  const inicialBase = config.predictor === 'un-bit' ? 0 : 1; // 1 = débilmente no tomado en 2 bits
  const tablaBase = Array.from({ length: tamano }, () => inicialBase);
  const longitudes = config.longitudesTage ?? LONGITUDES_TAGE_DEFECTO;
  const tablasTage: TablaTage[] =
    config.predictor === 'tage'
      ? longitudes.map((longitudHistoria) => ({
          longitudHistoria,
          entradas: Array.from(
            { length: tamano },
            (): EntradaTage => ({ valida: false, etiqueta: 0, contador: 3, util: 0 }),
          ),
        }))
      : [];
  return {
    tablaBase,
    historiaGlobal: 0,
    tablasTage,
    ras: [],
    btb: [],
  };
}

export interface ResultadoEvaluacion {
  readonly estado: EstadoInternoPredictor;
  readonly prediccionTomada: boolean;
  readonly destinoPredicho: number;
  readonly acerto: boolean;
  readonly fuenteDecision: string;
  readonly indiceUsado: number;
  readonly proveedorTage: number;
  readonly alternativaTage: number;
}

function actualizarBtb(btb: readonly EntradaBtb[], pc: number, destino: number): readonly EntradaBtb[] {
  const existe = btb.some((e) => e.pc === pc);
  if (existe) return btb.map((e) => (e.pc === pc ? { pc, destino } : e));
  return [...btb, { pc, destino }].slice(-32);
}

function reemplazarNumero(lista: readonly number[], indice: number, valor: number): readonly number[] {
  return lista.map((anterior, pos) => (pos === indice ? valor : anterior));
}

function reemplazarEntradaTage(
  tablas: readonly TablaTage[],
  indiceTabla: number,
  indiceEntrada: number,
  nueva: EntradaTage,
): readonly TablaTage[] {
  return tablas.map((tabla, pos) =>
    pos === indiceTabla
      ? {
          ...tabla,
          entradas: tabla.entradas.map((ent, idx) => (idx === indiceEntrada ? nueva : ent)),
        }
      : tabla,
  );
}

/** Evalúa un único salto (condicional, llamada o retorno) y devuelve el nuevo estado del predictor. */
export function evaluarSalto(
  interno: EstadoInternoPredictor,
  config: ConfiguracionDePrediccion,
  evento: EventoDeSalto,
): ResultadoEvaluacion {
  if (evento.tipo === 'llamada') {
    const retornoEsperado = (evento.pc + 4) >>> 0;
    const limiteRas = Math.max(config.tamanoRas, 0);
    const nuevaRas =
      limiteRas === 0
        ? []
        : interno.ras.length >= limiteRas
          ? [...interno.ras.slice(interno.ras.length - limiteRas + 1), retornoEsperado]
          : [...interno.ras, retornoEsperado];
    return {
      estado: {
        ...interno,
        ras: nuevaRas,
        btb: actualizarBtb(interno.btb, evento.pc, evento.destino),
      },
      prediccionTomada: true,
      destinoPredicho: evento.destino,
      acerto: true,
      fuenteDecision: config.usarRas ? 'Llamada apilada en la RAS' : 'Salto directo de llamada',
      indiceUsado: -1,
      proveedorTage: -1,
      alternativaTage: -1,
    };
  }

  if (evento.tipo === 'retorno') {
    const btbActual = actualizarBtb(interno.btb, evento.pc, evento.destino);
    if (config.usarRas) {
      const cima = interno.ras.at(-1);
      if (cima !== undefined) {
        const nuevaRas = interno.ras.slice(0, -1);
        return {
          estado: { ...interno, ras: nuevaRas, btb: btbActual },
          prediccionTomada: true,
          destinoPredicho: cima,
          acerto: cima === evento.destino,
          fuenteDecision: 'Pila de retornos (RAS)',
          indiceUsado: -1,
          proveedorTage: -1,
          alternativaTage: -1,
        };
      }
      const fallback = interno.btb.find((e) => e.pc === evento.pc)?.destino ?? (evento.pc + 4) >>> 0;
      return {
        estado: { ...interno, btb: btbActual },
        prediccionTomada: true,
        destinoPredicho: fallback,
        acerto: fallback === evento.destino,
        fuenteDecision: 'RAS vacía (respaldo BTB)',
        indiceUsado: -1,
        proveedorTage: -1,
        alternativaTage: -1,
      };
    }
    const enBtb = interno.btb.find((e) => e.pc === evento.pc)?.destino ?? (evento.pc + 4) >>> 0;
    return {
      estado: { ...interno, btb: btbActual },
      prediccionTomada: true,
      destinoPredicho: enBtb,
      acerto: enBtb === evento.destino,
      fuenteDecision: 'BTB (último destino visto)',
      indiceUsado: -1,
      proveedorTage: -1,
      alternativaTage: -1,
    };
  }

  // Salto condicional
  const tamano = interno.tablaBase.length;
  const mascaraTabla = tamano - 1;
  const pcPalabra = evento.pc >>> 2;
  const destinoPredichoSi = (tomado: boolean): number => (tomado ? evento.destino : (evento.pc + 4) >>> 0);

  switch (config.predictor) {
    case 'estatico-tomado':
      return {
        estado: interno,
        prediccionTomada: true,
        destinoPredicho: destinoPredichoSi(true),
        acerto: evento.tomado,
        fuenteDecision: 'Regla fija (siempre tomado)',
        indiceUsado: -1,
        proveedorTage: -1,
        alternativaTage: -1,
      };
    case 'estatico-no-tomado':
      return {
        estado: interno,
        prediccionTomada: false,
        destinoPredicho: destinoPredichoSi(false),
        acerto: !evento.tomado,
        fuenteDecision: 'Regla fija (nunca tomado)',
        indiceUsado: -1,
        proveedorTage: -1,
        alternativaTage: -1,
      };
    case 'btfnt': {
      const haciaAtras = evento.destino < evento.pc;
      return {
        estado: interno,
        prediccionTomada: haciaAtras,
        destinoPredicho: destinoPredichoSi(haciaAtras),
        acerto: haciaAtras === evento.tomado,
        fuenteDecision: haciaAtras ? 'BTFNT (hacia atrás: tomado)' : 'BTFNT (hacia delante: no tomado)',
        indiceUsado: -1,
        proveedorTage: -1,
        alternativaTage: -1,
      };
    }
    case 'un-bit': {
      const idx = pcPalabra & mascaraTabla;
      const actual = interno.tablaBase[idx] ?? 0;
      const prediccion = actual === 1;
      const nuevo = evento.tomado ? 1 : 0;
      return {
        estado: { ...interno, tablaBase: reemplazarNumero(interno.tablaBase, idx, nuevo) },
        prediccionTomada: prediccion,
        destinoPredicho: destinoPredichoSi(prediccion),
        acerto: prediccion === evento.tomado,
        fuenteDecision: `Tabla de un bit, entrada ${String(idx)}`,
        indiceUsado: idx,
        proveedorTage: -1,
        alternativaTage: -1,
      };
    }
    case 'dos-bits': {
      const idx = pcPalabra & mascaraTabla;
      const actual = interno.tablaBase[idx] ?? 1;
      const prediccion = actual >= 2;
      const nuevo = evento.tomado ? Math.min(3, actual + 1) : Math.max(0, actual - 1);
      return {
        estado: { ...interno, tablaBase: reemplazarNumero(interno.tablaBase, idx, nuevo) },
        prediccionTomada: prediccion,
        destinoPredicho: destinoPredichoSi(prediccion),
        acerto: prediccion === evento.tomado,
        fuenteDecision: `Contador bimodal, entrada ${String(idx)} (estado ${String(actual)})`,
        indiceUsado: idx,
        proveedorTage: -1,
        alternativaTage: -1,
      };
    }
    case 'gshare': {
      const bitsHist = Math.min(Math.max(Math.floor(config.bitsHistoria), 1), 24);
      const mascaraHist = (1 << bitsHist) - 1;
      const historia = interno.historiaGlobal & mascaraHist;
      const idx = (pcPalabra ^ historia) & mascaraTabla;
      const actual = interno.tablaBase[idx] ?? 1;
      const prediccion = actual >= 2;
      const nuevo = evento.tomado ? Math.min(3, actual + 1) : Math.max(0, actual - 1);
      const nuevaHistoria = ((historia << 1) | (evento.tomado ? 1 : 0)) & mascaraHist;
      return {
        estado: {
          ...interno,
          tablaBase: reemplazarNumero(interno.tablaBase, idx, nuevo),
          historiaGlobal: nuevaHistoria,
        },
        prediccionTomada: prediccion,
        destinoPredicho: destinoPredichoSi(prediccion),
        acerto: prediccion === evento.tomado,
        fuenteDecision: `gshare, entrada ${String(idx)} (PC XOR historia ${historia.toString(2).padStart(bitsHist, '0')})`,
        indiceUsado: idx,
        proveedorTage: -1,
        alternativaTage: -1,
      };
    }
    case 'tage': {
      const idxBase = pcPalabra & mascaraTabla;
      const cBase = interno.tablaBase[idxBase] ?? 1;
      const predBase = cBase >= 2;

      const indices: number[] = [];
      const etiquetas: number[] = [];
      const coincidencias: number[] = [];
      for (const [pos, tabla] of interno.tablasTage.entries()) {
        const idx = indiceTage(evento.pc, interno.historiaGlobal, tabla.longitudHistoria, tabla.entradas.length);
        const tag = etiquetaTage(evento.pc, interno.historiaGlobal, tabla.longitudHistoria);
        indices.push(idx);
        etiquetas.push(tag);
        const ent = tabla.entradas[idx];
        if (ent?.valida && ent.etiqueta === tag) coincidencias.push(pos + 1);
      }

      const proveedor = coincidencias.at(-1) ?? 0;
      const alternativa = coincidencias.length >= 2 ? (coincidencias.at(-2) ?? 0) : 0;

      const predecirDe = (nivel: number): boolean => {
        if (nivel === 0) return predBase;
        const tabla = interno.tablasTage[nivel - 1];
        const ent = tabla?.entradas[indices[nivel - 1] ?? 0];
        return (ent?.contador ?? 3) >= 4;
      };

      const prediccion = predecirDe(proveedor);
      const predAlt = predecirDe(alternativa);
      const acerto = prediccion === evento.tomado;

      let nuevaBase = interno.tablaBase;
      let nuevasTablas = interno.tablasTage;

      if (proveedor === 0) {
        const nuevoBase = evento.tomado ? Math.min(3, cBase + 1) : Math.max(0, cBase - 1);
        nuevaBase = reemplazarNumero(nuevaBase, idxBase, nuevoBase);
      } else {
        const idxP = indices[proveedor - 1] ?? 0;
        const entP = nuevasTablas[proveedor - 1]?.entradas[idxP];
        if (entP !== undefined) {
          const nuevoCtr = evento.tomado ? Math.min(7, entP.contador + 1) : Math.max(0, entP.contador - 1);
          const nuevoUtil =
            prediccion !== predAlt
              ? acerto
                ? Math.min(3, entP.util + 1)
                : Math.max(0, entP.util - 1)
              : entP.util;
          nuevasTablas = reemplazarEntradaTage(nuevasTablas, proveedor - 1, idxP, {
            ...entP,
            contador: nuevoCtr,
            util: nuevoUtil,
          });
        }
      }

      // Si falló, asignamos una entrada en la tabla más cercana con historia más larga que tenga u === 0.
      if (!acerto && proveedor < nuevasTablas.length) {
        let asignada = false;
        for (let nivel = proveedor + 1; nivel <= nuevasTablas.length; nivel += 1) {
          const idxK = indices[nivel - 1] ?? 0;
          const entK = nuevasTablas[nivel - 1]?.entradas[idxK];
          if (entK !== undefined && (!entK.valida || entK.util === 0)) {
            nuevasTablas = reemplazarEntradaTage(nuevasTablas, nivel - 1, idxK, {
              valida: true,
              etiqueta: etiquetas[nivel - 1] ?? 0,
              contador: evento.tomado ? 4 : 3,
              util: 0,
            });
            asignada = true;
            break;
          }
        }
        if (!asignada) {
          for (let nivel = proveedor + 1; nivel <= nuevasTablas.length; nivel += 1) {
            const idxK = indices[nivel - 1] ?? 0;
            const entK = nuevasTablas[nivel - 1]?.entradas[idxK];
            if (entK !== undefined && entK.util > 0) {
              nuevasTablas = reemplazarEntradaTage(nuevasTablas, nivel - 1, idxK, {
                ...entK,
                util: entK.util - 1,
              });
            }
          }
        }
      }

      const nuevaHistoria = ((interno.historiaGlobal << 1) | (evento.tomado ? 1 : 0)) >>> 0;
      const longitudProv = proveedor > 0 ? (interno.tablasTage[proveedor - 1]?.longitudHistoria ?? 0) : 0;
      const fuenteDecision =
        proveedor === 0
          ? `Tabla base T0, entrada ${String(idxBase)}`
          : `Tabla T${String(proveedor)} (historia ${String(longitudProv)}), entrada ${String(indices[proveedor - 1] ?? 0)}`;

      return {
        estado: {
          ...interno,
          tablaBase: nuevaBase,
          tablasTage: nuevasTablas,
          historiaGlobal: nuevaHistoria,
        },
        prediccionTomada: prediccion,
        destinoPredicho: destinoPredichoSi(prediccion),
        acerto,
        fuenteDecision,
        indiceUsado: proveedor === 0 ? idxBase : (indices[proveedor - 1] ?? 0),
        proveedorTage: proveedor,
        alternativaTage: alternativa,
      };
    }
  }
}

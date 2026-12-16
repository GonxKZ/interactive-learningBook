/**
 * Motor de la mesa `canal`: cauce clásico RISC-V de cinco etapas (IF, ID, EX, MEM, WB).
 *
 * Ejecuta de verdad el subconjunto RV32IMF de `comun/riscv/` con adelantamiento opcional, resolución
 * de saltos en EX o en ID, puerto único o separado de memoria y modo sin segmentar para comparar.
 * Cada burbuja registra su causa exacta (datos RAW, carga-uso, control o riesgo estructural).
 */
import type { Invariante, Motor, Narracion, PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { DIRECCION_DEL_CODIGO, ensamblar } from '../comun/riscv/ensamblador.ts';
import type { Programa } from '../comun/riscv/ensamblador.ts';
import { bancosDe, claseDe, destinoDe, fuentesDe } from '../comun/riscv/instrucciones.ts';
import type { Instruccion, Registro } from '../comun/riscv/instrucciones.ts';
import {
  BYTES_DE_DATOS,
  crearMaquina,
  ejecutar as ejecutarReferencia,
  operandos as leerOperandos,
  paradaAlLlegar,
} from '../comun/riscv/maquina.ts';
import type { Parada } from '../comun/riscv/maquina.ts';
import {
  DIRECCION_DE_LOS_DATOS,
  crearMemoria,
  escribir,
  falloDeAcceso,
  leer,
  palabraEn,
} from '../comun/riscv/memoria.ts';
import { nombreDe } from '../comun/riscv/registros.ts';
import { calcular } from '../comun/riscv/semantica.ts';
import type {
  AccionDeCanal,
  AtajoUsado,
  Burbuja,
  CausaDeBurbuja,
  ConfiguracionDeCanal,
  EstadoDeCanal,
  Etapa,
  FilaDeCiclo,
  InstruccionEnVuelo,
  SucesoDeCanal,
} from './tipos.ts';
import { ETAPAS } from './tipos.ts';

const LIMITE_BURBUJAS_VISIBLES = 48;
const LIMITE_DIAGRAMA = 80;
const LIMITE_PALABRAS_VISIBLES = 16;
const LIMITE_EJECUTAR_TODO = 400;
const LIMITE_RETIRAR_UNA = 30;

const ETIQUETA_ETAPA: Readonly<Record<Etapa, string>> = {
  if: 'Búsqueda (IF)',
  id: 'Decodificación (ID)',
  ex: 'Ejecución (EX)',
  mem: 'Memoria (MEM)',
  wb: 'Escritura (WB)',
};

const SIGLA_ETAPA: Readonly<Record<Etapa, string>> = {
  if: 'IF',
  id: 'ID',
  ex: 'EX',
  mem: 'MEM',
  wb: 'WB',
};

const EXPLICACION_ETAPA: Readonly<Record<Etapa, string>> = {
  if: 'Lee la siguiente instrucción de la memoria de instrucciones en la dirección del contador de programa.',
  id: 'Decodifica la instrucción, lee los registros fuente y comprueba si algún dato aún no está listo.',
  ex: 'Opera en la unidad aritmética, calcula direcciones de memoria y, si está configurado aquí, resuelve los saltos.',
  mem: 'Accede a la memoria de datos en las cargas y los almacenamientos; el resto de instrucciones pasa sin tocarla.',
  wb: 'Escribe el resultado final en el banco de registros y retira la instrucción en el orden del programa.',
};

const NOMBRE_CAUSA: Readonly<Record<CausaDeBurbuja, string>> = {
  'datos-raw': 'Riesgo de datos (RAW)',
  'datos-carga-uso': 'Riesgo de carga y uso',
  control: 'Riesgo de control',
  estructural: 'Riesgo estructural',
  'sin-segmentar': 'Sin segmentación',
};

const NOMBRE_PARADA: Readonly<Record<Parada['causa'], string>> = {
  fin: 'Fin del programa',
  'salto-desalineado': 'Salto a dirección desalineada',
  'fuera-del-codigo': 'Contador de programa fuera del código',
  'carga-desalineada': 'Carga en dirección desalineada',
  'carga-fuera-de-memoria': 'Carga fuera de la memoria de datos',
  'almacenamiento-desalineado': 'Almacenamiento en dirección desalineada',
  'almacenamiento-fuera-de-memoria': 'Almacenamiento fuera de la memoria de datos',
};

const esCarga = (inst: Instruccion): boolean => claseDe(inst.operacion) === 'carga';
const esAccesoMemoria = (inst: Instruccion): boolean => {
  const clase = claseDe(inst.operacion);
  return clase === 'carga' || clase === 'almacenamiento';
};
const esSaltoOBifurcacion = (inst: Instruccion): boolean => {
  const clase = claseDe(inst.operacion);
  return clase === 'bifurcacion' || clase === 'salto';
};

const mismoRegistro = (a: Registro, b: Registro): boolean => a.banco === b.banco && a.numero === b.numero;

const hex = (valor: number): string => `0x${(valor >>> 0).toString(16)}`;

const idRegistro = ({ banco, numero }: Registro): string => `reg-${banco}-${String(numero)}`;

function claveDeRegistro({ banco, numero }: Registro): string {
  return `${banco}:${String(numero)}`;
}

function recogerRegistrosVisibles(programa: Programa, config: ConfiguracionDeCanal): readonly Registro[] {
  const vistos = new Set<string>();
  const lista: Registro[] = [];
  const anadir = (reg: Registro): void => {
    if (reg.banco === 'x' && reg.numero === 0) return;
    const clave = claveDeRegistro(reg);
    if (vistos.has(clave)) return;
    vistos.add(clave);
    lista.push(reg);
  };
  for (const inicial of config.registros ?? []) {
    anadir({ banco: inicial.banco, numero: inicial.numero });
  }
  for (const { instruccion } of programa.instrucciones) {
    const dest = destinoDe(instruccion);
    if (dest !== null) anadir(dest);
    for (const fuente of fuentesDe(instruccion)) anadir(fuente);
  }
  return lista.toSorted((a, b) =>
    a.banco === b.banco ? a.numero - b.numero : a.banco.localeCompare(b.banco),
  );
}

function palabrasInicialesVisibles(
  datos: readonly number[] | undefined,
  bytesDeDatos: number,
): readonly number[] {
  const cuantas = Math.min(
    Math.max(datos?.length ?? 0, 4),
    Math.floor(bytesDeDatos / 4),
    LIMITE_PALABRAS_VISIBLES,
  );
  return Array.from({ length: cuantas }, (_, i) => DIRECCION_DE_LOS_DATOS + i * 4);
}

function anadirPalabraVisible(actuales: readonly number[], direccion: number): readonly number[] {
  const alineada = (direccion & ~3) >>> 0;
  if (actuales.includes(alineada) || actuales.length >= LIMITE_PALABRAS_VISIBLES) return actuales;
  return [...actuales, alineada].toSorted((a, b) => a - b);
}

function conCambio(lista: readonly number[], indice: number, valor: number): readonly number[] {
  return lista.map((anterior, posicion) => (posicion === indice ? valor : anterior));
}

function instruccionDe(programa: Programa, enVuelo: InstruccionEnVuelo): Instruccion | null {
  return programa.instrucciones[enVuelo.indice]?.instruccion ?? null;
}

function destinoDeEnVuelo(programa: Programa, enVuelo: InstruccionEnVuelo | null): Registro | null {
  if (enVuelo === null) return null;
  const inst = instruccionDe(programa, enVuelo);
  return inst === null ? null : destinoDe(inst);
}

function buscarDependencia(
  fuentes: readonly Registro[],
  productor: InstruccionEnVuelo | null,
  programa: Programa,
): Registro | null {
  const dest = destinoDeEnVuelo(programa, productor);
  if (dest === null) return null;
  return fuentes.find((fuente) => mismoRegistro(fuente, dest)) ?? null;
}

/**
 * Avanza exactamente un ciclo de reloj en el cauce.
 * Las etapas se evalúan en orden de retiro (WB ← MEM ← EX ← ID ← IF) para modelar el avance
 * simultáneo en el flanco de reloj y mantener excepciones precisas.
 */
function avanzarUnCiclo(estado: EstadoDeCanal): {
  readonly estado: EstadoDeCanal;
  readonly sucesos: readonly SucesoDeCanal[];
} {
  if (estado.erroresDeEnsamblado.length > 0) {
    const primero = estado.erroresDeEnsamblado[0];
    return {
      estado,
      sucesos: [
        {
          tipo: 'programa-con-errores',
          linea: primero?.linea ?? 1,
          mensaje: primero?.mensaje ?? 'El programa contiene errores de ensamblado.',
        },
      ],
    };
  }
  if (estado.parada !== null) {
    return { estado, sucesos: [{ tipo: 'ya-termino', ciclo: estado.ciclo }] };
  }

  const ciclo = estado.ciclo + 1;
  const { configuracion, programa } = estado;
  const sucesos: SucesoDeCanal[] = [];
  const nuevasBurbujas: Burbuja[] = [];
  const atajos: AtajoUsado[] = [];
  let totalBurbujas = estado.totalBurbujasRegistradas;
  let burbujasDatos = estado.contadores.burbujasDatos;
  let burbujasCargaUso = estado.contadores.burbujasCargaUso;
  let burbujasControl = estado.contadores.burbujasControl;
  let burbujasEstructurales = estado.contadores.burbujasEstructurales;
  let burbujasSinSegmentar = estado.contadores.burbujasSinSegmentar;
  let adelantamientos = estado.contadores.adelantamientos;
  let instruccionesAnuladas = estado.contadores.instruccionesAnuladas;
  let retiradas = estado.contadores.retiradas;

  const registrarBurbuja = (
    etapa: Etapa,
    causa: CausaDeBurbuja,
    motivo: string,
    registro: string | null,
    causante: number | null,
    afectada: number | null,
  ): void => {
    totalBurbujas += 1;
    if (causa === 'datos-raw') burbujasDatos += 1;
    else if (causa === 'datos-carga-uso') burbujasCargaUso += 1;
    else if (causa === 'control') burbujasControl += 1;
    else if (causa === 'estructural') burbujasEstructurales += 1;
    else burbujasSinSegmentar += 1;
    const burbuja: Burbuja = {
      numero: totalBurbujas,
      ciclo,
      etapa,
      causa,
      motivo,
      registro,
      instruccionCausante: causante,
      instruccionAfectada: afectada,
    };
    nuevasBurbujas.push(burbuja);
    sucesos.push({
      tipo: 'burbuja',
      numero: totalBurbujas,
      ciclo,
      etapa,
      causa,
      motivo,
      piezaBurbuja: `burbuja-${String(totalBurbujas)}`,
    });
  };

  let x = estado.x;
  let f = estado.f;
  let memoria = estado.memoria;
  let pc = estado.pc;
  let siguienteId = estado.siguienteId;
  let palabrasVisibles = estado.palabrasVisibles;
  let paradaNueva: Parada | null = null;

  // --- 1. ETAPA WB: entra la instrucción que estaba en MEM ---
  let nuevoWb: InstruccionEnVuelo | null = null;
  const desdeMem = estado.etapas.mem;
  if (desdeMem !== null) {
    nuevoWb = desdeMem;
    retiradas += 1;
    const instWb = instruccionDe(programa, desdeMem);
    const destWb = instWb === null ? null : destinoDe(instWb);
    let textoEscritura: string | null = null;
    let piezaEscritura: string | null = null;
    if (destWb !== null && desdeMem.resultado !== null) {
      const anteriorReg = (destWb.banco === 'x' ? x[destWb.numero] : f[destWb.numero]) ?? 0;
      if (destWb.banco === 'x') x = conCambio(x, destWb.numero, desdeMem.resultado);
      else f = conCambio(f, destWb.numero, desdeMem.resultado);
      textoEscritura = `${nombreDe(destWb.banco, destWb.numero)} = ${String(desdeMem.resultado)}`;
      if (
        anteriorReg !== desdeMem.resultado &&
        estado.registrosVisibles.some((r) => mismoRegistro(r, destWb))
      ) {
        piezaEscritura = idRegistro(destWb);
      }
    }
    if (desdeMem.escrituraMem !== null) {
      const anteriorPalabra = palabraEn(memoria, desdeMem.escrituraMem.direccion);
      memoria = escribir(
        memoria,
        desdeMem.escrituraMem.direccion,
        desdeMem.escrituraMem.ancho,
        desdeMem.escrituraMem.valor,
      );
      const nuevaPalabra = palabraEn(memoria, desdeMem.escrituraMem.direccion);
      const yaVisible = palabrasVisibles.includes((desdeMem.escrituraMem.direccion & ~3) >>> 0);
      palabrasVisibles = anadirPalabraVisible(palabrasVisibles, desdeMem.escrituraMem.direccion);
      const dirAlineada = (desdeMem.escrituraMem.direccion & ~3) >>> 0;
      if (palabrasVisibles.includes(dirAlineada) && (!yaVisible || anteriorPalabra !== nuevaPalabra)) {
        piezaEscritura = `mem-${dirAlineada.toString(16)}`;
      }
    }
    sucesos.push({
      tipo: 'retirada',
      ciclo,
      id: desdeMem.id,
      texto: desdeMem.texto,
      escritura: textoEscritura,
      piezaEscritura,
    });
  }

  // --- 2. ETAPA MEM: entra la instrucción que estaba en EX ---
  let nuevoMem: InstruccionEnVuelo | null = null;
  let vaciadoPorSaltoEnEx = false;
  const desdeEx = estado.etapas.ex;
  if (desdeEx !== null) {
    if (desdeEx.paradaPendiente !== null) {
      // Un salto desalineado detectado en EX/ID se detiene ahora (si no hubo instrucción más vieja que fallase).
      paradaNueva = desdeEx.paradaPendiente;
      const anuladas = (estado.etapas.id !== null ? 1 : 0) + (estado.etapas.if !== null ? 1 : 0);
      instruccionesAnuladas += anuladas;
    } else {
      const efecto = desdeEx.efecto;
      let resultado = desdeEx.resultado;
      let falloMem: Parada | null = null;
      let escrituraMem: InstruccionEnVuelo['escrituraMem'] = null;
      if (efecto?.tipo === 'carga') {
        const fallo = falloDeAcceso(memoria, efecto.direccion, efecto.ancho);
        if (fallo !== null) {
          falloMem = {
            causa: fallo === 'desalineado' ? 'carga-desalineada' : 'carga-fuera-de-memoria',
            pc: desdeEx.pc,
            direccion: efecto.direccion,
          };
        } else {
          resultado = leer(memoria, efecto.direccion, efecto.ancho, efecto.conSigno);
          palabrasVisibles = anadirPalabraVisible(palabrasVisibles, efecto.direccion);
        }
      } else if (efecto?.tipo === 'almacenamiento') {
        const fallo = falloDeAcceso(memoria, efecto.direccion, efecto.ancho);
        if (fallo !== null) {
          falloMem = {
            causa: fallo === 'desalineado' ? 'almacenamiento-desalineado' : 'almacenamiento-fuera-de-memoria',
            pc: desdeEx.pc,
            direccion: efecto.direccion,
          };
        } else {
          escrituraMem = { direccion: efecto.direccion, ancho: efecto.ancho, valor: efecto.valor };
        }
      }

      if (falloMem !== null) {
        // Excepción precisa en MEM: ninguna instrucción más joven puede afectar al estado.
        paradaNueva = falloMem;
        const anuladas = (estado.etapas.id !== null ? 1 : 0) + (estado.etapas.if !== null ? 1 : 0);
        instruccionesAnuladas += anuladas;
      } else {
        nuevoMem = { ...desdeEx, resultado, escrituraMem };
        if (
          !desdeEx.saltoResueltoEnId &&
          efecto !== null &&
          (efecto.tipo === 'salto' || (efecto.tipo === 'bifurcacion' && efecto.tomada))
        ) {
          if (efecto.destino % 4 !== 0) {
            paradaNueva = { causa: 'salto-desalineado', pc: desdeEx.pc, direccion: efecto.destino };
            const anuladas = (estado.etapas.id !== null ? 1 : 0) + (estado.etapas.if !== null ? 1 : 0);
            instruccionesAnuladas += anuladas;
            nuevoMem = null;
          } else if (efecto.destino !== desdeEx.pc + 4) {
            pc = efecto.destino;
            vaciadoPorSaltoEnEx = true;
          }
        }
      }
    }
  }

  if (paradaNueva !== null) {
    sucesos.push({ tipo: 'parada', ciclo, causa: paradaNueva.causa, direccion: paradaNueva.direccion });
    const filaParada: FilaDeCiclo = {
      ciclo,
      etapas: { if: null, id: null, ex: null, mem: null, wb: nuevoWb?.id ?? null },
      burbujaEnEx: null,
      burbujaEnIf: null,
    };
    return {
      estado: {
        ...estado,
        ciclo,
        pc: paradaNueva.pc,
        etapas: { if: null, id: null, ex: null, mem: null, wb: nuevoWb },
        x,
        f,
        memoria,
        parada: paradaNueva,
        contadores: {
          retiradas,
          burbujasDatos,
          burbujasCargaUso,
          burbujasControl,
          burbujasEstructurales,
          burbujasSinSegmentar,
          adelantamientos,
          instruccionesAnuladas,
        },
        palabrasVisibles,
        atajosDelCiclo: [],
        diagrama: [...estado.diagrama, filaParada].slice(-LIMITE_DIAGRAMA),
      },
      sucesos,
    };
  }

  // --- 3. ETAPA EX y 4. ETAPA ID ---
  let nuevoEx: InstruccionEnVuelo | null = null;
  let nuevoId: InstruccionEnVuelo | null = null;
  let congelarId = false;
  let vaciadoPorSaltoEnId = false;
  let burbujaEnEx: CausaDeBurbuja | null = null;
  let burbujaEnIf: CausaDeBurbuja | null = null;

  const desdeId = estado.etapas.id;
  const desdeIf = estado.etapas.if;

  if (vaciadoPorSaltoEnEx) {
    if (desdeId !== null) {
      instruccionesAnuladas += 1;
      burbujaEnEx = 'control';
      registrarBurbuja(
        'ex',
        'control',
        `El salto de \`${desdeEx?.texto ?? ''}\` se ha tomado en EX y anula \`${desdeId.texto}\` que esperaba en ID.`,
        null,
        desdeEx?.id ?? null,
        desdeId.id,
      );
    }
    if (desdeIf !== null) {
      instruccionesAnuladas += 1;
      registrarBurbuja(
        'id',
        'control',
        `El salto de \`${desdeEx?.texto ?? ''}\` se ha tomado en EX y anula \`${desdeIf.texto}\` que entraba en IF.`,
        null,
        desdeEx?.id ?? null,
        desdeIf.id,
      );
    }
  } else if (desdeId !== null) {
    const instId = instruccionDe(programa, desdeId);
    const fuentesId = instId === null ? [] : fuentesDe(instId);

    // Comprobación de riesgo de datos para que `desdeId` entre en EX (o resuelva salto en ID).
    const depMem = buscarDependencia(fuentesId, nuevoMem, programa);
    const depWb = buscarDependencia(fuentesId, nuevoWb, programa);
    const instMem = nuevoMem === null ? null : instruccionDe(programa, nuevoMem);
    const memEsCarga = instMem !== null && esCarga(instMem);
    const saltoEnId =
      configuracion.resolucionDeSalto === 'id' && instId !== null && esSaltoOBifurcacion(instId);

    // ¿Puede avanzar `desdeId` a EX en este ciclo?
    let motivoBloqueo: {
      readonly causa: 'datos-raw' | 'datos-carga-uso';
      readonly registro: Registro;
      readonly productor: InstruccionEnVuelo;
      readonly etapaProductor: 'MEM' | 'WB';
    } | null = null;

    if (!configuracion.adelantamiento) {
      if (depMem !== null && nuevoMem !== null) {
        motivoBloqueo = {
          causa: memEsCarga ? 'datos-carga-uso' : 'datos-raw',
          registro: depMem,
          productor: nuevoMem,
          etapaProductor: 'MEM',
        };
      } else if (depWb !== null && nuevoWb !== null) {
        motivoBloqueo = {
          causa: 'datos-raw',
          registro: depWb,
          productor: nuevoWb,
          etapaProductor: 'WB',
        };
      }
    } else if (saltoEnId) {
      const instWb = nuevoWb === null ? null : instruccionDe(programa, nuevoWb);
      const wbEsCarga = instWb !== null && esCarga(instWb);
      if (depMem !== null && nuevoMem !== null) {
        motivoBloqueo = {
          causa: memEsCarga ? 'datos-carga-uso' : 'datos-raw',
          registro: depMem,
          productor: nuevoMem,
          etapaProductor: 'MEM',
        };
      } else if (depWb !== null && nuevoWb !== null && wbEsCarga) {
        motivoBloqueo = {
          causa: 'datos-carga-uso',
          registro: depWb,
          productor: nuevoWb,
          etapaProductor: 'WB',
        };
      }
    } else if (depMem !== null && nuevoMem !== null && memEsCarga) {
      motivoBloqueo = {
        causa: 'datos-carga-uso',
        registro: depMem,
        productor: nuevoMem,
        etapaProductor: 'MEM',
      };
    }

    if (motivoBloqueo !== null) {
      congelarId = true;
      nuevoId = desdeId;
      burbujaEnEx = motivoBloqueo.causa;
      const nomReg = nombreDe(motivoBloqueo.registro.banco, motivoBloqueo.registro.numero);
      const textoMotivo =
        motivoBloqueo.causa === 'datos-carga-uso'
          ? `\`${desdeId.texto}\` necesita \`${nomReg}\`, pero la carga \`${motivoBloqueo.productor.texto}\` aún lee de memoria en ${motivoBloqueo.etapaProductor}.`
          : `\`${desdeId.texto}\` espera el registro \`${nomReg}\`, que \`${motivoBloqueo.productor.texto}\` todavía no ha terminado de entregar.`;
      registrarBurbuja(
        'ex',
        motivoBloqueo.causa,
        textoMotivo,
        nomReg,
        motivoBloqueo.productor.id,
        desdeId.id,
      );
    } else if (instId !== null) {
      // Leer operandos del banco de registros actual (que ya incluye lo escrito por `nuevoWb` en la 1.ª mitad)
      // y aplicar atajos de adelantamiento desde EX/MEM (`nuevoMem`) o MEM/WB (`nuevoWb`).
      const [baseA, baseB] = leerOperandos({ x, f }, instId);
      const [, banco1, banco2] = bancosDe(instId.operacion);
      const resolverOperando = (pos: 0 | 1, base: number): number => {
        const banco = pos === 0 ? banco1 : banco2;
        const numero = pos === 0 ? instId.rs1 : instId.rs2;
        if (banco === null || (banco === 'x' && numero === 0)) return base;
        const reg: Registro = { banco, numero };
        const destMem = destinoDeEnVuelo(programa, nuevoMem);
        if (
          configuracion.adelantamiento &&
          nuevoMem !== null &&
          destMem !== null &&
          mismoRegistro(reg, destMem) &&
          nuevoMem.resultado !== null
        ) {
          adelantamientos += 1;
          const nomReg = nombreDe(reg.banco, reg.numero);
          const destinoAtajo = saltoEnId ? 'id' : 'ex';
          atajos.push({
            origen: 'ex-mem',
            destino: destinoAtajo,
            registro: nomReg,
            valor: nuevoMem.resultado,
            productor: nuevoMem.id,
            consumidor: desdeId.id,
          });
          sucesos.push({
            tipo: 'atajo',
            ciclo,
            origen: 'ex-mem',
            destino: destinoAtajo,
            registro: nomReg,
            valor: nuevoMem.resultado,
          });
          return nuevoMem.resultado;
        }
        const destWb = destinoDeEnVuelo(programa, nuevoWb);
        if (
          configuracion.adelantamiento &&
          nuevoWb !== null &&
          destWb !== null &&
          mismoRegistro(reg, destWb) &&
          nuevoWb.resultado !== null
        ) {
          adelantamientos += 1;
          const nomReg = nombreDe(reg.banco, reg.numero);
          const destinoAtajo = saltoEnId ? 'id' : 'ex';
          atajos.push({
            origen: 'mem-wb',
            destino: destinoAtajo,
            registro: nomReg,
            valor: nuevoWb.resultado,
            productor: nuevoWb.id,
            consumidor: desdeId.id,
          });
          sucesos.push({
            tipo: 'atajo',
            ciclo,
            origen: 'mem-wb',
            destino: destinoAtajo,
            registro: nomReg,
            valor: nuevoWb.resultado,
          });
          return nuevoWb.resultado;
        }
        return base;
      };

      const valorA = resolverOperando(0, baseA);
      const valorB = resolverOperando(1, baseB);
      const efecto = calcular(instId, valorA, valorB, desdeId.pc);
      const resultado = efecto.tipo === 'valor' || efecto.tipo === 'salto' ? efecto.valor : null;

      let paradaSalto: Parada | null = null;
      if (saltoEnId) {
        if (efecto.tipo === 'salto' || (efecto.tipo === 'bifurcacion' && efecto.tomada)) {
          if (efecto.destino % 4 !== 0) {
            paradaSalto = { causa: 'salto-desalineado', pc: desdeId.pc, direccion: efecto.destino };
          } else if (efecto.destino !== desdeId.pc + 4) {
            pc = efecto.destino;
            vaciadoPorSaltoEnId = true;
            if (desdeIf !== null) {
              instruccionesAnuladas += 1;
              registrarBurbuja(
                'id',
                'control',
                `El salto de \`${desdeId.texto}\` se ha tomado en ID y anula \`${desdeIf.texto}\` que entraba en IF.`,
                null,
                desdeId.id,
                desdeIf.id,
              );
            }
          }
        }
      }

      nuevoEx = {
        ...desdeId,
        valorA,
        valorB,
        efecto,
        resultado,
        saltoResueltoEnId: saltoEnId,
        paradaPendiente: paradaSalto,
      };
    }
  }

  // Si ID no se congeló ni hubo vaciado por salto, IF avanza a ID.
  if (!congelarId && !vaciadoPorSaltoEnEx && !vaciadoPorSaltoEnId) {
    nuevoId = desdeIf;
  }

  // --- 5. ETAPA IF ---
  let nuevoIf: InstruccionEnVuelo | null = null;
  const memUsaPuerto =
    nuevoMem !== null &&
    (() => {
      const instMem = instruccionDe(programa, nuevoMem);
      return instMem !== null && esAccesoMemoria(instMem);
    })();

  if (congelarId) {
    // IF se congela reteniendo la instrucción que ya había buscado.
    nuevoIf = desdeIf;
  } else if (!configuracion.segmentado) {
    const cauceOcupado = nuevoWb !== null || nuevoMem !== null || nuevoEx !== null || nuevoId !== null;
    if (!cauceOcupado) {
      const indice = (pc - DIRECCION_DEL_CODIGO) / 4;
      const ensamblada = pc >= DIRECCION_DEL_CODIGO ? programa.instrucciones[indice] : undefined;
      if (ensamblada !== undefined) {
        nuevoIf = {
          id: siguienteId,
          indice,
          pc,
          texto: ensamblada.texto,
          valorA: 0,
          valorB: 0,
          efecto: null,
          resultado: null,
          saltoResueltoEnId: false,
          paradaPendiente: null,
          escrituraMem: null,
        };
        siguienteId += 1;
        pc += 4;
      }
    }
  } else {
    const indice = (pc - DIRECCION_DEL_CODIGO) / 4;
    const ensamblada = pc >= DIRECCION_DEL_CODIGO ? programa.instrucciones[indice] : undefined;
    if (ensamblada !== undefined) {
      if (configuracion.puertoUnicoDeMemoria && memUsaPuerto && nuevoMem !== null) {
        burbujaEnIf = 'estructural';
        registrarBurbuja(
          'if',
          'estructural',
          `La etapa MEM accede a datos por \`${nuevoMem.texto}\` y ocupa el único puerto de memoria; IF espera un ciclo.`,
          null,
          nuevoMem.id,
          null,
        );
      } else {
        nuevoIf = {
          id: siguienteId,
          indice,
          pc,
          texto: ensamblada.texto,
          valorA: 0,
          valorB: 0,
          efecto: null,
          resultado: null,
          saltoResueltoEnId: false,
          paradaPendiente: null,
          escrituraMem: null,
        };
        siguienteId += 1;
        pc += 4;
      }
    }
  }

  // ¿Hemos llegado al final del programa?
  const quedanEnVuelo = nuevoMem !== null || nuevoEx !== null || nuevoId !== null || nuevoIf !== null;
  if (!quedanEnVuelo) {
    const paradaFin = paradaAlLlegar(programa, pc);
    if (paradaFin !== null) {
      paradaNueva = paradaFin;
      sucesos.push({ tipo: 'parada', ciclo, causa: paradaFin.causa, direccion: paradaFin.direccion });
    }
  }

  const nuevasEtapas: Readonly<Record<Etapa, InstruccionEnVuelo | null>> = {
    if: nuevoIf,
    id: nuevoId,
    ex: nuevoEx,
    mem: nuevoMem,
    wb: nuevoWb,
  };

  const piezasTocadas: string[] = ['contadores'];
  const activasTexto: string[] = [];
  for (const etapa of ETAPAS) {
    const antes = estado.etapas[etapa];
    const ahora = nuevasEtapas[etapa];
    if (antes?.id !== ahora?.id) piezasTocadas.push(`etapa-${etapa}`);
    if (ahora !== null) activasTexto.push(`${SIGLA_ETAPA[etapa]}: \`${ahora.texto}\``);
  }
  const resumenCiclo =
    activasTexto.length === 0
      ? `Ciclo ${String(ciclo)}: el cauce queda vacío.`
      : `Ciclo ${String(ciclo)}: ${activasTexto.join(', ')}.`;
  sucesos.unshift({ tipo: 'ciclo-avanzado', ciclo, resumen: resumenCiclo, piezas: piezasTocadas });

  const fila: FilaDeCiclo = {
    ciclo,
    etapas: {
      if: nuevoIf?.id ?? null,
      id: nuevoId?.id ?? null,
      ex: nuevoEx?.id ?? null,
      mem: nuevoMem?.id ?? null,
      wb: nuevoWb?.id ?? null,
    },
    burbujaEnEx,
    burbujaEnIf,
  };

  const todasBurbujas = [...estado.burbujas, ...nuevasBurbujas].slice(-LIMITE_BURBUJAS_VISIBLES);

  return {
    estado: {
      ...estado,
      ciclo,
      pc,
      siguienteId,
      etapas: nuevasEtapas,
      x,
      f,
      memoria,
      parada: paradaNueva,
      contadores: {
        retiradas,
        burbujasDatos,
        burbujasCargaUso,
        burbujasControl,
        burbujasEstructurales,
        burbujasSinSegmentar,
        adelantamientos,
        instruccionesAnuladas,
      },
      palabrasVisibles,
      burbujas: todasBurbujas,
      totalBurbujasRegistradas: totalBurbujas,
      atajosDelCiclo: atajos,
      diagrama: [...estado.diagrama, fila].slice(-LIMITE_DIAGRAMA),
    },
    sucesos,
  };
}

function iniciar(configuracion: ConfiguracionDeCanal): EstadoDeCanal {
  const bytes = configuracion.bytesDeDatos ?? BYTES_DE_DATOS;
  const ensamblado = ensamblar(configuracion.programa);
  const programa: Programa = ensamblado.correcto ? ensamblado.programa : { instrucciones: [], etiquetas: [] };
  const erroresDeEnsamblado = ensamblado.correcto ? [] : ensamblado.errores;
  const memoria = crearMemoria(bytes, configuracion.datos);
  const x = Array.from({ length: 32 }, () => 0);
  const f = Array.from({ length: 32 }, () => 0);
  x[2] = DIRECCION_DE_LOS_DATOS + memoria.bytes;
  for (const { banco, numero, valor } of configuracion.registros ?? []) {
    if (banco === 'f') f[numero] = valor | 0;
    else if (numero !== 0) x[numero] = valor | 0;
  }
  const pc = DIRECCION_DEL_CODIGO;
  const parada = erroresDeEnsamblado.length > 0 ? null : paradaAlLlegar(programa, pc);
  return {
    ciclo: 0,
    pc,
    siguienteId: 1,
    totalBurbujasRegistradas: 0,
    contadores: {
      retiradas: 0,
      burbujasDatos: 0,
      burbujasCargaUso: 0,
      burbujasControl: 0,
      burbujasEstructurales: 0,
      burbujasSinSegmentar: 0,
      adelantamientos: 0,
      instruccionesAnuladas: 0,
    },
    etapas: { if: null, id: null, ex: null, mem: null, wb: null },
    x,
    f,
    memoria,
    parada,
    burbujas: [],
    atajosDelCiclo: [],
    diagrama: [],
    registrosVisibles: recogerRegistrosVisibles(programa, configuracion),
    palabrasVisibles: palabrasInicialesVisibles(configuracion.datos, memoria.bytes),
    erroresDeEnsamblado,
    programa,
    configuracion,
  };
}

function reducir(
  estado: EstadoDeCanal,
  accion: AccionDeCanal,
): {
  readonly estado: EstadoDeCanal;
  readonly sucesos: readonly SucesoDeCanal[];
} {
  switch (accion.tipo) {
    case 'ciclo':
      return avanzarUnCiclo(estado);
    case 'retirar-una': {
      if (estado.erroresDeEnsamblado.length > 0 || estado.parada !== null) {
        return avanzarUnCiclo(estado);
      }
      const meta = estado.contadores.retiradas;
      let actual = estado;
      for (let i = 0; i < LIMITE_RETIRAR_UNA && actual.parada === null; i += 1) {
        actual = avanzarUnCiclo(actual).estado;
        if (actual.contadores.retiradas > meta) break;
      }
      return {
        estado: actual,
        sucesos: [
          {
            tipo: 'lote-ejecutado',
            ciclosAvanzados: actual.ciclo - estado.ciclo,
            cicloFinal: actual.ciclo,
            retiradasNuevas: actual.contadores.retiradas - estado.contadores.retiradas,
            parada: actual.parada?.causa ?? null,
          },
        ],
      };
    }
    case 'ejecutar-todo': {
      if (estado.erroresDeEnsamblado.length > 0 || estado.parada !== null) {
        return avanzarUnCiclo(estado);
      }
      let actual = estado;
      for (let i = 0; i < LIMITE_EJECUTAR_TODO && actual.parada === null; i += 1) {
        actual = avanzarUnCiclo(actual).estado;
      }
      return {
        estado: actual,
        sucesos: [
          {
            tipo: 'lote-ejecutado',
            ciclosAvanzados: actual.ciclo - estado.ciclo,
            cicloFinal: actual.ciclo,
            retiradasNuevas: actual.contadores.retiradas - estado.contadores.retiradas,
            parada: actual.parada?.causa ?? null,
          },
        ],
      };
    }
  }
}

function describir(accion: AccionDeCanal, estado: EstadoDeCanal): string {
  switch (accion.tipo) {
    case 'ciclo':
      return `Avanzar al ciclo ${String(estado.ciclo + 1)}`;
    case 'retirar-una':
      return 'Avanzar hasta retirar una instrucción';
    case 'ejecutar-todo':
      return 'Ejecutar hasta terminar el programa';
  }
}

function narrar(suceso: SucesoDeCanal): Narracion {
  switch (suceso.tipo) {
    case 'ciclo-avanzado':
      return { texto: suceso.resumen, piezas: suceso.piezas };
    case 'burbuja':
      return {
        texto: `Burbuja ${String(suceso.numero)} en ${SIGLA_ETAPA[suceso.etapa]} (${NOMBRE_CAUSA[suceso.causa].toLowerCase()}): ${suceso.motivo}`,
        piezas: ['burbujas', suceso.piezaBurbuja],
      };
    case 'atajo':
      return {
        texto: `El atajo ${suceso.origen === 'ex-mem' ? 'EX/MEM' : 'MEM/WB'} entrega \`${suceso.registro}\` (${String(suceso.valor)}) a ${suceso.destino.toUpperCase()} sin esperar al banco de registros.`,
        piezas: ['adelantamiento'],
      };
    case 'retirada':
      return {
        texto:
          suceso.escritura === null
            ? `Se retira la instrucción ${String(suceso.id)} (\`${suceso.texto}\`) en el ciclo ${String(suceso.ciclo)}.`
            : `Se retira la instrucción ${String(suceso.id)} (\`${suceso.texto}\`) y deja \`${suceso.escritura}\`.`,
        piezas: suceso.piezaEscritura === null ? ['etapa-wb'] : ['etapa-wb', suceso.piezaEscritura],
      };
    case 'parada':
      return {
        texto: `${NOMBRE_PARADA[suceso.causa]} en la dirección ${hex(suceso.direccion)} tras ${String(suceso.ciclo)} ciclos.`,
        piezas: ['contadores'],
      };
    case 'lote-ejecutado': {
      const finTexto = suceso.parada === null ? '' : ` (${NOMBRE_PARADA[suceso.parada].toLowerCase()})`;
      return {
        texto: `El cauce avanza ${String(suceso.ciclosAvanzados)} ${suceso.ciclosAvanzados === 1 ? 'ciclo' : 'ciclos'} hasta el ciclo ${String(suceso.cicloFinal)} y retira ${String(suceso.retiradasNuevas)} ${suceso.retiradasNuevas === 1 ? 'instrucción' : 'instrucciones'}${finTexto}.`,
        piezas: ['contadores'],
      };
    }
    case 'ya-termino':
      return {
        texto: `La ejecución ya había terminado en el ciclo ${String(suceso.ciclo)}.`,
      };
    case 'programa-con-errores':
      return {
        texto: `No se puede ejecutar porque la línea ${String(suceso.linea)} tiene un error: ${suceso.mensaje}`,
      };
  }
}

function piezasDePrimerNivel(): readonly string[] {
  return ['cauce', 'adelantamiento', 'burbujas', 'registros', 'memoria', 'contadores'];
}

function buscarInstruccionEnVuelo(
  estado: EstadoDeCanal,
  idNumero: number,
): { readonly etapa: Etapa; readonly inst: InstruccionEnVuelo } | null {
  for (const etapa of ETAPAS) {
    const inst = estado.etapas[etapa];
    if (inst?.id === idNumero) return { etapa, inst };
  }
  return null;
}

function examinar(estado: EstadoDeCanal, id: string): PiezaViva | null {
  if (id === 'cauce') {
    const ocupadas = ETAPAS.filter((e) => estado.etapas[e] !== null).length;
    return {
      id,
      padre: null,
      nombre: 'Cauce de cinco etapas',
      valor: estado.configuracion.segmentado ? `${String(ocupadas)} de 5 etapas ocupadas` : 'Sin segmentar',
      explicacion: estado.configuracion.segmentado
        ? 'Las cinco etapas trabajan a la vez sobre instrucciones consecutivas; cada ciclo avanza una posición.'
        : 'Sin segmentación del cauce solo circula una instrucción cada vez y cada una tarda cinco ciclos.',
      partes: ETAPAS.map((etapa) => `etapa-${etapa}`),
      relaciones: [
        {
          tipo: 'necesita',
          hacia: 'registros',
          explicacion: 'Las etapas ID y WB leen y escriben en el banco de registros.',
        },
        {
          tipo: 'necesita',
          hacia: 'memoria',
          explicacion: 'La etapa MEM lee y escribe datos cuando circula una carga o un almacenamiento.',
        },
      ],
    };
  }

  if (id === 'adelantamiento') {
    const activo = estado.configuracion.adelantamiento;
    const cuantos = estado.atajosDelCiclo.length;
    return {
      id,
      padre: null,
      nombre: 'Unidad de adelantamiento',
      valor: activo
        ? `${String(estado.contadores.adelantamientos)} atajos acumulados (${String(cuantos)} en este ciclo)`
        : 'Desactivada',
      explicacion: activo
        ? 'Conecta las salidas de EX y MEM con las entradas de EX para entregar resultados sin esperar a WB.'
        : 'Está apagada: toda instrucción que lee un registro pendiente espera hasta que el productor pasa por WB.',
      partes: [],
      relaciones: activo
        ? [
            {
              tipo: 'alimenta',
              hacia: 'etapa-ex',
              explicacion: 'Lleva el valor recién calculado directo a la entrada de la ALU.',
            },
          ]
        : [],
    };
  }

  if (id === 'burbujas') {
    const total =
      estado.contadores.burbujasDatos +
      estado.contadores.burbujasCargaUso +
      estado.contadores.burbujasControl +
      estado.contadores.burbujasEstructurales +
      estado.contadores.burbujasSinSegmentar;
    return {
      id,
      padre: null,
      nombre: 'Burbujas del cauce',
      valor: `${String(total)} huecos`,
      explicacion:
        'Cada hueco que se abrió en el cauce por un riesgo de datos, de control o estructural queda registrado aquí.',
      partes: estado.burbujas.map((b) => `burbuja-${String(b.numero)}`),
      relaciones: [],
    };
  }

  if (id === 'registros') {
    return {
      id,
      padre: null,
      nombre: 'Banco de registros',
      valor: `${String(estado.registrosVisibles.length)} registros activos`,
      explicacion:
        'Guarda los valores arquitectónicos confirmados en WB; en la primera mitad del ciclo escribe WB y en la segunda lee ID.',
      partes: estado.registrosVisibles.map(idRegistro),
      relaciones: [],
    };
  }

  if (id === 'memoria') {
    return {
      id,
      padre: null,
      nombre: 'Memoria de datos',
      valor: estado.configuracion.puertoUnicoDeMemoria
        ? 'Puerto único compartido'
        : 'Puerto separado de datos',
      explicacion: estado.configuracion.puertoUnicoDeMemoria
        ? 'Comparte el único puerto con la búsqueda de instrucciones: si MEM lee o escribe datos, IF espera.'
        : 'Tiene su propio puerto para cargas y almacenamientos, separado de la memoria de instrucciones.',
      partes: estado.palabrasVisibles.map((dir) => `mem-${dir.toString(16)}`),
      relaciones: [],
    };
  }

  if (id === 'contadores') {
    const cpi =
      estado.contadores.retiradas > 0
        ? (estado.ciclo / estado.contadores.retiradas).toFixed(2)
        : 'sin retirar';
    return {
      id,
      padre: null,
      nombre: 'Contadores de rendimiento',
      valor: `Ciclo ${String(estado.ciclo)}, ${String(estado.contadores.retiradas)} retiradas, CPI ${cpi}`,
      explicacion:
        'Cuenta ciclos transcurridos, instrucciones retiradas, burbujas por causa y adelantamientos aplicados.',
      partes: [],
      relaciones: [],
    };
  }

  // Etapas: etapa-if, etapa-id, etapa-ex, etapa-mem, etapa-wb
  const matchEtapa = /^etapa-(if|id|ex|mem|wb)$/u.exec(id);
  if (matchEtapa !== null) {
    const etapa = ETAPAS.find((e) => e === matchEtapa[1]);
    if (etapa === undefined) return null;
    const actual = estado.etapas[etapa];
    const indice = ETAPAS.indexOf(etapa);
    const siguienteEtapa = ETAPAS[indice + 1];
    const relaciones: RelacionViva[] = [];
    if (siguienteEtapa !== undefined) {
      relaciones.push({
        tipo: 'alimenta',
        hacia: `etapa-${siguienteEtapa}`,
        explicacion: `Entrega su instrucción a ${SIGLA_ETAPA[siguienteEtapa]} al llegar el siguiente flanco de reloj.`,
      });
    }
    return {
      id,
      padre: 'cauce',
      nombre: ETIQUETA_ETAPA[etapa],
      valor: actual === null ? 'Vacía' : actual.texto,
      explicacion: EXPLICACION_ETAPA[etapa],
      partes: actual === null ? [] : [`inst-${String(actual.id)}`],
      relaciones,
    };
  }

  // Instrucciones en vuelo: inst-1, inst-2...
  const matchInst = /^inst-([1-9]\d*)$/u.exec(id);
  if (matchInst !== null) {
    const encontrada = buscarInstruccionEnVuelo(estado, Number(matchInst[1]));
    if (encontrada === null) return null;
    const { etapa, inst } = encontrada;
    return {
      id,
      padre: `etapa-${etapa}`,
      nombre: `Instrucción ${String(inst.id)} (\`${inst.texto}\`)`,
      valor: `${SIGLA_ETAPA[etapa]} en ${hex(inst.pc)}`,
      explicacion: `Entró al cauce como instrucción ${String(inst.id)} desde ${hex(inst.pc)} y ahora está en ${SIGLA_ETAPA[etapa]}.`,
      partes: [],
      relaciones: [],
    };
  }

  // Burbujas: burbuja-1, burbuja-2...
  const matchBurbuja = /^burbuja-([1-9]\d*)$/u.exec(id);
  if (matchBurbuja !== null) {
    const num = Number(matchBurbuja[1]);
    const burbuja = estado.burbujas.find((b) => b.numero === num);
    if (burbuja === undefined) return null;
    return {
      id,
      padre: 'burbujas',
      nombre: `Burbuja ${String(burbuja.numero)} (ciclo ${String(burbuja.ciclo)}, ${SIGLA_ETAPA[burbuja.etapa]})`,
      valor: NOMBRE_CAUSA[burbuja.causa],
      explicacion: burbuja.motivo,
      partes: [],
      relaciones: [
        {
          tipo:
            burbuja.causa === 'control' ? 'invalida' : burbuja.causa === 'estructural' ? 'compite' : 'espera',
          hacia: `etapa-${burbuja.etapa}`,
          explicacion: `Dejó vacía la etapa ${SIGLA_ETAPA[burbuja.etapa]} en el ciclo ${String(burbuja.ciclo)}.`,
        },
      ],
    };
  }

  // Registros: reg-x-5, reg-f-0...
  const matchReg = /^reg-(x|f)-(0|[1-9]\d*)$/u.exec(id);
  if (matchReg !== null) {
    const banco = matchReg[1] === 'f' ? 'f' : 'x';
    const numero = Number(matchReg[2]);
    const visible = estado.registrosVisibles.some((r) => r.banco === banco && r.numero === numero);
    if (!visible) return null;
    const valor = (banco === 'x' ? estado.x[numero] : estado.f[numero]) ?? 0;
    const nombre = nombreDe(banco, numero);
    return {
      id,
      padre: 'registros',
      nombre: `Registro \`${nombre}\``,
      valor: `${String(valor)} (${hex(valor)})`,
      explicacion: `Valor confirmado del registro ${banco === 'x' ? 'entero' : 'de coma flotante'} \`${nombre}\` tras las instrucciones retiradas.`,
      partes: [],
      relaciones: [],
    };
  }

  // Palabras de memoria: mem-2000...
  const matchMem = /^mem-([0-9a-f]+)$/u.exec(id);
  if (matchMem !== null) {
    const dir = Number.parseInt(matchMem[1] ?? '', 16);
    if (!estado.palabrasVisibles.includes(dir)) return null;
    const valor = palabraEn(estado.memoria, dir);
    return {
      id,
      padre: 'memoria',
      nombre: `Palabra ${hex(dir)}`,
      valor: `${String(valor)} (${hex(valor)})`,
      explicacion: `Palabra de 32 bits almacenada en la dirección ${hex(dir)} de la memoria de datos.`,
      partes: [],
      relaciones: [],
    };
  }

  return null;
}

const invariantes: readonly Invariante<EstadoDeCanal>[] = [
  {
    nombre: 'las instrucciones en vuelo mantienen el orden del programa entre etapas',
    seCumple: (estado) => {
      const orden: number[] = [];
      for (const etapa of ['wb', 'mem', 'ex', 'id', 'if'] as const) {
        const inst = estado.etapas[etapa];
        if (inst !== null) orden.push(inst.id);
      }
      for (let i = 1; i < orden.length; i += 1) {
        const anterior = orden[i - 1] ?? 0;
        const actual = orden[i] ?? 0;
        if (actual <= anterior) return false;
      }
      return true;
    },
  },
  {
    nombre: 'el estado retirado coincide con ejecutar en orden',
    seCumple: (estado) => {
      if (estado.erroresDeEnsamblado.length > 0) return estado.contadores.retiradas === 0;
      const inicial = crearMaquina(estado.programa, {
        bytesDeDatos: estado.memoria.bytes,
        ...(estado.configuracion.datos === undefined ? {} : { datos: estado.configuracion.datos }),
        ...(estado.configuracion.registros === undefined
          ? {}
          : { registros: estado.configuracion.registros }),
      });
      const ref = ejecutarReferencia(estado.programa, inicial, estado.contadores.retiradas);
      if (ref.retiradas !== estado.contadores.retiradas) return false;
      for (let i = 0; i < 32; i += 1) {
        if (ref.x[i] !== estado.x[i] || ref.f[i] !== estado.f[i]) return false;
      }
      if (estado.memoria.paginas.length !== ref.memoria.paginas.length) return false;
      for (let p = 0; p < estado.memoria.paginas.length; p += 1) {
        const pagA = estado.memoria.paginas[p] ?? [];
        const pagB = ref.memoria.paginas[p] ?? [];
        if (pagA.length !== pagB.length) return false;
        for (let k = 0; k < pagA.length; k += 1) {
          if (pagA[k] !== pagB[k]) return false;
        }
      }
      if (estado.parada !== null) {
        const refParada = ejecutarReferencia(estado.programa, ref, 1);
        if (
          refParada.parada?.causa !== estado.parada.causa ||
          refParada.parada.pc !== estado.parada.pc ||
          refParada.parada.direccion !== estado.parada.direccion
        ) {
          return false;
        }
      }
      return true;
    },
  },
  {
    nombre: 'el reloj nunca es negativo ni menor que las instrucciones retiradas',
    seCumple: ({ ciclo, contadores }) => ciclo >= 0 && ciclo >= contadores.retiradas,
  },
  {
    nombre: 'el total de burbujas coincide con la suma de sus causas',
    seCumple: ({ contadores, totalBurbujasRegistradas }) =>
      totalBurbujasRegistradas ===
      contadores.burbujasDatos +
        contadores.burbujasCargaUso +
        contadores.burbujasControl +
        contadores.burbujasEstructurales +
        contadores.burbujasSinSegmentar,
  },
];

export const motorDeCanal: Motor<ConfiguracionDeCanal, EstadoDeCanal, AccionDeCanal, SucesoDeCanal> = {
  id: 'lab02/canal',
  iniciar,
  reducir,
  siguiente: (estado) =>
    estado.erroresDeEnsamblado.length > 0 || estado.parada !== null ? null : { tipo: 'ciclo' },
  describir,
  reloj: {
    momento: ({ ciclo }) => ciclo,
    describir: (ciclo) => `ciclo ${String(ciclo)}`,
  },
  narrar,
  piezas: piezasDePrimerNivel,
  examinar,
  invariantes,
};

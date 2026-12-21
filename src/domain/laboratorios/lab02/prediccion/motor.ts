/**
 * Motor de la mesa `prediccion`: ejecuta un programa RISC-V real (o una tira escrita por el lector)
 * y evalúa cada salto condicional, llamada o retorno en el predictor seleccionado.
 */
import type { Invariante, Motor, Narracion, PiezaViva } from '../../nucleo/motor.ts';
import { ensamblar } from '../comun/riscv/ensamblador.ts';
import { crearMaquina, paso as pasoMaquina } from '../comun/riscv/maquina.ts';
import { crearEstadoPredictor, evaluarSalto } from './predictores.ts';
import type {
  AccionDePrediccion,
  ConfiguracionDePrediccion,
  EstadoDePrediccion,
  EventoDeSalto,
  RegistroDePrediccion,
  SucesoDePrediccion,
  TipoDePredictor,
} from './tipos.ts';

const LIMITE_HISTORIAL = 64;
const LIMITE_INDICES_VISIBLES = 24;
const LIMITE_INSTRUCCIONES_DEFECTO = 2000;

const NOMBRE_PREDICTOR: Readonly<Record<TipoDePredictor, string>> = {
  'estatico-tomado': 'Estático (siempre tomado)',
  'estatico-no-tomado': 'Estático (nunca tomado)',
  btfnt: 'Estático BTFNT (atrás tomado, delante no)',
  'un-bit': 'Tabla de un bit',
  'dos-bits': 'Contadores saturados de dos bits',
  gshare: 'Historia global (gshare)',
  tage: 'TAGE reducido con tablas etiquetadas',
};

const ETIQUETA_DOS_BITS = [
  '00 (muy no tomado)',
  '01 (débil no tomado)',
  '10 (débil tomado)',
  '11 (muy tomado)',
] as const;

const hex = (n: number): string => `0x${(n >>> 0).toString(16)}`;

function extraerTiraDePrograma(config: ConfiguracionDePrediccion): {
  readonly tira: readonly EventoDeSalto[];
  readonly errores: readonly { readonly linea: number; readonly mensaje: string }[];
} {
  if (config.tiraManual !== undefined) return { tira: config.tiraManual, errores: [] };
  const ens = ensamblar(config.programa);
  if (!ens.correcto) return { tira: [], errores: ens.errores };
  const { programa } = ens;
  let maquina = crearMaquina(programa, {
    ...(config.datos === undefined ? {} : { datos: config.datos }),
    ...(config.registros === undefined ? {} : { registros: config.registros }),
  });
  const limite = config.limiteDeInstrucciones ?? LIMITE_INSTRUCCIONES_DEFECTO;
  const tira: EventoDeSalto[] = [];
  for (let i = 0; i < limite && maquina.parada === null; i += 1) {
    const paso = pasoMaquina(programa, maquina);
    maquina = paso.maquina;
    const ej = paso.ejecucion;
    if (ej === null) break;
    const ensamblada = programa.instrucciones[ej.indice];
    if (ensamblada === undefined) continue;
    const { instruccion, texto } = ensamblada;
    if (ej.efecto.tipo === 'bifurcacion') {
      tira.push({
        pc: ej.pc,
        destino: ej.efecto.destino,
        tomado: ej.efecto.tomada,
        tipo: 'condicional',
        texto,
      });
    } else if (ej.efecto.tipo === 'salto') {
      if (instruccion.rd === 1) {
        tira.push({
          pc: ej.pc,
          destino: ej.efecto.destino,
          tomado: true,
          tipo: 'llamada',
          texto,
        });
      } else if (instruccion.operacion === 'jalr' && instruccion.rd === 0 && instruccion.rs1 === 1) {
        tira.push({
          pc: ej.pc,
          destino: ej.efecto.destino,
          tomado: true,
          tipo: 'retorno',
          texto,
        });
      }
    }
  }
  return { tira, errores: [] };
}

function iniciar(configuracion: ConfiguracionDePrediccion): EstadoDePrediccion {
  const { tira, errores } = extraerTiraDePrograma(configuracion);
  return {
    procesados: 0,
    aciertos: 0,
    fallos: 0,
    ciclosPerdidos: 0,
    aciertosCondicionales: 0,
    fallosCondicionales: 0,
    aciertosRetorno: 0,
    fallosRetorno: 0,
    indice: 0,
    interno: crearEstadoPredictor(configuracion),
    ultimo: null,
    historial: [],
    indicesBaseVistos: [],
    tira,
    erroresDeEnsamblado: errores,
    configuracion,
  };
}

function procesarEvento(
  estado: EstadoDePrediccion,
  evento: EventoDeSalto,
  avanzarIndice: boolean,
): { readonly estado: EstadoDePrediccion; readonly registro: RegistroDePrediccion; readonly piezasCambiadas: readonly string[] } {
  const ev = evaluarSalto(estado.interno, estado.configuracion, evento);
  const numero = estado.procesados + 1;
  const registro: RegistroDePrediccion = {
    numero,
    evento,
    prediccionTomada: ev.prediccionTomada,
    destinoPredicho: ev.destinoPredicho,
    acerto: ev.acerto,
    fuenteDecision: ev.fuenteDecision,
    indiceUsado: ev.indiceUsado,
    proveedorTage: ev.proveedorTage,
    alternativaTage: ev.alternativaTage,
  };
  const aciertos = estado.aciertos + (ev.acerto ? 1 : 0);
  const fallos = estado.fallos + (ev.acerto ? 0 : 1);
  const ciclosPerdidos = fallos * estado.configuracion.penalizacionFallo;
  const aciertosCondicionales =
    estado.aciertosCondicionales + (evento.tipo === 'condicional' && ev.acerto ? 1 : 0);
  const fallosCondicionales =
    estado.fallosCondicionales + (evento.tipo === 'condicional' && !ev.acerto ? 1 : 0);
  const aciertosRetorno = estado.aciertosRetorno + (evento.tipo === 'retorno' && ev.acerto ? 1 : 0);
  const fallosRetorno = estado.fallosRetorno + (evento.tipo === 'retorno' && !ev.acerto ? 1 : 0);

  let indicesBaseVistos = estado.indicesBaseVistos;
  const usaTablaBase =
    evento.tipo === 'condicional' &&
    ev.indiceUsado >= 0 &&
    (estado.configuracion.predictor === 'un-bit' ||
      estado.configuracion.predictor === 'dos-bits' ||
      estado.configuracion.predictor === 'gshare' ||
      (estado.configuracion.predictor === 'tage' && ev.proveedorTage === 0));
  if (
    usaTablaBase &&
    !indicesBaseVistos.includes(ev.indiceUsado) &&
    indicesBaseVistos.length < LIMITE_INDICES_VISIBLES
  ) {
    indicesBaseVistos = [...indicesBaseVistos, ev.indiceUsado].toSorted((a, b) => a - b);
  }

  const piezasCambiadas: string[] = ['flujo', 'contadores'];
  if (ev.estado.historiaGlobal !== estado.interno.historiaGlobal && usaHistoria(estado.configuracion.predictor)) {
    piezasCambiadas.push('historia-global');
  }
  if (ev.estado.ras.length !== estado.interno.ras.length || ev.estado.ras.at(-1) !== estado.interno.ras.at(-1)) {
    piezasCambiadas.push('pila-ras');
  }

  return {
    estado: {
      ...estado,
      procesados: numero,
      aciertos,
      fallos,
      ciclosPerdidos,
      aciertosCondicionales,
      fallosCondicionales,
      aciertosRetorno,
      fallosRetorno,
      indice: avanzarIndice ? estado.indice + 1 : estado.indice,
      interno: ev.estado,
      ultimo: registro,
      historial: [...estado.historial, registro].slice(-LIMITE_HISTORIAL),
      indicesBaseVistos,
    },
    registro,
    piezasCambiadas,
  };
}

const usaHistoria = (predictor: TipoDePredictor): boolean => predictor === 'gshare' || predictor === 'tage';

function reducir(estado: EstadoDePrediccion, accion: AccionDePrediccion): {
  readonly estado: EstadoDePrediccion;
  readonly sucesos: readonly SucesoDePrediccion[];
} {
  if (estado.erroresDeEnsamblado.length > 0) {
    const err = estado.erroresDeEnsamblado[0];
    return {
      estado,
      sucesos: [
        {
          tipo: 'programa-con-errores',
          linea: err?.linea ?? 1,
          mensaje: err?.mensaje ?? 'El programa contiene errores de ensamblado.',
        },
      ],
    };
  }

  switch (accion.tipo) {
    case 'procesar': {
      const evento = estado.tira[estado.indice];
      if (evento === undefined) {
        return { estado, sucesos: [{ tipo: 'tira-terminada', procesados: estado.procesados }] };
      }
      const res = procesarEvento(estado, evento, true);
      return {
        estado: res.estado,
        sucesos: [
          {
            tipo: 'salto-evaluado',
            registro: res.registro,
            penalizacion: res.registro.acerto ? 0 : estado.configuracion.penalizacionFallo,
            piezasCambiadas: res.piezasCambiadas,
          },
        ],
      };
    }
    case 'avanzar-lote': {
      const n = Math.min(Math.max(Math.floor(accion.cantidad), 1), 64);
      let actual = estado;
      let cuantos = 0;
      for (let i = 0; i < n; i += 1) {
        const evento = actual.tira[actual.indice];
        if (evento === undefined) break;
        actual = procesarEvento(actual, evento, true).estado;
        cuantos += 1;
      }
      if (cuantos === 0) {
        return { estado, sucesos: [{ tipo: 'tira-terminada', procesados: estado.procesados }] };
      }
      return {
        estado: actual,
        sucesos: [
          {
            tipo: 'lote-evaluado',
            cuantos,
            aciertosNuevos: actual.aciertos - estado.aciertos,
            fallosNuevos: actual.fallos - estado.fallos,
            procesadosTotal: actual.procesados,
          },
        ],
      };
    }
    case 'inyectar-salto': {
      const pc = accion.pc === undefined || !Number.isFinite(accion.pc) ? 0x1010 : (accion.pc & ~3) >>> 0;
      const evento: EventoDeSalto = {
        pc,
        destino: pc >= 0x1008 ? pc - 8 : pc + 8,
        tomado: accion.tomado,
        tipo: 'condicional',
        texto: accion.tomado ? 'salto manual (tomado)' : 'salto manual (no tomado)',
      };
      const res = procesarEvento(estado, evento, false);
      return {
        estado: res.estado,
        sucesos: [
          {
            tipo: 'salto-evaluado',
            registro: res.registro,
            penalizacion: res.registro.acerto ? 0 : estado.configuracion.penalizacionFallo,
            piezasCambiadas: res.piezasCambiadas,
          },
        ],
      };
    }
  }
}

function describir(accion: AccionDePrediccion, estado: EstadoDePrediccion): string {
  switch (accion.tipo) {
    case 'procesar':
      return `Evaluar el salto ${String(estado.procesados + 1)}`;
    case 'avanzar-lote':
      return `Evaluar hasta ${String(Math.min(Math.max(Math.floor(accion.cantidad), 1), 64))} saltos seguidos`;
    case 'inyectar-salto':
      return accion.tomado ? 'Inyectar un salto tomado' : 'Inyectar un salto no tomado';
  }
}

function narrar(suceso: SucesoDePrediccion): Narracion {
  switch (suceso.tipo) {
    case 'salto-evaluado': {
      const { registro, penalizacion, piezasCambiadas } = suceso;
      const { evento } = registro;
      if (evento.tipo === 'llamada') {
        return {
          texto: `Salto ${String(registro.numero)} (\`${evento.texto}\` en ${hex(evento.pc)}): llamada hacia ${hex(evento.destino)}; se guarda el retorno ${hex(evento.pc + 4)} (${registro.fuenteDecision}).`,
          piezas: piezasCambiadas,
        };
      }
      if (evento.tipo === 'retorno') {
        const resultado = registro.acerto
          ? `acierto al volver a ${hex(evento.destino)}`
          : `fallo (predijo ${hex(registro.destinoPredicho)}, volvió a ${hex(evento.destino)}; pierde ${String(penalizacion)} ciclos)`;
        return {
          texto: `Salto ${String(registro.numero)} (\`${evento.texto}\`): ${resultado}, decidido por ${registro.fuenteDecision}.`,
          piezas: piezasCambiadas,
        };
      }
      const apuesta = registro.prediccionTomada ? 'tomado' : 'no tomado';
      const real = evento.tomado ? 'tomado' : 'no tomado';
      const veredicto = registro.acerto
        ? 'acierto'
        : `fallo (pierde ${String(penalizacion)} ciclos)`;
      return {
        texto: `Salto ${String(registro.numero)} (\`${evento.texto}\` en ${hex(evento.pc)}): predijo ${apuesta}, salió ${real} (${veredicto}, según ${registro.fuenteDecision}).`,
        piezas: piezasCambiadas,
      };
    }
    case 'lote-evaluado':
      return {
        texto: `Se evalúan ${String(suceso.cuantos)} ${suceso.cuantos === 1 ? 'salto' : 'saltos'} (${String(suceso.aciertosNuevos)} aciertos y ${String(suceso.fallosNuevos)} fallos), hasta un total de ${String(suceso.procesadosTotal)}.`,
        piezas: ['flujo', 'contadores'],
      };
    case 'tira-terminada':
      return {
        texto: `Ya no quedan más saltos en la tira tras evaluar ${String(suceso.procesados)}.`,
      };
    case 'programa-con-errores':
      return {
        texto: `No se puede extraer la tira de saltos porque la línea ${String(suceso.linea)} tiene un error: ${suceso.mensaje}`,
      };
  }
}

function piezasDePrimerNivel(): readonly string[] {
  return ['flujo', 'predictor', 'pila-ras', 'contadores'];
}

function describirContadorBase(predictor: TipoDePredictor, valor: number): string {
  if (predictor === 'un-bit') return valor === 1 ? '1 (tomado)' : '0 (no tomado)';
  return ETIQUETA_DOS_BITS[valor] ?? String(valor);
}

function examinar(estado: EstadoDePrediccion, id: string): PiezaViva | null {
  const { configuracion, interno } = estado;

  if (id === 'flujo') {
    const proximo = estado.tira[estado.indice];
    const restantes = Math.max(estado.tira.length - estado.indice, 0);
    return {
      id,
      padre: null,
      nombre: 'Tira de saltos',
      valor:
        proximo === undefined
          ? `${String(estado.procesados)} evaluados (tira completa)`
          : `${String(estado.procesados)} evaluados, quedan ${String(restantes)}`,
      explicacion:
        proximo === undefined
          ? 'Se han recorrido todos los saltos de la tira; todavía puedes inyectar saltos manuales para probar el predictor.'
          : `El siguiente salto en la tira es \`${proximo.texto}\` en ${hex(proximo.pc)}.`,
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'predictor',
          explicacion: 'Entrega cada dirección de salto antes de conocer su resultado real.',
        },
      ],
    };
  }

  if (id === 'predictor') {
    const partes: string[] = [];
    if (usaHistoria(configuracion.predictor)) partes.push('historia-global');
    if (
      configuracion.predictor === 'un-bit' ||
      configuracion.predictor === 'dos-bits' ||
      configuracion.predictor === 'gshare' ||
      configuracion.predictor === 'tage'
    ) {
      partes.push('tabla-base');
    }
    if (configuracion.predictor === 'tage') {
      interno.tablasTage.forEach((_, idx) => {
        partes.push(`tabla-tage-${String(idx + 1)}`);
      });
    }
    return {
      id,
      padre: null,
      nombre: NOMBRE_PREDICTOR[configuracion.predictor],
      valor: estado.ultimo === null ? 'Listo para apostar' : estado.ultimo.fuenteDecision,
      explicacion:
        'Aposta antes de ejecutar cada salto y actualiza sus contadores cuando llega el resultado real.',
      partes,
      relaciones: [
        {
          tipo: 'controla',
          hacia: 'flujo',
          explicacion: 'Decide qué dirección sigue buscando el procesador mientras el salto se resuelve.',
        },
      ],
    };
  }

  if (id === 'historia-global' && usaHistoria(configuracion.predictor)) {
    const ancho = configuracion.predictor === 'tage' ? 16 : Math.min(configuracion.bitsHistoria, 16);
    const mascara = (1 << ancho) - 1;
    const binario = (interno.historiaGlobal & mascara).toString(2).padStart(ancho, '0');
    return {
      id,
      padre: 'predictor',
      nombre: 'Registro de historia global',
      valor: binario,
      explicacion:
        'Guarda los resultados recientes de los últimos saltos condicionales (1 tomado, 0 no tomado) para detectar correlaciones.',
      partes: [],
      relaciones: [],
    };
  }

  if (
    id === 'tabla-base' &&
    (configuracion.predictor === 'un-bit' ||
      configuracion.predictor === 'dos-bits' ||
      configuracion.predictor === 'gshare' ||
      configuracion.predictor === 'tage')
  ) {
    return {
      id,
      padre: 'predictor',
      nombre: configuracion.predictor === 'tage' ? 'Tabla base T0' : 'Tabla de contadores',
      valor: `${String(interno.tablaBase.length)} entradas (${String(estado.indicesBaseVistos.length)} usadas)`,
      explicacion:
        configuracion.predictor === 'un-bit'
          ? 'Cada entrada guarda un único bit con el último resultado del salto que cayó en ella.'
          : 'Cada entrada guarda un contador saturado de dos bits que exige dos fallos seguidos para cambiar de opinión.',
      partes: estado.indicesBaseVistos.map((idx) => `entrada-base-${String(idx)}`),
      relaciones: [],
    };
  }

  const matchEntradaBase = /^entrada-base-(0|[1-9]\d*)$/u.exec(id);
  if (matchEntradaBase !== null) {
    const idx = Number(matchEntradaBase[1]);
    if (!estado.indicesBaseVistos.includes(idx)) return null;
    const valor = interno.tablaBase[idx] ?? 0;
    return {
      id,
      padre: 'tabla-base',
      nombre: `Entrada ${String(idx)}`,
      valor: describirContadorBase(configuracion.predictor, valor),
      explicacion: `Estado actual del contador en la posición ${String(idx)} de la tabla.`,
      partes: [],
      relaciones: [],
    };
  }

  const matchTage = /^tabla-tage-([1-9]\d*)$/u.exec(id);
  if (matchTage !== null && configuracion.predictor === 'tage') {
    const num = Number(matchTage[1]);
    const tabla = interno.tablasTage[num - 1];
    if (tabla === undefined) return null;
    const ocupadas = tabla.entradas.filter((e) => e.valida).length;
    const fueProveedor = estado.ultimo?.proveedorTage === num;
    return {
      id,
      padre: 'predictor',
      nombre: `Tabla T${String(num)} (historia ${String(tabla.longitudHistoria)})`,
      valor: fueProveedor
        ? `${String(ocupadas)} entradas válidas (decidió el último salto)`
        : `${String(ocupadas)} entradas válidas`,
      explicacion: `Tabla etiquetada indexada con ${String(tabla.longitudHistoria)} bits de historia global; si coincide la etiqueta, prevalece sobre las tablas más cortas.`,
      partes: [],
      relaciones: [],
    };
  }

  if (id === 'pila-ras') {
    const cima = interno.ras.at(-1);
    return {
      id,
      padre: null,
      nombre: 'Pila de retornos (RAS)',
      valor: !configuracion.usarRas
        ? 'Desactivada (los retornos usan BTB)'
        : cima === undefined
          ? `Vacía (capacidad ${String(configuracion.tamanoRas)})`
          : `Cima ${hex(cima)} (${String(interno.ras.length)} de ${String(configuracion.tamanoRas)})`,
      explicacion: configuracion.usarRas
        ? 'Cada llamada apila la dirección siguiente y cada retorno extrae la cima para predecir adónde vuelve la función.'
        : 'Está apagada: los retornos consultan la BTB, que solo recuerda el último destino de ese `ret`.',
      partes: [],
      relaciones: [],
    };
  }

  if (id === 'contadores') {
    const tasa =
      estado.procesados > 0 ? `${((100 * estado.aciertos) / estado.procesados).toFixed(1)} %` : 'sin datos';
    return {
      id,
      padre: null,
      nombre: 'Aciertos y penalización',
      valor: `${String(estado.aciertos)}/${String(estado.procesados)} (${tasa}), ${String(estado.ciclosPerdidos)} ciclos perdidos`,
      explicacion: `Resume los saltos acertados, los fallados y los ciclos perdidos a razón de ${String(configuracion.penalizacionFallo)} ciclos por fallo.`,
      partes: [],
      relaciones: [],
    };
  }

  return null;
}

const invariantes: readonly Invariante<EstadoDePrediccion>[] = [
  {
    nombre: 'aciertos más fallos coincide con los saltos procesados',
    seCumple: ({ aciertos, fallos, procesados }) => aciertos >= 0 && fallos >= 0 && aciertos + fallos === procesados,
  },
  {
    nombre: 'los ciclos perdidos son los fallos por la penalización',
    seCumple: ({ fallos, ciclosPerdidos, configuracion }) =>
      ciclosPerdidos === fallos * configuracion.penalizacionFallo,
  },
  {
    nombre: 'todos los contadores están dentro de su intervalo de saturación',
    seCumple: ({ interno, configuracion }) => {
      const maxBase = configuracion.predictor === 'un-bit' ? 1 : 3;
      if (interno.tablaBase.some((v) => v < 0 || v > maxBase)) return false;
      for (const tabla of interno.tablasTage) {
        if (tabla.entradas.some((e) => e.contador < 0 || e.contador > 7 || e.util < 0 || e.util > 3)) {
          return false;
        }
      }
      return true;
    },
  },
  {
    nombre: 'la pila de retornos no supera su capacidad',
    seCumple: ({ interno, configuracion }) => interno.ras.length <= Math.max(configuracion.tamanoRas, 0),
  },
];

export const motorDePrediccion: Motor<
  ConfiguracionDePrediccion,
  EstadoDePrediccion,
  AccionDePrediccion,
  SucesoDePrediccion
> = {
  id: 'lab02/prediccion',
  iniciar,
  reducir,
  siguiente: (estado) =>
    estado.erroresDeEnsamblado.length > 0 || estado.indice >= estado.tira.length ? null : { tipo: 'procesar' },
  describir,
  reloj: {
    momento: ({ procesados }) => procesados,
    describir: (n) => `salto ${String(n)}`,
  },
  narrar,
  piezas: piezasDePrimerNivel,
  examinar,
  invariantes,
};

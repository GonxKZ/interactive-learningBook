/**
 * Un formato de coma flotante con los bits que elija el lector, y un número que se guarda en él paso a paso:
 * su ventana, su sitio dentro de ella, los dos vecinos, el elegido y los bits.
 */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { ordenDeBits, ordenInfinito, valorDeOrden } from '../../numeros/formato.ts';
import type { Bits, Formato, Modo } from '../../numeros/formato.ts';
import { CERO, clave, deClave, negar } from '../../numeros/racional.ts';
import {
  FASES,
  calcularGuardado,
  calcularVecinos,
  esCero,
  escritoDe,
  falloDe,
  guardar,
  noPasaDeMedia,
  nombrar,
  valorEscrito,
} from './lectura.ts';
import type { Estado, Fase, Guardado } from './lectura.ts';
import { examinar, largoDe, piezas, todasLasPiezas } from './piezas.ts';
import type { Campo } from './piezas.ts';
import {
  LO_QUE_TOCA,
  contarBits,
  contarEleccion,
  contarPunto,
  contarVecinos,
  contarVentana,
} from './relato.ts';

export type { Estado } from './lectura.ts';

export interface Configuracion {
  /** Bits del exponente, de 2 a 8. */
  readonly exponente: number;
  /** Bits de la fracción, de 1 a 23. */
  readonly fraccion: number;
  readonly subnormales: boolean;
  readonly modo: Modo;
  /** Lo que escribe el lector: «0,1», «1e-3», «1/3». */
  readonly valor: string;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'escribir'; readonly texto: string }
  /** Pasar al número del formato que está justo al lado en la recta. */
  | { readonly tipo: 'vecino'; readonly hacia: 'arriba' | 'abajo' }
  /** Cambiar un bit de lo guardado. El lugar 0 es el de la derecha del campo. */
  | { readonly tipo: 'bit'; readonly campo: Campo; readonly lugar: number };

export interface Suceso {
  readonly tipo: Exclude<Fase, 'escrito'> | 'escribe' | 'cambia' | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly string[];
}

type Paso = Transicion<Estado, Suceso>;

function acotar(valor: number, menor: number, mayor: number): number {
  return Number.isNaN(valor) ? menor : Math.min(mayor, Math.max(menor, Math.round(valor)));
}

function empezar(formato: Formato, modo: Modo, texto: string): Estado {
  const exacto = valorEscrito(texto);
  const menosCero = esCero(exacto) && /^\s*[-−]/u.test(texto);
  return { formato, modo, exacto, menosCero, fase: 'escrito', vecinos: null, resultado: null };
}

const iniciar = ({ exponente, fraccion, subnormales, modo, valor }: Configuracion): Estado =>
  empezar(
    { exponente: acotar(exponente, 2, 8), fraccion: acotar(fraccion, 1, 23), subnormales },
    modo,
    valor,
  );

const noProcede = (estado: Estado, texto: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', texto, piezas: [] }],
});

const SIN_NUMERO = 'Eso no se puede leer como un número. Escríbelo con cifras, como 6,5 o 1e-3.';
const SIN_GUARDAR = 'Todavía no hay nada guardado. Avanza hasta que aparezcan los bits.';

/** El paso, con todas las piezas que se ven distintas antes y después. */
function dar(antes: Estado, estado: Estado, tipo: Suceso['tipo'], texto: string): Paso {
  const ids = [...new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)])];
  const cambiadas = ids.filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ tipo, texto, piezas: cambiadas }] };
}

function avanzar(estado: Estado): Paso {
  if (estado.fase === 'guardado') {
    return noProcede(estado, 'Ya está guardado. Escribe otro número o cambia algún bit.');
  }
  if (estado.exacto === null) return noProcede(estado, SIN_NUMERO);
  const numero = deClave(estado.exacto);
  const fase = FASES[FASES.indexOf(estado.fase) + 1] ?? 'guardado';
  const vecinos = estado.vecinos ?? calcularVecinos(estado.formato, numero);
  const guardado = estado.resultado ?? calcularGuardado(estado, numero);
  const seguir = (cambios: Partial<Estado>, tipo: Suceso['tipo'], texto: string): Paso =>
    dar(estado, { ...estado, fase, ...cambios }, tipo, texto);
  switch (fase) {
    case 'escrito':
    case 'ventana':
      return seguir({}, 'ventana', contarVentana(estado));
    case 'punto':
      return seguir({}, 'punto', contarPunto(estado));
    case 'vecinos':
      return seguir({ vecinos }, 'vecinos', contarVecinos(estado, vecinos));
    case 'elegido':
      return seguir({ resultado: guardado }, 'elegido', contarEleccion(estado, vecinos, guardado));
    case 'guardado':
      return seguir({}, 'guardado', contarBits(estado, guardado));
  }
}

/** El estado al que se habría llegado escribiendo ese número y avanzando hasta el final. */
function yaGuardado(estado: Estado, guardado: Guardado): Estado {
  const orden = BigInt(guardado.orden);
  // Sin subnormales, sus patrones se leen como cero.
  const valor = valorDeOrden(estado.formato, orden) ?? CERO;
  const esNumero = orden < ordenInfinito(estado.formato);
  const exacto = esNumero ? clave(guardado.negativo ? negar(valor) : valor) : null;
  return {
    ...estado,
    exacto,
    menosCero: esCero(exacto) && guardado.negativo,
    fase: 'guardado',
    vecinos: { abajo: guardado.orden, arriba: guardado.orden },
    resultado: guardado,
  };
}

function cambiarA(estado: Estado, guardado: Guardado): Paso {
  const { signo, exponente, fraccion } = guardado.bits;
  const vale = nombrar(estado.formato, guardado.negativo, guardado.orden);
  const texto = `Ahora los bits son \`${signo} ${exponente} ${fraccion}\`, que es ${vale}.`;
  return dar(estado, yaGuardado(estado, guardado), 'cambia', texto);
}

function irAlVecino(estado: Estado, hacia: 'arriba' | 'abajo'): Paso {
  const { formato, resultado } = estado;
  if (estado.fase !== 'guardado' || resultado === null) return noProcede(estado, SIN_GUARDAR);
  const orden = BigInt(resultado.orden);
  const infinito = ordenInfinito(formato);
  if (orden > infinito) {
    return noProcede(estado, 'Un `NaN` no tiene vecinos, porque no está en ningún sitio de la recta.');
  }
  const seAleja = (hacia === 'arriba') !== resultado.negativo;
  if (seAleja && orden === infinito) {
    return noProcede(estado, `Más allá de ${resultado.negativo ? '−∞' : '+∞'} no hay ningún número.`);
  }
  // Sin subnormales, los patrones que lo serían se leen como cero y hay que saltarlos.
  const primeraVentana = 1n << BigInt(formato.fraccion);
  const enElCero = orden === 0n || (!formato.subnormales && orden < primeraVentana);
  const primero = formato.subnormales ? 1n : primeraVentana;
  if (enElCero) return cambiarA(estado, guardar(formato, hacia === 'abajo', primero));
  const siguiente = seAleja ? orden + 1n : orden === primero ? 0n : orden - 1n;
  return cambiarA(estado, guardar(formato, resultado.negativo, siguiente));
}

function cambiarBit(estado: Estado, campo: Campo, lugar: number): Paso {
  const { formato, resultado } = estado;
  if (estado.fase !== 'guardado' || resultado === null) return noProcede(estado, SIN_GUARDAR);
  const largo = largoDe(formato, campo);
  if (!Number.isInteger(lugar) || lugar < 0 || lugar >= largo) {
    return noProcede(estado, 'Ese campo no tiene ningún bit en ese lugar.');
  }
  const antes = resultado.bits[campo];
  const cual = largo - 1 - lugar;
  const cambiado = `${antes.slice(0, cual)}${antes.charAt(cual) === '1' ? '0' : '1'}${antes.slice(cual + 1)}`;
  const bits: Bits = { ...resultado.bits, [campo]: cambiado };
  return cambiarA(estado, guardar(formato, bits.signo === '1', ordenDeBits(bits)));
}

function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(estado);
    case 'escribir': {
      const nuevo = empezar(estado.formato, estado.modo, accion.texto);
      if (nuevo.exacto === null) return noProcede(estado, SIN_NUMERO);
      const texto = `Ahora el número es ${escritoDe(nuevo) ?? ''}. Falta guardarlo.`;
      return dar(estado, nuevo, 'escribe', texto);
    }
    case 'vecino':
      return irAlVecino(estado, accion.hacia);
    case 'bit':
      return cambiarBit(estado, accion.campo, accion.lugar);
  }
}

function describir(accion: Accion, { fase }: Estado): string {
  switch (accion.tipo) {
    case 'avanzar': {
      const siguiente = FASES[FASES.indexOf(fase) + 1];
      return siguiente === undefined || siguiente === 'escrito' ? 'Seguir' : LO_QUE_TOCA[siguiente];
    }
    case 'escribir':
      return `Escribir otro número, «${accion.texto.trim() || 'vacío'}»`;
    case 'vecino':
      return accion.hacia === 'arriba' ? 'Pasar al número siguiente' : 'Pasar al número anterior';
    case 'bit': {
      const donde = { signo: 'el signo', exponente: 'el exponente', fraccion: 'la fracción' }[accion.campo];
      return accion.campo === 'signo'
        ? 'Cambiar el bit de signo'
        : `Cambiar en ${donde} el bit ${String(accion.lugar)}`;
    }
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-formato-a-medida',
  iniciar,
  reducir,
  siguiente: ({ fase, exacto }) => (fase === 'guardado' || exacto === null ? null : { tipo: 'avanzar' }),
  describir,
  narrar: ({ texto, piezas: tocadas }) => (tocadas.length === 0 ? { texto } : { texto, piezas: tocadas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'lo guardado es uno de los dos vecinos del número',
      seCumple: ({ vecinos, resultado }) =>
        resultado === null || (vecinos !== null && [vecinos.abajo, vecinos.arriba].includes(resultado.orden)),
    },
    {
      nombre: 'al redondear al más cercano, el error no pasa de media ulp',
      // En el hueco que dejan los subnormales al quitarlos, la distancia al más cercano es mucho mayor.
      exigible: ({ formato, modo }) => formato.subnormales && modo === 'al-par',
      seCumple: (estado) => {
        const fallo = falloDe(estado);
        return fallo === null || noPasaDeMedia(fallo);
      },
    },
    {
      nombre: 'los bits, leídos otra vez, dan el número guardado',
      seCumple: ({ resultado }) =>
        resultado === null ||
        (ordenDeBits(resultado.bits) === BigInt(resultado.orden) &&
          (resultado.bits.signo === '1') === resultado.negativo),
    },
  ],
};

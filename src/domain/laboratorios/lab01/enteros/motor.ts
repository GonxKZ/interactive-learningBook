/**
 * Motor de la mesa `enteros` del laboratorio 1: unos mismos bits que son a la vez un número sin signo, un
 * número con signo, el operando de una instrucción de x86-64 y un valor de C.
 *
 * Los pasos los da `cuenta.ts`; las banderas salen de `maquina.ts`, contrastado con un procesador de
 * verdad, y lo que dice el lenguaje, de `lenguaje.ts`, contrastado con GCC, Clang y UBSan.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { bitDe, cabe, leerConSigno, leerLiteral, patronDe } from '../comun/bits.ts';
import { piezasCambiadas } from '../comun/piezas.ts';
import {
  avanzar,
  empezar,
  giroDe,
  invarianteDeLaCuenta,
  type Final,
  type OperacionDeEnteros,
} from './cuenta.ts';
import type { AccionDeEnteros, ConfiguracionDeEnteros, EstadoDeEnteros, SucesoDeEnteros } from './estado.ts';
import { tipoC, type AnchuraC } from './lenguaje.ts';
import { ejecutar, type Banderas } from './maquina.ts';
import { examinar, raices } from './piezas.ts';
import { describir, instruccionDe, narrar } from './textos.ts';
import { veredictoEnC } from './veredicto.ts';

type Paso = Transicion<EstadoDeEnteros, SucesoDeEnteros>;

const APAGADAS: Banderas = { cf: 0, of: 0, sf: 0, zf: 0 };

/** A cuántos bits se ensancha o se recorta; `null` si no se puede. */
function destinoDe(
  operacion: OperacionDeEnteros,
  anchura: AnchuraC,
  hasta: AnchuraC | undefined,
): AnchuraC | null {
  if (operacion === 'movsx' || operacion === 'movzx') {
    const destino = hasta ?? (anchura < 32 ? 32 : 64);
    return destino > anchura ? destino : null;
  }
  if (operacion === 'truncar') {
    const destino = hasta ?? (anchura === 64 ? 32 : 8);
    return destino < anchura ? destino : null;
  }
  return anchura;
}

type Preparacion = Pick<
  EstadoDeEnteros,
  'anchura' | 'anchuraResultado' | 'operacion' | 'a' | 'b' | 'signoA' | 'signoB'
>;

/** La cuenta lista para empezar. Las banderas siguen como las dejó la anterior: nadie las borra. */
function preparar(preparacion: Preparacion, banderas: Banderas): EstadoDeEnteros {
  const { anchura, anchuraResultado, operacion, a, b, signoA, signoB } = preparacion;
  return {
    anchura,
    anchuraResultado,
    operacion,
    a,
    b,
    signoA,
    signoB,
    cuenta: empezar({ operacion, anchura, a, b, hasta: anchuraResultado }),
    final: null,
    banderasAntes: banderas,
    banderas,
    veredicto: veredictoEnC(preparacion),
  };
}

function iniciar({
  anchura,
  hasta,
  operacion,
  a,
  b,
  signoA,
  signoB,
}: ConfiguracionDeEnteros): EstadoDeEnteros {
  const preparacion = { anchura, a: patronDe(a, anchura), b: patronDe(b, anchura), signoA, signoB };
  const destino = destinoDe(operacion, anchura, hasta);
  // Una configuración imposible, como ensanchar 64 bits, se queda en no hacer nada con A.
  return destino === null
    ? preparar({ ...preparacion, operacion: 'or', b: 0n, anchuraResultado: anchura }, APAGADAS)
    : preparar({ ...preparacion, operacion, anchuraResultado: destino }, APAGADAS);
}

const noProcede = (estado: EstadoDeEnteros, motivo: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function banderasAlAcabar(estado: EstadoDeEnteros, final: Final): Banderas {
  const { operacion, anchura, anchuraResultado, a, b, banderasAntes } = estado;
  if (operacion === 'truncar' || final.excepcion) return banderasAntes;
  return ejecutar(operacion, anchura, a, b, banderasAntes, anchuraResultado).banderas;
}

function darUnPaso(estado: EstadoDeEnteros): Paso {
  const { operacion, anchura, anchuraResultado, a, b, veredicto } = estado;
  if (estado.final !== null) {
    return noProcede(
      estado,
      'La cuenta ya ha terminado. Cambia un bit o elige otra operación para hacer otra.',
    );
  }
  const { cuenta, movimiento, final } = avanzar(estado.cuenta, anchura);
  const hecho: SucesoDeEnteros = { tipo: 'movimiento', operacion, anchura, movimiento };
  if (final === null) return { estado: { ...estado, cuenta }, sucesos: [hecho] };
  const banderas = banderasAlAcabar(estado, final);
  return {
    estado: { ...estado, cuenta, final, banderas },
    sucesos: [
      hecho,
      { tipo: 'terminada', cuenta: { operacion, anchura, anchuraResultado, a, b, final, banderas } },
      { tipo: 'lenguaje', veredicto },
    ],
  };
}

function completar(estado: EstadoDeEnteros): Paso {
  if (estado.final !== null) return noProcede(estado, 'La cuenta ya ha terminado: no quedan pasos.');
  let paso = darUnPaso(estado);
  while (paso.estado.final === null) paso = darUnPaso(paso.estado);
  return { estado: paso.estado, sucesos: paso.sucesos.slice(-2) };
}

function conOperando(estado: EstadoDeEnteros, operando: 'a' | 'b', patron: bigint): EstadoDeEnteros {
  return preparar({ ...estado, [operando]: patron }, estado.banderas);
}

function actuar(estado: EstadoDeEnteros, accion: AccionDeEnteros): Paso {
  const { anchura } = estado;
  switch (accion.tipo) {
    case 'paso':
      return darUnPaso(estado);
    case 'completar':
      return completar(estado);
    case 'reiniciar':
      return {
        estado: preparar(estado, estado.banderasAntes),
        sucesos: [{ tipo: 'desde-el-principio' }],
      };
    case 'alternar-bit': {
      const { operando, posicion } = accion;
      if (!Number.isInteger(posicion) || posicion < 0 || posicion >= anchura) {
        return noProcede(estado, `Los bits van del 0 al ${anchura - 1}: no hay un bit ${posicion}.`);
      }
      const patron = estado[operando] ^ (1n << BigInt(posicion));
      return {
        estado: conOperando(estado, operando, patron),
        sucesos: [{ tipo: 'operando-cambiado', operando, posicion, patron, anchura, recortado: null }],
      };
    }
    case 'escribir': {
      const { operando, texto } = accion;
      const valor = leerLiteral(texto);
      if (valor === null) {
        const limpio = texto.trim().replaceAll('`', '');
        return noProcede(
          estado,
          limpio === ''
            ? 'No hay ningún número escrito. Vale en decimal, en hexadecimal con 0x o en binario con 0b.'
            : `\`${limpio}\` no es un número entero. Vale en decimal, en hexadecimal con 0x o en binario con 0b.`,
        );
      }
      const patron = patronDe(valor, anchura);
      const entero = cabe(valor, anchura, 'sin-signo') || cabe(valor, anchura, 'con-signo');
      return {
        estado: conOperando(estado, operando, patron),
        sucesos: [
          {
            tipo: 'operando-cambiado',
            operando,
            posicion: null,
            patron,
            anchura,
            recortado: entero ? null : valor,
          },
        ],
      };
    }
    case 'cambiar-operacion': {
      const { operacion, hasta } = accion;
      const anchuraResultado = destinoDe(operacion, anchura, hasta);
      if (anchuraResultado === null) {
        return noProcede(
          estado,
          operacion === 'truncar'
            ? `A tiene ${anchura} bits y no se puede recortar a tantos.`
            : `${instruccionDe(operacion)} ensancha, y A ya tiene ${anchura} bits.`,
        );
      }
      return {
        estado: preparar({ ...estado, operacion, anchuraResultado }, estado.banderas),
        sucesos: [{ tipo: 'operacion-elegida', operacion }],
      };
    }
    case 'cambiar-signo': {
      const { operando, signo } = accion;
      const conSignos = {
        ...estado,
        ...(operando === 'a' ? { signoA: signo } : { signoB: signo }),
      };
      return {
        estado: { ...conSignos, veredicto: veredictoEnC(conSignos) },
        sucesos: [{ tipo: 'tipo-cambiado', operando, nombre: tipoC(anchura, signo).nombre }],
      };
    }
  }
}

/** Apunta en el último suceso las piezas que han cambiado, para que cada una pueda decir qué paso la dejó así. */
function reducir(antes: EstadoDeEnteros, accion: AccionDeEnteros): Paso {
  const { estado, sucesos } = actuar(antes, accion);
  if (estado === antes) return { estado, sucesos };
  const piezas = piezasCambiadas(antes, estado, raices, examinar);
  return {
    estado,
    sucesos: sucesos.map((suceso, indice) =>
      indice === sucesos.length - 1 && piezas.length > 0 ? { ...suceso, piezas } : suceso,
    ),
  };
}

export const motorDeEnteros: Motor<
  ConfiguracionDeEnteros,
  EstadoDeEnteros,
  AccionDeEnteros,
  SucesoDeEnteros
> = {
  id: 'lab01/enteros',
  iniciar,
  reducir,
  siguiente: ({ final }) => (final === null ? { tipo: 'paso' } : null),
  describir,
  narrar,
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre:
        'lo que lleva hecho la cuenta es exacto: sumar, multiplicar o dividir a medias da siempre lo que toca',
      seCumple: ({ cuenta, anchura, a, b }) => invarianteDeLaCuenta(cuenta, anchura, a, b),
    },
    {
      nombre: 'con signo o sin él, la aguja acaba en la misma marca',
      seCumple: ({ cuenta, anchura }) => {
        const giro = giroDe(cuenta, anchura);
        return giro === null || patronDe(giro.sinSigno, anchura) === patronDe(giro.conSigno, anchura);
      },
    },
    {
      nombre: 'al terminar, los bits y las banderas son los que deja el procesador',
      seCumple: ({ final, operacion, anchura, anchuraResultado, a, b, banderas, banderasAntes }) => {
        if (final === null || operacion === 'truncar') return true;
        const real = ejecutar(operacion, anchura, a, b, banderasAntes, anchuraResultado);
        return (
          final.resultado === real.resultado &&
          final.otraMitad === real.alto &&
          final.excepcion === real.excepcion &&
          banderas.cf === real.banderas.cf &&
          banderas.of === real.banderas.of &&
          banderas.sf === real.banderas.sf &&
          banderas.zf === real.banderas.zf
        );
      },
    },
    {
      nombre: 'el bit de signo del resultado y la bandera de signo dicen lo mismo después de sumar o restar',
      seCumple: ({ final, cuenta, banderas, anchura }) =>
        final === null ||
        cuenta.clase !== 'sumar' ||
        (banderas.sf === bitDe(cuenta.suma, anchura - 1) &&
          banderas.zf === (leerConSigno(cuenta.suma, anchura) === 0n ? 1 : 0)),
    },
  ],
};

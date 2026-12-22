/** El instrumento «cambio de base»: un entero, sus bits, su hexadecimal y la cuenta que lleva de uno a otro. */
import type { PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuadra, METODOS, narrarPaso, pasoSiguiente, pesoDe } from './cuenta.ts';
import type { AccionDeBase, ConfiguracionDeBase, EstadoDeBase, SucesoDeBase } from './estado.ts';
import { examinar, PIEZAS_PRINCIPALES } from './piezas.ts';
import {
  aPatron,
  bitDe,
  cambiarAnchura,
  cambiarBit,
  casos,
  enBinario,
  enDecimal,
  enHexadecimal,
  leer,
} from './representacion.ts';

const numeroDe = ({ patron, anchura, conSigno }: EstadoDeBase): number => leer(patron, anchura, conSigno);

function resultado(estado: EstadoDeBase): SucesoDeBase {
  const { metodo, patron, anchura } = estado;
  const bits = enBinario(patron, anchura);
  if (metodo === 'pesos') {
    return { tipo: 'terminada', escrito: bits, verbo: 'vale', resultado: enDecimal(numeroDe(estado)) };
  }
  return metodo === 'restos'
    ? { tipo: 'terminada', escrito: enDecimal(patron), verbo: 'se escribe', resultado: bits }
    : { tipo: 'terminada', escrito: bits, verbo: 'se escribe', resultado: enHexadecimal(patron, anchura) };
}

function reducir(estado: EstadoDeBase, accion: AccionDeBase): Transicion<EstadoDeBase, SucesoDeBase> {
  const { anchura, patron, metodo } = estado;
  switch (accion.tipo) {
    case 'avanzar': {
      const fila = pasoSiguiente(estado);
      if (fila === null) return { estado, sucesos: [resultado(estado)] };
      return {
        estado: { ...estado, filas: [...estado.filas, fila] },
        sucesos: [{ tipo: 'paso', metodo, fila, peso: pesoDe(estado, fila.lugar) }],
      };
    }
    case 'cambiar-bit': {
      const { lugar } = accion;
      if (!Number.isInteger(lugar) || lugar < 0 || lugar >= anchura) {
        return { estado, sucesos: [{ tipo: 'lugar-inexistente', anchura }] };
      }
      const nuevo = { ...estado, patron: cambiarBit(patron, lugar), filas: [] };
      return {
        estado: nuevo,
        sucesos: [{ tipo: 'bit', lugar, bit: bitDe(nuevo.patron, lugar), numero: numeroDe(nuevo) }],
      };
    }
    case 'escribir': {
      const { numero } = accion;
      const escrito = aPatron(numero, anchura);
      if (escrito === null) return { estado, sucesos: [{ tipo: 'no-cabe', anchura }] };
      // Se conserva la lectura que haya si con ella esos bits dicen el número pedido.
      const conSigno = numero < 0 || (estado.conSigno && leer(escrito, anchura, true) === numero);
      return {
        estado: { ...estado, patron: escrito, conSigno, filas: [] },
        sucesos: [{ tipo: 'escrito', numero, bits: enBinario(escrito, anchura) }],
      };
    }
    case 'leer': {
      const nuevo = { ...estado, conSigno: accion.conSigno, filas: [] };
      return {
        estado: nuevo,
        sucesos: [{ tipo: 'leido', conSigno: accion.conSigno, numero: numeroDe(nuevo) }],
      };
    }
    case 'anchura': {
      const nuevo = {
        ...estado,
        anchura: accion.anchura,
        patron: cambiarAnchura(patron, anchura, accion.anchura, estado.conSigno),
        filas: [],
      };
      return {
        estado: nuevo,
        sucesos: [{ tipo: 'anchura', anchura: accion.anchura, numero: numeroDe(nuevo) }],
      };
    }
    case 'usar':
      return {
        estado: { ...estado, metodo: accion.metodo, filas: [] },
        sucesos: [{ tipo: 'metodo', metodo: accion.metodo, cambia: accion.metodo !== metodo }],
      };
  }
}

function describirPaso(estado: EstadoDeBase): string {
  const fila = pasoSiguiente(estado);
  if (fila === null) return 'Sigue, aunque la cuenta ha terminado';
  if (estado.metodo === 'pesos') return `Mira el bit del lugar ${fila.lugar}`;
  return estado.metodo === 'restos'
    ? `Divide ${enDecimal(fila.entra)} entre 2`
    : `Cambia los bits ${enBinario(fila.cifra, 4)} por una cifra`;
}

function describir(accion: AccionDeBase, estado: EstadoDeBase): string {
  switch (accion.tipo) {
    case 'avanzar':
      return describirPaso(estado);
    case 'cambiar-bit':
      return `Cambia el bit del lugar ${accion.lugar}`;
    case 'escribir':
      return `Escribe ${enDecimal(accion.numero)}`;
    case 'leer':
      return `Lee los bits ${accion.conSigno ? 'con' : 'sin'} signo`;
    case 'anchura':
      return `Pasa a ${accion.anchura} bits`;
    case 'usar':
      return METODOS[accion.metodo].describir;
  }
}

function contar(suceso: SucesoDeBase): string {
  switch (suceso.tipo) {
    case 'paso':
      return narrarPaso(suceso);
    case 'terminada':
      return `La cuenta ha terminado. ${suceso.escrito} ${suceso.verbo} ${suceso.resultado}.`;
    case 'bit':
      return `El bit del lugar ${suceso.lugar} pasa a ${suceso.bit}. El número es ahora ${enDecimal(suceso.numero)}.`;
    case 'lugar-inexistente':
      return `Con ${suceso.anchura} bits, los lugares van del 0 al ${suceso.anchura - 1}.`;
    case 'escrito':
      return `Los bits de ${enDecimal(suceso.numero)} son ${suceso.bits}.`;
    case 'no-cabe': {
      const [todos, mitad] = [casos(suceso.anchura), casos(suceso.anchura - 1)];
      return `Con ${suceso.anchura} bits caben los números de 0 a ${enDecimal(todos - 1)} y, si llevan signo, de ${enDecimal(-mitad)} a ${enDecimal(mitad - 1)}.`;
    }
    case 'leido':
      return `Los bits no cambian. Leídos ${suceso.conSigno ? 'con' : 'sin'} signo valen ${enDecimal(suceso.numero)}.`;
    case 'anchura':
      return `Con ${suceso.anchura} bits, el número es ${enDecimal(suceso.numero)}.`;
    case 'metodo':
      return suceso.cambia ? METODOS[suceso.metodo].narrar : 'La cuenta vuelve a empezar.';
  }
}

export const motor = {
  id: 'ins-cambio-de-base' as const,
  iniciar: ({ anchura, patron, conSigno, metodo }: ConfiguracionDeBase): EstadoDeBase => ({
    anchura,
    patron,
    conSigno,
    metodo,
    filas: [],
  }),
  reducir,
  siguiente: (estado: EstadoDeBase): AccionDeBase | null =>
    pasoSiguiente(estado) === null ? null : { tipo: 'avanzar' },
  describir,
  narrar: (suceso: SucesoDeBase): { readonly texto: string } => ({ texto: contar(suceso) }),
  piezas: (_estado: EstadoDeBase): readonly string[] => PIEZAS_PRINCIPALES,
  examinar: (estado: EstadoDeBase, id: string): PiezaViva | null => examinar(estado, id),
  invariantes: [
    {
      nombre: 'el patrón cabe en sus bits',
      seCumple: ({ patron, anchura }: EstadoDeBase): boolean => patron >= 0 && patron < casos(anchura),
    },
    {
      nombre: 'lo que ya ha salido y lo que falta dan el número de partida',
      seCumple: cuadra,
    },
  ],
};

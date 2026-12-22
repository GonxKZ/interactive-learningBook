/** Qué es y cuánto vale cada cosa que se puede señalar. */
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { exponenteMayor, exponenteMenor, sesgoDe } from '../../numeros/formato.ts';
import type { Bits, Formato } from '../../numeros/formato.ts';
import { deClave } from '../../numeros/racional.ts';
import { decimal, escritoDe, falloDe, finDeLaUltima, haLlegadoA, nombrar, zonaDe } from './lectura.ts';
import type { Estado } from './lectura.ts';
import { NOMBRE_DEL_MODO, enLaRecta } from './relato.ts';

export type Campo = keyof Bits;
const CAMPOS: readonly Campo[] = ['signo', 'exponente', 'fraccion'];

export const largoDe = (formato: Formato, campo: Campo): number => (campo === 'signo' ? 1 : formato[campo]);

type SinId = Omit<PiezaViva, 'id'>;

function numero(estado: Estado): SinId {
  const { resultado, formato } = estado;
  const especial = resultado === null ? null : nombrar(formato, resultado.negativo, resultado.orden);
  return {
    padre: null,
    nombre: 'El número escrito',
    valor: escritoDe(estado) ?? especial ?? 'no es un número',
    explicacion: 'Lo que se quiere guardar, con todas sus cifras. Puede que en el formato no exista.',
    partes: [],
    relaciones: [],
  };
}

function ventana(estado: Estado): SinId | null {
  if (!haLlegadoA(estado, 'ventana') || estado.exacto === null) return null;
  const valor = deClave(estado.exacto);
  const { clase, desde, hasta, paso } = zonaDe(estado.formato, valor);
  const extremos =
    clase !== 'normal'
      ? `de 0 a ${decimal(hasta)}`
      : valor.n < 0n
        ? `de −${decimal(hasta)} a −${decimal(desde)}`
        : `de ${decimal(desde)} a ${decimal(hasta)}`;
  return {
    padre: null,
    nombre: 'La ventana',
    valor: clase === 'fuera' ? `más allá de ${decimal(finDeLaUltima(estado.formato))}` : extremos,
    explicacion:
      clase === 'normal'
        ? 'Va de una potencia de dos a la siguiente. La elige el exponente, y dentro de ella los números están igual de separados.'
        : clase === 'fuera'
          ? 'El exponente que haría falta no cabe en el campo.'
          : 'El trozo de recta que queda por debajo del menor número normal.',
    cifras:
      clase === 'fuera' || clase === 'hueco'
        ? []
        : [{ nombre: 'Distancia entre vecinos', valor: decimal(paso), categoria: 'norma' }],
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: 'formato/exponente', explicacion: 'Decide qué se escribe en ese campo.' },
    ],
  };
}

function vecino(estado: Estado, cual: 'abajo' | 'arriba'): SinId | null {
  const { vecinos, exacto, menosCero, resultado, formato } = estado;
  if (vecinos === null) return null;
  const unico = vecinos.abajo === vecinos.arriba;
  if (unico && cual === 'arriba') return null;
  const negativo = resultado?.negativo ?? (menosCero || (exacto !== null && deClave(exacto).n < 0n));
  const [menor, mayor] = enLaRecta(estado, vecinos, negativo);
  const valor = cual === 'abajo' ? menor : mayor;
  const elegido = resultado !== null && nombrar(formato, negativo, resultado.orden) === valor;
  const relaciones: readonly RelacionViva[] = elegido
    ? [{ tipo: 'transforma', hacia: 'resultado', explicacion: 'Es el que se guarda.' }]
    : [];
  return {
    padre: null,
    nombre: unico ? 'El número del formato' : `El vecino de ${cual}`,
    valor,
    explicacion: unico
      ? 'El número escrito existe, así que no tiene que elegir entre dos.'
      : 'Uno de los dos números del formato entre los que está el escrito. En medio no hay ninguno más.',
    partes: [],
    relaciones,
  };
}

function resultado(estado: Estado): SinId | null {
  const { resultado: guardado, formato, modo } = estado;
  if (guardado === null) return null;
  const fallo = falloDe(estado);
  return {
    padre: null,
    nombre: 'El número guardado',
    valor: nombrar(formato, guardado.negativo, guardado.orden),
    explicacion: `Lo que queda después de redondear ${NOMBRE_DEL_MODO[modo]}. Es lo único que verá el resto del programa.`,
    cifras:
      fallo === null
        ? []
        : [
            { nombre: 'Error', valor: decimal(fallo.error), categoria: 'norma' },
            { nombre: 'Error en ulps', valor: decimal(fallo.enUlps), categoria: 'norma' },
          ],
    termino: 'redondeo',
    partes: [],
    relaciones: [
      { tipo: 'equivale', hacia: 'formato', explicacion: 'Los bits del formato son este número.' },
    ],
  };
}

function formatoEntero({ formato }: Estado): SinId {
  return {
    padre: null,
    nombre: 'El formato',
    valor: `${String(1 + formato.exponente + formato.fraccion)} bits`,
    explicacion: 'El sitio que ocupa cada número y cómo se reparte entre los tres campos.',
    partes: CAMPOS.map((campo) => `formato/${campo}`),
    relaciones: [],
  };
}

const NOMBRE_DEL_CAMPO: Readonly<Record<Campo, string>> = {
  signo: 'El signo',
  exponente: 'El exponente',
  fraccion: 'La fracción',
};

const DEL_CAMPO: Readonly<Record<Campo, string>> = {
  signo: 'del signo',
  exponente: 'del exponente',
  fraccion: 'de la fracción',
};

function explicarCampo(formato: Formato, campo: Campo): string {
  switch (campo) {
    case 'signo':
      return 'Un 0 si el número es positivo y un 1 si es negativo.';
    case 'exponente':
      return `Elige la ventana, con ${String(sesgoDe(formato))} sumados. Los números normales van del exponente ${String(exponenteMenor(formato)).replace('-', '−')} al ${String(exponenteMayor(formato))}.`;
    case 'fraccion':
      return 'Dice en qué paso de la ventana está el número. El 1 de delante de la coma no se guarda.';
  }
}

/** Los bits se numeran desde la derecha, como en cualquier entero. */
const idDeBit = (campo: Campo, lugar: number): string => `formato/${campo}/bit-${String(lugar)}`;

function campoDelFormato({ formato, resultado: guardado, fase }: Estado, campo: Campo): SinId {
  const largo = largoDe(formato, campo);
  return {
    padre: 'formato',
    nombre: NOMBRE_DEL_CAMPO[campo],
    valor: fase === 'guardado' && guardado !== null ? guardado.bits[campo] : 'sin escribir',
    explicacion: explicarCampo(formato, campo),
    cifras: [
      { nombre: 'Tamaño', valor: largo === 1 ? '1 bit' : `${String(largo)} bits`, categoria: 'norma' },
    ],
    partes: Array.from({ length: largo }, (_, desde) => idDeBit(campo, largo - 1 - desde)),
    relaciones: [],
  };
}

function bit({ formato, resultado: guardado, fase }: Estado, campo: Campo, lugar: number): SinId | null {
  const largo = largoDe(formato, campo);
  if (lugar >= largo) return null;
  const escrito = fase === 'guardado' && guardado !== null;
  return {
    padre: `formato/${campo}`,
    nombre: campo === 'signo' ? 'El bit de signo' : `Bit ${String(lugar)} ${DEL_CAMPO[campo]}`,
    valor: escrito ? guardado.bits[campo].charAt(largo - 1 - lugar) : 'sin escribir',
    explicacion: escrito
      ? 'Se puede cambiar, y el número guardado cambia con él.'
      : 'Todavía no se sabe qué va aquí.',
    partes: [],
    relaciones: [],
  };
}

const esCampo = (texto: string): texto is Campo => CAMPOS.some((campo) => campo === texto);

function buscar(estado: Estado, id: string): SinId | null {
  switch (id) {
    case 'numero':
      return numero(estado);
    case 'ventana':
      return ventana(estado);
    case 'vecino-de-abajo':
      return vecino(estado, 'abajo');
    case 'vecino-de-arriba':
      return vecino(estado, 'arriba');
    case 'resultado':
      return resultado(estado);
    case 'formato':
      return formatoEntero(estado);
    default: {
      const [, campo = '', lugar] = /^formato\/([a-z]+)(?:\/bit-(\d+))?$/u.exec(id) ?? [];
      if (!esCampo(campo)) return null;
      return lugar === undefined ? campoDelFormato(estado, campo) : bit(estado, campo, Number(lugar));
    }
  }
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const pieza = buscar(estado, id);
  return pieza === null ? null : { id, ...pieza };
}

const DE_PRIMER_NIVEL = ['numero', 'formato', 'ventana', 'vecino-de-abajo', 'vecino-de-arriba', 'resultado'];

export const piezas = (estado: Estado): readonly string[] =>
  DE_PRIMER_NIVEL.filter((id) => buscar(estado, id) !== null);

/** Las de primer nivel y todo lo que llevan dentro. */
export const todasLasPiezas = (estado: Estado): readonly string[] =>
  piezas(estado).flatMap(function conSusPartes(id): string[] {
    return [id, ...(buscar(estado, id)?.partes ?? []).flatMap(conSusPartes)];
  });

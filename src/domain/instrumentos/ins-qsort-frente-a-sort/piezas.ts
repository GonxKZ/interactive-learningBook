/** Lo que se puede señalar: el array con sus notas, el sitio aparte, la función que compara y las cuentas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './estado.ts';
import { fotoDe } from './foto.ts';
import type { Foto } from './foto.ts';
import { comoDouble } from './ordenar.ts';
import { enFila, enPotencias, loQueLee, QUIEN } from './textos.ts';

const NORMA = '04-especificacion-2024-wg14-c23-n3220';

export const PRIMER_NIVEL: readonly IdPieza[] = ['array', 'aparte', 'funcion', 'cuentas'];
export const idDeNota = (lugar: number): IdPieza => `array/${lugar + 1}`;

const enBytes = (nota: number): string => `0${nota} 00 00 00`;

function notaViva({ manera }: Estado, { array }: Foto, lugar: number): PiezaViva {
  const nota = array[lugar] ?? null;
  const detras = array[lugar + 1] ?? 0;
  const cifras: readonly Cifra[] =
    nota === null
      ? []
      : [
          { nombre: 'Sus bytes', valor: enBytes(nota), categoria: 'implementacion' },
          ...(manera === 'qsort-double'
            ? [
                {
                  nombre: 'Los que se leen',
                  valor: `${enBytes(nota)} ${enBytes(detras)}`,
                  categoria: 'implementacion',
                } as const,
                {
                  nombre: 'Y como `double`',
                  valor: enPotencias(comoDouble(nota, detras)),
                  categoria: 'implementacion',
                } as const,
              ]
            : []),
        ];
  return {
    id: idDeNota(lugar),
    padre: 'array',
    nombre: `El sitio ${lugar}`,
    valor: nota === null ? 'un hueco' : String(nota),
    explicacion:
      nota === null
        ? 'La nota que había aquí está fuera, esperando a saber dónde va.'
        : manera === 'qsort-double'
          ? 'Es un `int` de 4 bytes. Quien lo toma por un `double` se lleva también los 4 de detrás.'
          : 'Es un `int` de 4 bytes.',
    cifras,
    partes: [],
    relaciones: [],
  };
}

function funcion(estado: Estado, foto: Foto): PiezaViva {
  const { pareja } = foto;
  const dentro = estado.manera === 'sort';
  const leidos = pareja === null ? null : loQueLee(estado.manera, pareja);
  return {
    id: 'funcion',
    padre: null,
    nombre: dentro ? 'La comparación, dentro de `std::sort`' : 'Tu función, la que compara',
    valor:
      pareja === null || leidos === null ? 'en espera' : `${leidos.join(' y ')}, va antes el ${pareja.antes}`,
    explicacion: dentro
      ? 'El compilador fabrica un `std::sort` para estas notas y esta comparación, y escribe el `<` dentro. Al compilar con `-O2` no queda ninguna función a la que llamar.'
      : '`qsort` se compiló hace tiempo, sin saber qué iba a ordenar. Recibe la dirección de esta función y la llama con dos direcciones más.',
    ...(dentro ? {} : { cita: { recurso: NORMA, lugar: '§7.24.5.2' } }),
    partes: [],
    relaciones: dentro
      ? []
      : [{ tipo: 'necesita', hacia: 'array', explicacion: 'Lee las dos notas en su sitio.' }],
  };
}

const enPlural = (cuantas: number, una: string, varias: string): string =>
  `${cuantas} ${cuantas === 1 ? una : varias}`;

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const foto = fotoDe(estado);
  switch (id) {
    case 'array':
      return {
        id,
        padre: null,
        nombre: 'Las notas',
        valor: enFila(foto.array),
        explicacion: 'Ocho enteros de 4 bytes, uno detrás de otro.',
        partes: foto.array.map((_, lugar) => idDeNota(lugar)),
        relaciones: [],
      };
    case 'aparte': {
      const hay = foto.aparte.filter((nota) => nota !== null);
      return {
        id,
        padre: null,
        nombre: 'El sitio aparte',
        categoria: 'implementacion',
        valor: hay.length === 0 ? 'vacío' : hay.join(' '),
        explicacion:
          estado.manera === 'sort'
            ? 'Aquí espera la nota que se está colocando, mientras las demás le hacen sitio.'
            : '`qsort` va dejando aquí las que ya sabe en qué orden van, y al acabar cada mitad las copia al array.',
        partes: [],
        relaciones: [],
      };
    }
    case 'funcion':
      return funcion(estado, foto);
    case 'cuentas':
      return {
        id,
        padre: null,
        nombre: 'Las cuentas',
        categoria: 'observacion',
        valor: `${enPlural(foto.comparaciones, 'comparación', 'comparaciones')} y ${
          foto.llamadas === 0 ? 'ninguna llamada' : enPlural(foto.llamadas, 'llamada', 'llamadas')
        }`,
        explicacion:
          estado.manera === 'sort'
            ? 'Compara sin salir de la función que ordena.'
            : `${QUIEN[estado.manera]} sale a preguntar una vez por cada pareja.`,
        partes: [],
        relaciones: [],
      };
    default: {
      const lugar = foto.array.findIndex((_, i) => idDeNota(i) === id);
      return lugar < 0 ? null : notaViva(estado, foto, lugar);
    }
  }
}

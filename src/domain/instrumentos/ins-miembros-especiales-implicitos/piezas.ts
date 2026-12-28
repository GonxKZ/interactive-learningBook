/** Lo que se puede señalar: la clase con lo que se ha declarado, y cada una de las seis funciones. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { ESPECIALES } from './estado.ts';
import type { Especial, Estado, Quien, Resultado } from './estado.ts';
import { enSuLugar, loQuePasa, quienLaQuita, quienPone } from './reglas.ts';
import { DECLARACION, enLista, idDeFuncion, LINEA, NOMBRES } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const PRIMER_NIVEL: readonly IdPieza[] = ['clase', ...ESPECIALES.map(idDeFuncion)];

export const QUIEN: Readonly<Record<Quien, string>> = {
  tu: 'la has declarado tú',
  compilador: 'la pone el compilador',
  eliminada: 'eliminada',
  'no-esta': 'no está',
};

export const PASA: Readonly<Record<Resultado, string>> = {
  nace: 'nace',
  copia: 'copia',
  mueve: 'mueve',
  muere: 'muere',
  'no-compila': 'no compila',
};

const DONDE: Readonly<Record<Especial, string>> = {
  defecto: '§11.4.5.2, párr. 1',
  copia: '§11.4.5.3, párr. 6',
  'asigna-copia': '§11.4.6, párr. 2',
  mueve: '§11.4.5.3, párr. 8',
  'asigna-mueve': '§11.4.6, párr. 4',
  destructor: '§11.4.7, párr. 2',
};

function funcionViva({ declaradas, miradas }: Estado, funcion: Especial): PiezaViva {
  const mirada = ESPECIALES.indexOf(funcion) < miradas;
  const quien = quienPone(funcion, declaradas);
  const otra = enSuLugar(funcion, declaradas);
  const porque = quienLaQuita(funcion, declaradas);
  const nombre = NOMBRES[funcion];
  return {
    id: idDeFuncion(funcion),
    padre: null,
    nombre: `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`,
    categoria: 'norma',
    valor: mirada ? `${QUIEN[quien]}, ${PASA[loQuePasa(funcion, declaradas)]}` : 'por mirar',
    explicacion:
      quien === 'tu' || porque.length === 0
        ? 'Si no se declara, la pone el compilador, y hace lo mismo con cada miembro.'
        : `${quien === 'eliminada' ? 'Está declarada y no se puede usar' : 'Falta'}, porque ${porque.length === 1 ? 'se ha declarado' : 'se han declarado'} ${enLista(porque)}.`,
    cifras: [{ nombre: 'Se usa en', valor: `\`${LINEA[funcion]}\``, categoria: 'norma' }],
    cita: { recurso: NORMA, lugar: DONDE[funcion] },
    partes: [],
    relaciones:
      otra === null
        ? []
        : [{ tipo: 'necesita', hacia: idDeFuncion(otra), explicacion: 'Como ella no está, se usa esta.' }],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'clase') {
    const { declaradas } = estado;
    return {
      id,
      padre: null,
      nombre: 'La clase `Estela`',
      valor: declaradas.length === 0 ? 'no declara ninguna' : `declara ${enLista(declaradas)}`,
      explicacion:
        'Declarar una cuenta aunque se deje en `= default`. Lo que mira el compilador es si está escrita.',
      cifras: declaradas.map((cual) => ({
        nombre: NOMBRES[cual],
        valor: `\`${DECLARACION[cual]}\``,
        categoria: 'norma' as const,
      })),
      termino: 'miembro-especial',
      partes: [],
      relaciones: [],
    };
  }
  const funcion = ESPECIALES.find((una) => idDeFuncion(una) === id);
  return funcion === undefined ? null : funcionViva(estado, funcion);
}

/** Cómo se llama cada función, cómo se escribe y lo que se lee al preguntar por ella. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Especial, Funcion, Suceso } from './estado.ts';

export const idDeFuncion = (funcion: Especial): IdPieza => `funcion-${funcion}`;

export const NOMBRES: Readonly<Record<Funcion, string>> = {
  defecto: 'el constructor por defecto',
  otro: 'otro constructor',
  destructor: 'el destructor',
  copia: 'el constructor de copia',
  'asigna-copia': 'la asignación de copia',
  mueve: 'el constructor de movimiento',
  'asigna-mueve': 'la asignación de movimiento',
};

export const DECLARACION: Readonly<Record<Funcion, string>> = {
  defecto: 'Estela();',
  otro: 'Estela(int);',
  destructor: '~Estela();',
  copia: 'Estela(const Estela&);',
  'asigna-copia': 'Estela& operator=(const Estela&);',
  mueve: 'Estela(Estela&&);',
  'asigna-mueve': 'Estela& operator=(Estela&&);',
};

/** La línea que usa cada una. */
export const LINEA: Readonly<Record<Especial, string>> = {
  defecto: 'Estela a;',
  copia: 'Estela b = a;',
  'asigna-copia': 'b = a;',
  mueve: 'Estela c = std::move(a);',
  'asigna-mueve': 'b = std::move(a);',
  destructor: '}',
};

export const enLista = (cuales: readonly Funcion[]): string => {
  const textos = cuales.map((cual) => NOMBRES[cual]);
  return textos.length < 2 ? textos.join('') : `${textos.slice(0, -1).join(', ')} y ${textos.at(-1) ?? ''}`;
};

const enMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

/** Las asignaciones son de género femenino, y los constructores y el destructor, no. */
const esFemenina = (funcion: Especial): boolean => funcion.startsWith('asigna');

function quePasa({
  funcion,
  quien,
  enSuLugar,
  resultado,
  porque,
}: Extract<Suceso, { tipo: 'mirada' }>): string {
  const nombre = enMayuscula(NOMBRES[funcion]);
  const pronombre = esFemenina(funcion) ? 'la' : 'lo';
  const declarado = `${porque.length === 1 ? 'se ha declarado' : 'se han declarado'} ${enLista(porque)}`;
  switch (quien) {
    case 'tu':
      return `${nombre} ${pronombre} has declarado tú, y se usa.`;
    case 'compilador':
      return `${nombre} ${pronombre} pone el compilador.`;
    case 'eliminada':
      return `${nombre} está ${esFemenina(funcion) ? 'eliminada' : 'eliminado'}, porque ${declarado}. No compila.`;
    case 'no-esta':
      if (enSuLugar === null) return `${nombre} no está, porque ${declarado}. No compila.`;
      return `${nombre} no está, porque ${declarado}. Se prueba con ${NOMBRES[enSuLugar]}, y ${
        resultado === 'no-compila' ? 'tampoco se puede usar. No compila.' : 'se hace una copia.'
      }`;
  }
}

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'acabado') return { texto: 'Ya se ha preguntado por las seis.' };
  return {
    texto: `\`${LINEA[suceso.funcion]}\` ${quePasa(suceso)}`,
    categoria: 'norma',
    piezas: [idDeFuncion(suceso.funcion)],
  };
}

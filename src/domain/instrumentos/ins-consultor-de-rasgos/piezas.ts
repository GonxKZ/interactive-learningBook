/** Lo que se puede señalar: el tipo con sus capas y cada una de las ocho preguntas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { RASGOS } from './estado.ts';
import type { Capa, Estado, Rasgo } from './estado.ts';
import { comoSePregunta, idDeCapa, idDeRasgo, porQue, respuesta } from './textos.ts';
import { dondeMira, escribir, QUITA } from './tipos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const DONDE: Readonly<Record<Rasgo, string>> = {
  is_const: '§21.3.5.4',
  is_reference: '§21.3.5.3',
  is_pointer: '§21.3.5.2',
  is_class: '§21.3.5.2',
  is_integral: '§21.3.5.2',
  is_arithmetic: '§21.3.5.3',
  is_same: '§21.3.7',
  is_copy_constructible: '§21.3.5.4',
};

export const PRIMER_NIVEL: readonly IdPieza[] = ['tipo', ...RASGOS.map(idDeRasgo)];

const QUE_ES: Readonly<Record<Capa, { readonly nombre: string; readonly explicacion: string }>> = {
  const: { nombre: 'Un `const`', explicacion: 'Hace constante lo que tiene justo dentro.' },
  puntero: { nombre: 'Un puntero', explicacion: 'Lo que hay dentro es aquello a lo que apunta.' },
  referencia: {
    nombre: 'Una referencia',
    explicacion:
      'Lo que hay dentro es aquello a lo que se liga. Una referencia no puede ser `const` ella misma.',
  },
  'de-lo-que-se-va': {
    nombre: 'Una referencia `&&`',
    explicacion: 'Lo que hay dentro es aquello a lo que se liga, que tiene que ser algo que se va a tirar.',
  },
};

function capaViva({ base, capas }: Estado, lugar: number): PiezaViva {
  const capa = capas[lugar];
  const desdeAqui = { base, capas: capas.slice(lugar) };
  return {
    id: idDeCapa(lugar),
    padre: lugar === 0 ? 'tipo' : idDeCapa(lugar - 1),
    nombre: capa === undefined ? `\`${base}\`` : QUE_ES[capa].nombre,
    valor: lugar === 0 ? 'lo de fuera' : `${lugar} más adentro`,
    explicacion:
      capa === undefined ? 'No lleva nada más dentro que se pueda quitar.' : QUE_ES[capa].explicacion,
    cifras: [
      { nombre: 'Desde aquí', valor: `\`${escribir(desdeAqui)}\``, categoria: 'norma' },
      ...(capa === undefined
        ? []
        : [{ nombre: 'Se quita con', valor: `\`${QUITA[capa]}\``, categoria: 'norma' } as const]),
    ],
    partes: capa === undefined ? [] : [idDeCapa(lugar + 1)],
    relaciones: [],
  };
}

function rasgoVivo(estado: Estado, rasgo: Rasgo): PiezaViva {
  const contestada = RASGOS.indexOf(rasgo) < estado.hechas;
  return {
    id: idDeRasgo(rasgo),
    padre: null,
    nombre: `\`${comoSePregunta(rasgo)}\``,
    categoria: 'norma',
    valor: contestada ? respuesta(rasgo, estado) : 'sin preguntar',
    explicacion: contestada
      ? `${porQue(rasgo, estado)}.`
      : 'Se contesta al compilar, mirando el tipo y nada más.',
    termino: 'rasgo-de-tipo',
    cita: { recurso: NORMA, lugar: DONDE[rasgo] },
    partes: [],
    relaciones: contestada
      ? [
          {
            tipo: 'describe',
            hacia: idDeCapa(dondeMira(rasgo, estado)),
            explicacion: 'Es en lo que se fija.',
          },
        ]
      : [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'tipo') {
    return {
      id,
      padre: null,
      nombre: `\`${escribir(estado)}\``,
      valor: estado.capas.length === 0 ? 'sin nada por fuera' : `${estado.capas.length + 1} capas`,
      explicacion: 'El tipo por el que se pregunta, abierto de fuera adentro.',
      partes: [idDeCapa(0)],
      relaciones: [],
    };
  }
  const rasgo = RASGOS.find((uno) => idDeRasgo(uno) === id);
  if (rasgo !== undefined) return rasgoVivo(estado, rasgo);
  const lugar = [...estado.capas, estado.base].findIndex((_, i) => idDeCapa(i) === id);
  return lugar < 0 ? null : capaViva(estado, lugar);
}

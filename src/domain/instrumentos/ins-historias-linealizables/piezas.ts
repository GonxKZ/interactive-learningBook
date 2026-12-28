/** Lo que se puede tocar: cada operación, el orden que se va haciendo y la copia. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { comoVa, losDatos, vaDelante } from './busqueda.ts';
import type { Estado } from './busqueda.ts';
import { comoEstan, corta, nombreDe } from './historia.ts';
import type { Operacion } from './historia.ts';

export const idDeOperacion = (cual: number): IdPieza => `historia/${cual + 1}`;
export const piezas = (): readonly IdPieza[] => ['historia', 'orden', 'copia', 'cuentas'];

/** «1 situación», «13 situaciones». */
export const cuantos = (cuenta: number, una: string, varias: string): string =>
  `${cuenta} ${cuenta === 1 ? una : varias}`;
const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

function valorDe(estado: Estado, cual: number): string {
  return {
    puesta: `la ${estado.puestas.indexOf(cual) + 1}.ª`,
    descartada: estado.puestas.length === 0 ? 'no puede ser la primera' : 'ahora no vale',
    puede: 'puede ir ahora',
    'va-detras': 'va detrás de otra que falta',
  }[comoVa(estado, cual)];
}

/** Las que tienen que ir delante de esta, falten o no. */
function detrasDe({ historia, conReloj }: Estado, operacion: Operacion): readonly RelacionViva[] {
  return historia.flatMap((otra, cual) =>
    otra !== operacion && vaDelante(otra, operacion, conReloj)
      ? [
          {
            tipo: 'precede' as const,
            hacia: idDeOperacion(cual),
            explicacion:
              otra.quien === operacion.quien
                ? 'Es de la misma persona y la hizo antes.'
                : `${otra.quien} ya tenía su respuesta.`,
          },
        ]
      : [],
  );
}

function deUna(estado: Estado, cual: number, operacion: Operacion): PiezaViva {
  const { que, pide, recibe, dato, valor, quien } = operacion;
  return {
    id: idDeOperacion(cual),
    padre: 'historia',
    nombre: nombreDe(operacion),
    valor: valorDe(estado, cual),
    explicacion:
      que === 'escribe'
        ? `${quien} manda escribir un ${valor}. En algún momento antes de que le contesten, \`${dato}\` pasa a valer eso.`
        : `${quien} pregunta cuánto vale \`${dato}\`, y le contestan que ${valor}. En algún momento de ese rato tenía que ser verdad.`,
    cifras: [cifra('Sale en', String(pide)), cifra('Le contestan en', String(recibe))],
    partes: [],
    relaciones: detrasDe(estado, operacion),
  };
}

const elOrden = ({ historia, puestas }: Estado): string =>
  puestas
    .flatMap((cual) => {
      const operacion = historia[cual];
      return operacion === undefined ? [] : [`${operacion.quien} ${corta(operacion)}`];
    })
    .join(', ');

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { historia, puestas, hayOrden, conReloj, situaciones, callejones } = estado;
  if (id === 'historia')
    return {
      id,
      padre: null,
      nombre: 'Lo que vio cada uno',
      valor: `${historia.length} operaciones`,
      explicacion:
        'Cada barra empieza cuando sale la petición y acaba cuando llega la respuesta. Dónde ocurrió por dentro no se ve.',
      partes: historia.map((_, cual) => idDeOperacion(cual)),
      relaciones: [],
    };
  if (id === 'orden')
    return {
      id,
      padre: null,
      nombre: 'El orden',
      valor: hayOrden === false ? 'no hay ninguno' : puestas.length === 0 ? 'vacío' : elOrden(estado),
      explicacion: conReloj
        ? 'Tiene que respetar el reloj. Si una acabó antes de que otra empezara, va delante.'
        : 'Aquí el reloj no cuenta. Solo hace falta que cada persona vea lo suyo en el orden en que lo hizo.',
      termino: conReloj ? 'linealizabilidad' : 'consistencia-secuencial',
      partes: [],
      relaciones: [],
    };
  if (id === 'copia')
    return {
      id,
      padre: null,
      nombre: 'La única copia',
      valor: comoEstan(losDatos(estado)),
      explicacion:
        'Lo que valdría cada dato si solo hubiera una copia y se hicieran de una en una, en ese orden.',
      partes: [],
      relaciones: [],
    };
  if (id === 'cuentas')
    return {
      id,
      padre: null,
      nombre: 'Lo que lleva probado',
      valor: cuantos(situaciones, 'situación', 'situaciones'),
      explicacion:
        'Una situación son las que faltan por poner y lo que vale la copia. Si de una no se sale, se apunta y no se vuelve a probar.',
      cifras: [cifra('Callejones sin salida', String(callejones.length))],
      partes: [],
      relaciones: [],
    };
  const cual = historia.findIndex((_, lugar) => idDeOperacion(lugar) === id);
  const operacion = historia[cual];
  return operacion === undefined ? null : deUna(estado, cual, operacion);
}

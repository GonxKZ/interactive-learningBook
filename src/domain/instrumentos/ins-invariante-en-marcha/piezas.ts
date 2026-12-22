/** Lo que se puede señalar: las dos variables, el bucle, los tres pasos, el suelo y las vueltas dadas. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Ejecucion, Vuelta } from './bucle.ts';
import { CUERPOS, GUARDAS, mcd } from './bucle.ts';
import type { Estado } from './estado.ts';
import { examinarBaldosa, examinarCuenta, examinarSuelo } from './en-el-suelo.ts';
import { dividir, suelta } from './texto.ts';

/** De dónde sale el valor que tiene ahora una variable. */
function deDondeSale({ configuracion: { cuerpo }, vueltas }: Ejecucion, cual: 'a' | 'b'): string {
  const ultima = vueltas.at(-1);
  if (ultima === undefined) return 'Es uno de los dos números del principio.';
  const { antes, despues } = ultima;
  if (despues[cual] === antes[cual]) return 'La última vuelta no la ha tocado.';
  if (cuerpo === 'resto') {
    return cual === 'a'
      ? 'Era `b` antes de la última vuelta.'
      : `Es lo que sobra al dividir ${antes.a} entre ${antes.b}.`;
  }
  return cuerpo === 'restas'
    ? `Se le han quitado ${antes[cual] - despues[cual]}.`
    : 'Lo ha dejado así la última vuelta.';
}

const examinarVariable = (ejecucion: Ejecucion, id: 'a' | 'b'): PiezaViva =>
  suelta({
    id,
    nombre: `La variable \`${id}\``,
    valor: String(ejecucion.actual[id]),
    explicacion: deDondeSale(ejecucion, id),
    relaciones: [{ tipo: 'alimenta', hacia: 'bucle/cuerpo', explicacion: 'La vuelta siguiente la usa.' }],
  });

function examinarBucle(
  { configuracion: { cuerpo, guarda }, actual }: Ejecucion,
  id: string,
): PiezaViva | null {
  if (id === 'bucle') {
    return suelta({
      id,
      nombre: 'El bucle',
      valor: `\`while (${GUARDAS[guarda].codigo})\``,
      explicacion: `Da vueltas ${GUARDAS[guarda].seLee}. En cada una hace lo que dice su cuerpo.`,
      partes: ['bucle/condicion', 'bucle/cuerpo'],
    });
  }
  if (id === 'bucle/condicion') {
    const sigue = GUARDAS[guarda].sigue(actual);
    return suelta({
      id,
      padre: 'bucle',
      nombre: 'La condición',
      valor: `\`${GUARDAS[guarda].codigo}\``,
      explicacion: `Se mira antes de cada vuelta. Con ${actual.a} y ${actual.b} ${sigue ? 'se cumple' : 'no se cumple'}.`,
      relaciones: [
        { tipo: 'controla', hacia: 'bucle/cuerpo', explicacion: 'Si no se cumple, el cuerpo no se ejecuta.' },
      ],
    });
  }
  return id === 'bucle/cuerpo'
    ? suelta({
        id,
        padre: 'bucle',
        nombre: 'El cuerpo',
        valor: `\`${CUERPOS[cuerpo].codigo.replaceAll('\n', ' ')}\``,
        explicacion: `${CUERPOS[cuerpo].texto}.`,
        relaciones: [
          { tipo: 'controla', hacia: 'a', explicacion: 'Decide cuánto vale en la vuelta siguiente.' },
          { tipo: 'controla', hacia: 'b', explicacion: 'Decide cuánto vale en la vuelta siguiente.' },
        ],
      })
    : null;
}

function examinarInvariante({ inicial, actual }: Ejecucion): PiezaViva {
  const [ahora, alEmpezar] = [mcd(actual.a, actual.b), mcd(inicial.a, inicial.b)];
  return suelta({
    id: 'invariante',
    nombre: 'El invariante',
    valor: ahora === alEmpezar ? 'aguanta' : 'roto',
    explicacion:
      ahora === alEmpezar
        ? `Dice que el máximo común divisor de \`a\` y \`b\` es siempre el del principio, ${alEmpezar}. Con ${actual.a} y ${actual.b} lo es.`
        : `Decía que el máximo común divisor de \`a\` y \`b\` es siempre el del principio, ${alEmpezar}. Con ${actual.a} y ${actual.b} es ${ahora}.`,
    termino: 'invariante',
    relaciones: [
      { tipo: 'describe', hacia: 'a', explicacion: 'Habla de los divisores que comparte con `b`.' },
      { tipo: 'describe', hacia: 'b', explicacion: 'Habla de los divisores que comparte con `a`.' },
    ],
  });
}

function examinarVariante({ configuracion: { cuerpo }, actual, vueltas }: Ejecucion): PiezaViva {
  const { nombre, valor } = CUERPOS[cuerpo].variante;
  const ultima = vueltas.at(-1)?.variante;
  return suelta({
    id: 'variante',
    nombre: 'Lo que tiene que bajar',
    valor: `\`${nombre}\` = ${valor(actual)}`,
    explicacion:
      ultima === undefined
        ? 'Tiene que bajar en todas las vueltas. Como no puede pasar de 0, no podrá bajar siempre, y el bucle acabará.'
        : ultima.baja
          ? `Ha bajado de ${ultima.antes} a ${ultima.despues}. Como no puede pasar de 0, no podrá bajar siempre.`
          : `Tenía que bajar y no ha bajado. Valía ${ultima.antes} y vale ${ultima.despues}.`,
  });
}

function examinarVuelta({ configuracion: { cuerpo } }: Ejecucion, vuelta: Vuelta, numero: number): PiezaViva {
  const { antes, despues } = vuelta;
  const cuenta = cuerpo === 'resto' ? `${dividir(antes)}. ` : '';
  return suelta({
    id: `vueltas/vuelta-${numero}`,
    padre: 'vueltas',
    nombre: `Vuelta ${numero}`,
    valor: `${antes.a}, ${antes.b}`,
    explicacion: `${cuenta}La pareja siguiente es ${despues.a} y ${despues.b}.`,
  });
}

function examinarFinal({ fin, inicial }: Ejecucion): PiezaViva {
  const contar = (valor: string, explicacion: string): PiezaViva =>
    suelta({ id: 'final', nombre: 'Cómo acaba', valor, explicacion });
  if (fin === null) return contar('en marcha', 'La condición todavía se cumple, así que queda otra vuelta.');
  switch (fin.tipo) {
    case 'sale': {
      const prometida = mcd(inicial.a, inicial.b);
      const porque =
        fin.veredicto === 'buena'
          ? `${fin.respuesta} divide a ${inicial.a} y a ${inicial.b}, y ninguno mayor lo hace.`
          : fin.veredicto === 'mala'
            ? `Tenía que contestar ${prometida}, el mayor número que divide a ${inicial.a} y a ${inicial.b}.`
            : 'Contesta 0. Todos los números dividen a 0, así que de 0 y 0 no hay un mayor, y no se había prometido nada.';
      return contar(`contesta ${fin.respuesta}`, porque);
    }
    case 'se-repite':
      return contar('no acaba', `Ha vuelto a la pareja con la que empezó la vuelta ${fin.desde + 1}.`);
    case 'divide-entre-cero':
      return contar('divide entre 0', 'La condición le ha dejado empezar una vuelta con `b` igual a 0.');
    case 'tope':
      return contar('sin acabar', 'Se ha dejado de mirar después de cien vueltas.');
  }
}

const examinarVueltas = ({ vueltas }: Ejecucion, explicacion: string): PiezaViva =>
  suelta({
    id: 'vueltas',
    nombre: 'Las vueltas',
    valor: vueltas.length === 1 ? '1 vuelta' : `${vueltas.length} vueltas`,
    explicacion,
    partes: vueltas.map((_, lugar) => `vueltas/vuelta-${lugar + 1}`),
  });

/** Lo que se señala en el suelo, antes de que el capítulo hable de bucles. */
function examinarEnElSuelo(ejecucion: Ejecucion, id: string): PiezaViva | null {
  if (id.startsWith('suelo')) return examinarSuelo(ejecucion, id);
  if (id === 'vueltas') return examinarVueltas(ejecucion, 'Una cuenta por vuelta, como en tu tabla.');
  return id === 'baldosa' ? examinarBaldosa(ejecucion) : examinarCuenta(ejecucion, id);
}

/** Cómo está una pieza, o `null` si ahora no existe. */
export function examinar({ enElSuelo, ...ejecucion }: Estado, id: string): PiezaViva | null {
  if (enElSuelo) return examinarEnElSuelo(ejecucion, id);
  if (id === 'a' || id === 'b') return examinarVariable(ejecucion, id);
  if (id.startsWith('bucle')) return examinarBucle(ejecucion, id);
  if (id.startsWith('suelo')) return examinarSuelo(ejecucion, id);
  if (id === 'invariante') return examinarInvariante(ejecucion);
  if (id === 'variante') return examinarVariante(ejecucion);
  if (id === 'final') return examinarFinal(ejecucion);
  if (id === 'vueltas') {
    return examinarVueltas(ejecucion, 'Una fila por vuelta, con los dos números que tenía al empezarla.');
  }
  const numero = Number(/^vueltas\/vuelta-([1-9]\d*)$/u.exec(id)?.[1]);
  const vuelta = ejecucion.vueltas[numero - 1];
  return vuelta === undefined ? null : examinarVuelta(ejecucion, vuelta, numero);
}

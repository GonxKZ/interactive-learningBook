/** Los programas de `lab02/orden` como los escribe el lector: un renglón por núcleo, con pasos entre `;`. */
import { finalesImaginables } from '#dominio/laboratorios/lab02/orden/modelo.ts';
import { defectosDe } from '#dominio/laboratorios/lab02/orden/motor.ts';
import { enCodigo } from '#dominio/laboratorios/lab02/orden/textos.ts';
import { NUCLEOS_COMO_MUCHO } from '#dominio/laboratorios/lab02/orden/tipos.ts';
import type { Configuracion, Instruccion, Movimiento } from '#dominio/laboratorios/lab02/orden/tipos.ts';
import { literal } from '#dominio/texto/marcado.ts';

/** Lo que se lee de un paso, con el nombre de la variable en vez de su lugar. */
type Escrita =
  | { readonly tipo: 'escribir'; readonly nombre: string; readonly valor: number }
  | { readonly tipo: 'leer'; readonly nombre: string; readonly registro: string }
  | { readonly tipo: 'barrera' }
  | {
      readonly tipo: 'intercambiar';
      readonly nombre: string;
      readonly valor: number;
      readonly registro: string | null;
    };

const REGISTRO = String.raw`(?<registro>r\d)`;
const VARIABLE = String.raw`(?<nombre>[a-qs-z])`;
const VALOR = String.raw`(?<valor>\d)`;
const FORMAS: readonly (readonly [
  RegExp,
  (partes: Readonly<Record<string, string | undefined>>) => Escrita,
])[] = [
  [/^mfence$/u, () => ({ tipo: 'barrera' })],
  [
    new RegExp(`^${VARIABLE}=${VALOR}$`, 'u'),
    ({ nombre = '', valor }) => ({ tipo: 'escribir', nombre, valor: Number(valor) }),
  ],
  [
    new RegExp(`^${REGISTRO}=${VARIABLE}$`, 'u'),
    ({ nombre = '', registro = '' }) => ({ tipo: 'leer', nombre, registro }),
  ],
  [
    new RegExp(String.raw`^(?:${REGISTRO}=)?xchg\(${VARIABLE},${VALOR}\)$`, 'u'),
    ({ nombre = '', valor, registro }) => ({
      tipo: 'intercambiar',
      nombre,
      valor: Number(valor),
      registro: registro ?? null,
    }),
  ],
];

function leerPaso(escrito: string): Escrita | null {
  const junto = escrito.replaceAll(/\s+/gu, '');
  for (const [forma, hacer] of FORMAS) {
    const partes = forma.exec(junto)?.groups ?? (forma.test(junto) ? {} : null);
    if (partes !== null) return hacer(partes);
  }
  return null;
}

/** Los programas de una configuración, como se escriben. */
export const escribirProgramas = (configuracion: Configuracion): string =>
  configuracion.programas
    .map((programa) => programa.map((instruccion) => enCodigo(configuracion, instruccion)).join('; '))
    .join('\n');

/** Todos avanzan a la vez y los búferes no se vacían hasta que no queda otra: así se ve lo que esperan. */
function guionPara(programas: Configuracion['programas']): readonly Movimiento[] {
  const mayor = Math.max(0, ...programas.map(({ length }) => length));
  const avanzan = Array.from({ length: mayor }, (_, ronda) =>
    programas.flatMap((programa, nucleo): readonly Movimiento[] =>
      ronda < programa.length ? [{ tipo: 'ejecutar', nucleo }] : [],
    ),
  ).flat();
  const salen = programas.flatMap((programa, nucleo) =>
    programa.filter(({ tipo }) => tipo === 'escribir').map((): Movimiento => ({ tipo: 'vaciar', nucleo })),
  );
  return [...avanzan, ...salen];
}

/** Las que escribe más de un núcleo: de las otras ya se sabe cómo acaban. */
const disputadas = (programas: Configuracion['programas'], variables: readonly string[]): readonly number[] =>
  variables.flatMap((_, variable) => {
    const cuantos = programas.filter((programa) =>
      programa.some(
        (instruccion) =>
          (instruccion.tipo === 'escribir' || instruccion.tipo === 'intercambiar') &&
          instruccion.variable === variable,
      ),
    ).length;
    return cuantos > 1 ? [variable] : [];
  });

/** La configuración con esos programas, o la frase que dice qué hay que corregir. */
export function leerProgramas(
  configuracion: Configuracion,
  escrito: string,
): Configuracion | { readonly error: string } {
  const renglones = escrito.trimEnd().split('\n');
  if (renglones.length > NUCLEOS_COMO_MUCHO)
    return { error: `Caben ${NUCLEOS_COMO_MUCHO} núcleos, y hay ${renglones.length} renglones.` };
  const leidos: Escrita[][] = [];
  for (const renglon of renglones) {
    const programa: Escrita[] = [];
    for (const paso of renglon.split(';').map((uno) => uno.trim())) {
      if (paso === '') continue;
      const leido = leerPaso(paso);
      if (leido === null)
        return {
          error: `No se entiende «${literal(paso)}». Vale \`x = 1\`, \`r1 = x\`, \`mfence\` y \`xchg(x, 1)\`, con una cifra.`,
        };
      programa.push(leido);
    }
    leidos.push(programa);
  }
  const usadas = leidos.flat().flatMap((paso) => (paso.tipo === 'barrera' ? [] : [paso.nombre]));
  if (usadas.length === 0) return { error: 'Hace falta alguna lectura o alguna escritura.' };
  const variables = [...new Set(usadas)].sort((a, b) => a.localeCompare(b));
  const programas = leidos.map((programa) =>
    programa.map((paso): Instruccion => {
      if (paso.tipo === 'barrera') return paso;
      const { nombre, ...demas } = paso;
      return { ...demas, variable: variables.indexOf(nombre) };
    }),
  );
  const nueva: Configuracion = {
    ...configuracion,
    variables,
    programas,
    alFinal: disputadas(programas, variables),
    guion: guionPara(programas),
  };
  const [defecto] = defectosDe(nueva);
  if (defecto !== undefined) return { error: defecto };
  return finalesImaginables(nueva)[0]?.length === 0
    ? { error: 'Falta algo que mirar al final: una lectura, o una variable que escriban dos núcleos.' }
    : nueva;
}

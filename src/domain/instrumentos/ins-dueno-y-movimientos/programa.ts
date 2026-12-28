/** Lo que se le puede hacer al programa tocando una de sus líneas: moverla, quitarla o poner otra debajo. */

export const QUE_CAMBIOS = [
  'sube',
  'baja',
  'quita',
  'mut',
  'suelta',
  'mueve',
  'mueve-dentro',
  'asigna',
] as const;
export type QueCambio = (typeof QUE_CAMBIOS)[number];
export interface Cambio {
  readonly que: QueCambio;
  /** Contando desde 1. */
  readonly linea: number;
}

/** Cuántos bloques hay abiertos antes y después de cada línea. Las llaves de dentro de un texto no cuentan. */
function honduras(
  lineas: readonly string[],
): readonly { readonly antes: number; readonly despues: number }[] {
  let hondura = 0;
  return lineas.map((linea) => {
    const sinTextos = linea.replaceAll(/"[^"]*"/gu, '');
    const antes = hondura;
    hondura += sinTextos.split('{').length - sinTextos.split('}').length;
    return { antes, despues: hondura };
  });
}

/** Cada línea, con la sangría que le toca por las llaves que tiene delante. */
export function sangrar(codigo: string): string {
  const lineas = codigo.split('\n').map((linea) => linea.trim());
  return honduras(lineas)
    .map(({ antes }, cual) => {
      const linea = lineas[cual] ?? '';
      const hondura = Math.max(0, linea.startsWith('}') ? antes - 1 : antes);
      return linea === '' ? '' : `${'    '.repeat(hondura)}${linea}`;
    })
    .join('\n');
}

/** Las que abren y cierran una función o una estructura se quedan donde están. */
function esFija(lineas: readonly string[], cual: number): boolean {
  const suya = honduras(lineas)[cual];
  return suya === undefined || suya.antes === 0 || suya.despues === 0;
}

/** Las líneas de un bloque que llevan sus llaves: la que lo abre, los `} else {` y la que lo cierra. */
function lasDeSuBloque(lineas: readonly string[], cual: number): readonly number[] {
  const todas = honduras(lineas);
  const suya = todas[cual];
  const cierra = (lineas[cual] ?? '').trim().startsWith('}');
  if (suya === undefined || (suya.antes === suya.despues && !cierra)) return [cual];
  const fuera = cierra ? suya.antes - 1 : suya.antes;
  const esDelBloque = ({ antes }: { readonly antes: number }, lugar: number): boolean =>
    (lineas[lugar] ?? '').trim().startsWith('}') && antes - 1 === fuera;
  const abre = cierra
    ? todas.findLastIndex(({ antes, despues }, lugar) => lugar < cual && antes === fuera && despues > fuera)
    : cual;
  const juntas = [abre];
  for (let lugar = abre + 1; lugar < lineas.length; lugar++) {
    const esta = todas[lugar];
    if (esta === undefined || !esDelBloque(esta, lugar)) continue;
    juntas.push(lugar);
    if (esta.despues === fuera) break;
  }
  return juntas;
}

/** `let mut nombre = lo que sea;` */
const SEA = /^let (?<mut>mut )?(?<nombre>[a-z_]\w*)(?:: [^=]+)? = (?<valor>.+);$/u;
const declara = (linea: string): { readonly nombre: string; readonly valor: string } | null => {
  const { nombre, valor } = SEA.exec(linea.trim())?.groups ?? {};
  return nombre === undefined || valor === undefined ? null : { nombre, valor };
};
/** Un número, un `true` o una referencia no tienen que destruir nada. */
const seCopiaSolo = (valor: string): boolean => /^(?:[\d&-]|true\b|false\b)/u.test(valor);

/** El primer nombre de una letra que no esté puesto. */
function nombreLibre(codigo: string): string {
  const puestos = new Set(codigo.match(/\b[a-z_]\w*\b/gu));
  return 'c d e f g h i j k l m'.split(' ').find((letra) => !puestos.has(letra)) ?? 'otra';
}
/** Un texto corto que no esté en el programa, para que se distinga del que había. */
function textoLibre(codigo: string): string {
  const escritos = ['luz', 'pan', 'sal', 'rio'];
  return escritos.find((texto) => !codigo.includes(`"${texto}"`)) ?? 'voz';
}

/** Las líneas que se pondrían debajo de otra, que es la que declara la variable de la que hablan. */
export function loQueSePone(codigo: string, { que, linea }: Cambio): readonly string[] | null {
  const suya = declara(codigo.split('\n')[linea - 1] ?? '');
  if (suya === null || seCopiaSolo(suya.valor)) return null;
  const { nombre, valor } = suya;
  switch (que) {
    case 'suelta':
      return [`drop(${nombre});`];
    case 'mueve':
      return [`let ${nombreLibre(codigo)} = ${nombre};`];
    case 'mueve-dentro':
      return ['{', `let ${nombreLibre(codigo)} = ${nombre};`, '}'];
    case 'asigna':
      return valor.startsWith('String::from(')
        ? [`${nombre} = String::from("${textoLibre(codigo)}");`]
        : null;
    case 'sube':
    case 'baja':
    case 'quita':
    case 'mut':
      return null;
  }
}

/** El programa cambiado, o `null` si a esa línea no se le puede hacer eso. */
export function cambiar(codigo: string, cambio: Cambio): string | null {
  const lineas = codigo.split('\n');
  const { que, linea } = cambio;
  const cual = linea - 1;
  if (esFija(lineas, cual)) return null;
  switch (que) {
    case 'sube':
    case 'baja': {
      const otra = que === 'sube' ? cual - 1 : cual + 1;
      if (esFija(lineas, otra)) return null;
      const [esta = '', aquella = ''] = [lineas[cual], lineas[otra]];
      return sangrar(lineas.with(cual, aquella).with(otra, esta).join('\n'));
    }
    case 'quita': {
      const fuera = new Set(lasDeSuBloque(lineas, cual));
      return sangrar(lineas.filter((_, lugar) => !fuera.has(lugar)).join('\n'));
    }
    case 'mut': {
      const esta = lineas[cual] ?? '';
      if (declara(esta) === null) return null;
      const cambiada = esta.includes('let mut ')
        ? esta.replace('let mut ', 'let ')
        : esta.replace('let ', 'let mut ');
      return lineas.with(cual, cambiada).join('\n');
    }
    case 'suelta':
    case 'mueve':
    case 'mueve-dentro':
    case 'asigna': {
      const puestas = loQueSePone(codigo, cambio);
      return puestas === null ? null : sangrar(lineas.toSpliced(linea, 0, ...puestas).join('\n'));
    }
  }
}

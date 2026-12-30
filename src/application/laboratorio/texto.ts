/**
 * Faltas evidentes en los textos que escribe un motor mientras funciona: narraciones, descripciones de
 * acciones, explicaciones de piezas. No se pueden revisar al escribir el código porque salen de
 * plantillas, así que las pruebas los revisan uno a uno, tal como los verá el lector.
 *
 * Solo se buscan faltas que no admiten discusión. El estilo lo revisa `pnpm prosa`.
 */
import { analizarMarcado } from '#dominio/texto/marcado.ts';

/**
 * Cómo se usa el texto:
 * - `frase`: una o varias frases completas, como una narración o una explicación.
 * - `rotulo`: el texto de un botón o un título, que empieza en mayúscula y no acaba en punto.
 * - `pregunta`: entre «¿» y «?».
 * - `nombre`: lo que se cita dentro de otra frase, como el nombre de un invariante o «ciclo 40».
 * - `valor`: un dato, como «M» o «0x7fff».
 */
export type FormaDeTexto = 'frase' | 'rotulo' | 'pregunta' | 'nombre' | 'valor';

/** Ocupa el sitio de un fragmento de código, que no se revisa. No es una letra ni un signo. */
const CODIGO = '';

/** Palabras que en español se escriben siempre con tilde, porque sin ella no existen. */
const CON_TILDE = new Map(
  [
    'además',
    'ahí',
    'allí',
    'aquí',
    'árbol',
    'así',
    'atrás',
    'código',
    'códigos',
    'después',
    'detrás',
    'difícil',
    'fácil',
    'física',
    'físico',
    'jamás',
    'línea',
    'líneas',
    'lógica',
    'lógico',
    'método',
    'métodos',
    'núcleo',
    'núcleos',
    'quizá',
    'quizás',
    'rápida',
    'rápido',
    'semáforo',
    'semáforos',
    'según',
    'también',
    'través',
    'única',
    'único',
    'útil',
  ].map((palabra) => [palabra.normalize('NFD').replace(/\p{M}/gu, ''), palabra]),
);

const PAREJAS = [
  ['«', '»'],
  ['(', ')'],
  ['¿', '?'],
  ['¡', '!'],
] as const;

/** El texto como lo lee una persona: sin marcas, con el código tapado y los términos por su rótulo. */
function prosa(texto: string): { readonly legible: string; readonly errores: readonly string[] } {
  const { fragmentos, errores } = analizarMarcado(texto);
  const legible = fragmentos
    .map((fragmento) => {
      if (fragmento.clase === 'codigo') return CODIGO;
      if (fragmento.clase === 'termino') return fragmento.texto ?? CODIGO;
      return fragmento.texto;
    })
    .join('');
  return { legible, errores };
}

/**
 * Lo que va entre comillas es de otro: puede ser una letra que escribe quien lee, y ser un «?» suelto o una «,». Acaba en
 * la primera comilla que no lleva nada pegado detrás, porque lo citado también puede tener las suyas. Si tras un espacio
 * se abre otra, tiene que cerrarse dentro: así una comilla nuestra sin cerrar no se esconde en la cita siguiente.
 */
const CITADO = /«(?:\s«[^«»]*»|(?!\s«).)*?»(?=[\s.,;:)?!…]|$)/gsu;

function contar(texto: string, signo: string): number {
  return texto.split(signo).length - 1;
}

function faltasDeParejas(texto: string): string[] {
  return PAREJAS.flatMap(([abre, cierra]) => {
    const abiertos = contar(texto, abre);
    const cerrados = contar(texto, cierra);
    if (abiertos > cerrados) return [`abre ${abre}, pero no lo cierra`];
    if (cerrados > abiertos) return [`cierra ${cierra}, pero no lo abre`];
    return [];
  });
}

/** Restos de una plantilla que ha recibido un dato sin definir, no numérico o sin convertir a texto. */
const RESTO_DE_PLANTILLA =
  /\[object [^\]]+\]|(?<![\p{L}\p{N}_])(?:undefined|NaN|Infinity)(?![\p{L}\p{N}_])/gu;

function faltasDePlantilla(texto: string): string[] {
  const encontrados = new Set<string>();
  for (const [resto] of texto.matchAll(RESTO_DE_PLANTILLA)) encontrados.add(resto);
  return [...encontrados].map((resto) => `deja «${resto}» a la vista`);
}

function faltasDeEscritura(texto: string): string[] {
  const faltas: string[] = [];
  const antes = / ([,.;:!?)»])/u.exec(texto);
  if (antes !== null) faltas.push(`tiene un espacio antes de «${antes[1] ?? ''}»`);
  const pegado = /([,;])\p{L}/u.exec(texto);
  if (pegado !== null) faltas.push(`no deja espacio después de «${pegado[1] ?? ''}»`);
  const repetida = /(?<![\p{L}\p{N}])(\p{L}+)\s+\1(?![\p{L}\p{N}])/iu.exec(texto);
  if (repetida !== null) faltas.push(`repite «${repetida[0]}»`);
  return faltas;
}

function faltasDeTilde(texto: string): string[] {
  return [...texto.matchAll(/\p{L}+/gu)].flatMap(([palabra]) => {
    const minuscula = palabra.toLowerCase();
    const leFalta = CON_TILDE.has(minuscula) || /..(?:c|[^s]s|x)ion$/u.test(minuscula);
    return leFalta ? [`escribe «${palabra}» sin tilde`] : [];
  });
}

/**
 * Si empieza en minúscula, saltando signos de apertura y marcas. No cuenta lo que empieza por un número o
 * por código, ni un nombre propio que se escribe así: x86-TSO, x86-64, vLLM.
 */
function empiezaEnMinuscula(texto: string): boolean {
  const [, primera = ''] = /^[\s«(¿¡"“*]*(\S*)/u.exec(texto) ?? [];
  return /^\p{Ll}/u.test(primera) && !/[\p{Lu}\p{N}]/u.test(primera);
}

/** El último signo, saltando los de cierre. */
function ultimoSigno(texto: string): string {
  return /(.)[\s»)"”*]*$/u.exec(texto)?.[1] ?? '';
}

function faltasDeForma(texto: string, forma: FormaDeTexto): string[] {
  if (forma === 'valor') return [];
  const faltas: string[] = [];
  if (forma !== 'nombre' && empiezaEnMinuscula(texto)) faltas.push('empieza en minúscula');
  const final = ultimoSigno(texto);
  switch (forma) {
    case 'frase':
      if (!/[.?!…:]/u.test(final)) faltas.push('no acaba en punto');
      break;
    case 'rotulo':
      if (final === '.') faltas.push('acaba en punto, y un rótulo no lo lleva');
      break;
    case 'nombre':
      if (final === '.') faltas.push('acaba en punto, y un nombre no lo lleva');
      break;
    case 'pregunta':
      if (!texto.startsWith('¿') || final !== '?') faltas.push('no va entre «¿» y «?»');
      break;
  }
  return faltas;
}

/**
 * Faltas evidentes de `texto`, cada una en pocas palabras y de forma que se pueda poner detrás de lo
 * que tiene la falta: «La narración del paso 3 no tiene texto». Vacío si no tiene ninguna.
 */
export function faltasDeTexto(texto: string, forma: FormaDeTexto): string[] {
  if (texto.trim() === '') return ['no tiene texto'];
  const { legible, errores } = prosa(texto);
  const faltas: string[] = errores.map(
    (error) => `tiene mal el marcado: ${error.charAt(0).toLowerCase()}${error.slice(1)}`,
  );
  if (texto !== texto.trim()) faltas.push('empieza o acaba con espacios');
  const propio = legible.replace(CITADO, '«»');
  if (/\s{2}/u.test(propio)) faltas.push('tiene dos espacios seguidos');
  if (propio.includes('—')) faltas.push('usa la raya (—), que el libro no usa');
  faltas.push(...faltasDePlantilla(legible));
  // Las tildes se miran también en lo citado: ahí suele haber palabras nuestras.
  if (forma !== 'valor')
    faltas.push(...faltasDeParejas(propio), ...faltasDeEscritura(propio), ...faltasDeTilde(legible));
  faltas.push(...faltasDeForma(legible.trim(), forma));
  return faltas;
}

/**
 * Reglas del mensaje de commit. Puras: reciben texto, devuelven defectos.
 *
 * Seguimos Conventional Commits, con sus tipos habituales y el resumen en español llano, y hacemos un
 * commit por cambio lógico.
 * Los commits y los PR llevan una única autoría: la de la persona titular del repositorio.
 */

export const TIPOS_DE_COMMIT = [
  'feat',
  'fix',
  'docs',
  'test',
  'refactor',
  'perf',
  'style',
  'build',
  'ci',
  'chore',
  'revert',
] as const;

const CABECERA = new RegExp(`^(?:${TIPOS_DE_COMMIT.join('|')})(?:\\([a-z0-9][a-z0-9-]*\\))?!?: \\S.*$`, 'u');
const LARGO_MAXIMO_CABECERA = 100;

const FIRMAS_PROHIBIDAS: readonly { readonly patron: RegExp; readonly motivo: string }[] = [
  { patron: /^\s*co-authored-by\s*:/imu, motivo: 'contiene un tráiler Co-Authored-By' },
  {
    patron: /generated (?:with|by) .*\b(?:claude|copilot|codex|chatgpt)\b/iu,
    motivo: 'contiene una firma de herramienta',
  },
  { patron: /noreply@anthropic\.com/iu, motivo: 'atribuye autoría a una herramienta' },
];

/** Devuelve la lista de defectos del mensaje; vacía si es válido. */
export function defectosDeMensaje(mensaje: string): readonly string[] {
  const texto = mensaje
    .split('\n')
    .filter((linea) => !linea.startsWith('#'))
    .join('\n')
    .trim();
  const [cabecera = '', segunda] = texto.split('\n');
  if (/^(?:Merge|Revert) /u.test(cabecera)) return firmasProhibidasEn(texto);

  const defectos: string[] = [];
  if (!CABECERA.test(cabecera)) {
    defectos.push(`la cabecera debe ser «tipo(ámbito): resumen» con tipo en {${TIPOS_DE_COMMIT.join(', ')}}`);
  }
  if (cabecera.length > LARGO_MAXIMO_CABECERA) {
    defectos.push(`la cabecera supera ${LARGO_MAXIMO_CABECERA} caracteres`);
  }
  if (cabecera.endsWith('.')) defectos.push('la cabecera no termina en punto');
  if (segunda !== undefined && segunda.trim() !== '') {
    defectos.push('falta la línea en blanco entre cabecera y cuerpo');
  }
  return [...defectos, ...firmasProhibidasEn(texto)];
}

function firmasProhibidasEn(texto: string): readonly string[] {
  return FIRMAS_PROHIBIDAS.filter(({ patron }) => patron.test(texto)).map(({ motivo }) => motivo);
}

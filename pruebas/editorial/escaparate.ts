/**
 * Una muestra lista para abrirla en Chrome con `abrirConModulos`: su HTML dibujado por Astro, las hojas
 * de estilo del libro y los módulos de navegador de los componentes editoriales.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from './banco.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const HOJAS = [
  'src/ui/estilo/tokens.css',
  'src/ui/estilo/tramas.css',
  'src/ui/editorial/editorial.css',
  'src/ui/editorial/papel/lapiz.css',
  'src/ui/editorial/papel/solapa.css',
  'src/ui/editorial/apuesta.css',
  'src/ui/editorial/ejercicio.css',
  'src/ui/editorial/mito.css',
  'src/ui/editorial/bytes/bytes.css',
  'src/ui/editorial/ecuacion/ecuacion.css',
  'src/ui/editorial/secuencia/secuencia.css',
];
const MODULOS = [
  '#ui/editorial/cliente/visor.ts',
  '#ui/editorial/cliente/predice.ts',
  '#ui/editorial/cliente/comparativa.ts',
  '#ui/editorial/cliente/ejercicio.ts',
  '#ui/editorial/cliente/mito.ts',
  '#ui/editorial/cliente/bytes.ts',
  '#ui/editorial/cliente/ecuacion.ts',
  '#ui/editorial/cliente/secuencia.ts',
];

/** Lo que hace en la muestra la página de lectura, que todavía no existe en esta rama. */
const LECTURA = `
  body { margin: 0; background: var(--papel); color: var(--tinta); font: var(--cuerpo-prosa) / 1.6 var(--letra-prosa); }
  main { box-sizing: border-box; max-width: calc(var(--ancho-prosa) + 2 * var(--e4)); padding: var(--e4); }
  h2 { font: 650 var(--titulo-3) / 1.2 var(--letra-interfaz); }
`;

/** El cuerpo de la página con estas muestras, una debajo de otra. */
export async function escaparate(...muestras: readonly string[]): Promise<string> {
  const banco = await abrirBanco();
  try {
    const dibujos: string[] = [];
    for (const muestra of muestras) dibujos.push(await banco.dibujar(muestra));
    const hojas = await Promise.all(HOJAS.map((hoja) => readFile(`${RAIZ}${hoja}`, 'utf8')));
    const modulos = MODULOS.map((modulo) => `import '${modulo}';`).join('');
    // Los <script> que deja Astro apuntan al servidor de desarrollo; aquí se cargan los módulos a mano.
    const html = dibujos.join('').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, '');
    return `<style>${hojas.join('\n')}${LECTURA}</style><main>${html}</main><script type="module">${modulos}</script>`;
  } finally {
    await banco.cerrar();
  }
}

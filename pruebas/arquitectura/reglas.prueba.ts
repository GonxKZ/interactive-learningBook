/**
 * ¿Saltan de verdad las reglas de ESLint? Una que no llega a un archivo no avisa de que no llega, y en los
 * `.astro` es fácil que pase. Ver docs/adr/0002-arquitectura-hexagonal.md
 */
import { ESLint, Linter } from 'eslint';
import { parser } from 'typescript-eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function faltas(ruta: string, texto: string): Promise<readonly string[]> {
  const resultados = await eslint.lintText(texto, { filePath: ruta });
  return resultados.flatMap(({ messages }) =>
    messages.map(({ line, ruleId, message }) => `${line} ${ruleId ?? message}`),
  );
}

// La primera vez, ESLint carga los tipos del proyecto entero, y eso tarda más cuanto más crece el libro.
beforeAll(async () => {
  await Promise.all([faltas('src/domain/azar/azar.ts', ''), faltas('src/ui/muestra.astro', '')]);
}, 180_000);

describe('las reglas alcanzan a los `.astro`', () => {
  it('a la cabecera y a lo que hay entre las etiquetas', async () => {
    const texto = [
      '---',
      "import { componentes as abrir } from '#ui/composicion/componentes.ts';",
      "const datos: any = abrir('');",
      'const nombre = Astro.props.nombre as string;',
      'const primero = [nombre][0]!;',
      '---',
      '<p title={primero}>{datos as string}</p>',
    ].join('\n');
    expect(await faltas('src/ui/muestra.astro', texto)).toEqual([
      '2 boundaries/dependencies',
      '3 @typescript-eslint/no-explicit-any',
      '4 @typescript-eslint/consistent-type-assertions',
      '5 @typescript-eslint/no-non-null-assertion',
      '7 @typescript-eslint/consistent-type-assertions',
    ]);
  });

  it('y al código que se ejecuta en el navegador', async () => {
    const texto = [
      '<button>Abrir</button>',
      '<script>',
      "  import { componentes as abrir } from '#ui/composicion/componentes.ts';",
      "  const boton = document.querySelector('button') as HTMLElement;",
      '  console.log(abrir, boton);',
      '</script>',
    ].join('\n');
    expect(await faltas('src/ui/muestra.astro', texto)).toEqual([
      '3 boundaries/dependencies',
      '4 @typescript-eslint/consistent-type-assertions',
      '5 no-console',
    ]);
  });
});

it('ninguna regla se apaga desde el archivo que la incumple', async () => {
  const texto = [
    '---',
    '// eslint-disable-next-line @typescript-eslint/no-explicit-any',
    'const uno: any = 1;',
    '// @ts-expect-error: para que pase',
    "const dos: number = 'a';",
    '---',
    '<p>{uno}{dos}</p>',
  ].join('\n');
  const vistas = await faltas('src/ui/muestra.astro', texto);
  expect(vistas).toContain('3 @typescript-eslint/no-explicit-any');
  expect(vistas).toContain('4 @typescript-eslint/ban-ts-comment');
});

it('en el dominio nadie mira el reloj ni tira los dados', async () => {
  const texto = [
    'export const uno = Date();',
    'export const dos = new Date();',
    'export const tres = globalThis.Date.now();',
    "export const cuatro = new Intl.DateTimeFormat('es');",
    'export const cinco = Math.random();',
    'export const buena = new Date(2026, 0, 1);',
  ].join('\n');
  // Con la ruta de un archivo que existe: el servicio de tipos no admite otra.
  const vistas = (await faltas('src/domain/azar/azar.ts', texto)).filter((falta) =>
    falta.includes('restricted'),
  );
  expect(vistas).toEqual([
    '1 no-restricted-syntax',
    '2 no-restricted-syntax',
    '3 no-restricted-properties',
    '4 no-restricted-syntax',
    '5 no-restricted-properties',
  ]);
});

const REGLA = 'no-restricted-syntax';

/**
 * Las vistas llegan con cada laboratorio, y el servicio de tipos no admite un archivo que no existe. Por eso la
 * regla se saca de la configuración que les toca y se pasa sola, sin tipos.
 */
async function faltasEn(ruta: string, codigo: string): Promise<number> {
  const configuracion = await eslint.calculateConfigForFile(ruta);
  if (configuracion === undefined) throw new Error(`ESLint no tiene ninguna configuración para «${ruta}»`);
  const regla = configuracion.rules?.[REGLA];
  if (regla === undefined) return 0;
  const mensajes = new Linter().verify(
    codigo,
    {
      files: ['**/*.tsx'],
      languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
      rules: { [REGLA]: regla },
    },
    'Vista.tsx',
  );
  expect(mensajes.filter(({ fatal }) => fatal === true)).toEqual([]);
  return mensajes.length;
}

describe('en el dibujo de un laboratorio, un clic va donde llega el teclado', () => {
  const VISTAS = [
    'src/ui/laboratorios/lab02/cache/Vista.tsx',
    'src/ui/laboratorios/lab02/cache/Celda.tsx',
    'src/ui/instrumentos/ins-turno/Vista.tsx',
    'src/ui/laboratorio/_muestra/ins-muestra/Vista.tsx',
  ];

  it.each([
    '<div onClick={actuar} />',
    '<g onPointerDown={actuar}><rect /></g>',
    '<path d="M0 0H9" onMouseUp={actuar} />',
    // Que la pieza esté cerca no basta: el clic tiene que estar en ella.
    "<div onClick={actuar}><p {...pieza('hilo-1')} /></div>",
    "<div {...pieza('hilo-1')}><b onClick={actuar} /></div>",
    "<path {...relacion('hilo-1', 'seccion')} onClick={actuar} />",
  ])('avisa en %s', async (jsx) => {
    for (const vista of VISTAS) expect(await faltasEn(vista, jsx), vista).toBe(1);
  });

  it.each([
    '<button type="button" onClick={actuar}>Que avance</button>',
    "<g {...pieza('hilo-1')} onClick={actuar} />",
    "<g onPointerDown={actuar} {...props.pieza('hilo-1')} />",
    // Lo que recibe un componente propio se mira donde lo pone.
    '<Celda onClick={actuar} />',
    '<input type="range" onChange={actuar} />',
  ])('admite %s', async (jsx) => {
    for (const vista of VISTAS) expect(await faltasEn(vista, jsx), vista).toBe(0);
  });

  it('en el resto de la interfaz no se aplica', async () => {
    expect(await faltasEn('src/ui/laboratorio/Banco.tsx', '<div onClick={actuar} />')).toBe(0);
  });
});

describe('en una propiedad, los casos se piden con `casos(…)`', () => {
  const PRUEBAS = [
    'src/domain/azar/azar.propiedades.ts',
    'src/domain/lenguaje-l/analisis.prueba.ts',
    'src/ui/dibujo/componer.propiedades.tsx',
    'src/ui/laboratorios/lab02/cache/Vista.propiedades.tsx',
    'src/application/laboratorio/_pruebas/arnes.ts',
    'pruebas/laboratorio/mesas.propiedades.ts',
  ];

  it.each([
    'test.prop([uno], { numRuns: 400 })',
    'fc.assert(propiedad, { numRuns: 1_000 })',
    'fc.check(propiedad, { seed: 1, numRuns: CASOS })',
    'const OPCIONES = { numRuns: despacio ? 10 : 100 };',
    'const numRuns = 400; test.prop([uno], { numRuns });',
  ])('avisa en %s', async (codigo) => {
    for (const prueba of PRUEBAS) expect(await faltasEn(prueba, codigo), prueba).toBe(1);
  });

  it.each([
    'test.prop([uno], { numRuns: casos(400) })',
    'test.prop([uno], { numRuns: casos(despacio ? 10 : 100) })',
    'const numRuns = casos(400); test.prop([uno], { numRuns });',
    'test.prop([uno])',
    // Sacar una muestra con semilla fija no es probar casos.
    'fc.sample(uno, { numRuns: 400, seed: 45 })',
    'fc.configureGlobal({ ...antes, numRuns: 1000 })',
  ])('admite %s', async (codigo) => {
    for (const prueba of PRUEBAS) expect(await faltasEn(prueba, codigo), prueba).toBe(0);
  });
});

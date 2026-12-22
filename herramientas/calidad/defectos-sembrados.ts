/**
 * Defectos que la comprobación entera rechaza, uno por cada camino que conocemos para que a una rápida se
 * le escape algo. `contraste-rapido.ts` los siembra de uno en uno.
 */

/** Un árbol de trabajo de usar y tirar. */
export interface Taller {
  readonly leer: (ruta: string) => string;
  readonly escribir: (ruta: string, texto: string) => void;
  readonly borrar: (ruta: string) => void;
  /** Las rutas versionadas que cumplen el patrón, en orden. */
  readonly buscar: (patron: RegExp) => readonly string[];
}

export interface Defecto {
  readonly nombre: string;
  readonly sembrar: (taller: Taller) => void;
  /** El paso de la comprobación entera que lo ve, con sus argumentos si basta una parte. */
  readonly loVe: readonly [paso: string, ...argumentos: string[]];
}

const cambiar =
  (ruta: string, de: string, a: string) =>
  ({ leer, escribir }: Taller): void => {
    const texto = leer(ruta);
    if (!texto.includes(de)) throw new Error(`${ruta} ya no contiene «${de}»`);
    escribir(
      ruta,
      texto.replace(de, () => a),
    );
  };

const poner =
  (ruta: string, texto: string) =>
  ({ escribir }: Taller): void => {
    escribir(ruta, texto);
  };

const anadir =
  (ruta: string, texto: string) =>
  ({ leer, escribir }: Taller): void => {
    escribir(ruta, leer(ruta) + texto);
  };

const quitar =
  (patron: RegExp) =>
  ({ buscar, borrar }: Taller): void => {
    const [ruta] = buscar(patron);
    if (ruta === undefined) throw new Error(`Ya no hay nada como ${String(patron)}`);
    borrar(ruta);
  };

const varios =
  (...pasos: readonly ((taller: Taller) => void)[]) =>
  (taller: Taller): void => {
    for (const paso of pasos) paso(taller);
  };

const PRUEBAS = 'pruebas:cobertura';
const CAPITULO = 'contenido/v1/que-es-calcular.mdx';

export const DEFECTOS: readonly Defecto[] = [
  // Tipos: el error sale en un archivo que nadie ha tocado.
  {
    nombre: 'un campo nuevo rompe a otro archivo',
    sembrar: cambiar(
      'src/domain/ontologia/termino.ts',
      'export interface Termino {',
      'export interface Termino {\n  readonly nuevo: string;',
    ),
    loVe: ['tipos:app'],
  },
  {
    nombre: 'un tipo que solo usa un componente de Astro',
    sembrar: cambiar(
      'src/ui/editorial/consultas.ts',
      'export function nombrador(',
      'export function nombrador(\n  obligatorio: symbol,',
    ),
    loVe: ['tipos:astro'],
  },
  {
    nombre: 'una propiedad obligatoria nueva en un componente que usan otros',
    sembrar: cambiar(
      'src/ui/estilo/PrecargaDeLetra.astro',
      '---\n',
      '---\ninterface Props {\n  nueva: string;\n}\nconst { nueva } = Astro.props;\nvoid nueva;\n',
    ),
    loVe: ['tipos:astro'],
  },
  {
    nombre: 'una declaración para todos los archivos',
    sembrar: cambiar(
      'src/tipos.d.ts',
      'export default componente;',
      'export const componenteDeAstro: AstroComponentFactory;',
    ),
    loVe: ['tipos:app'],
  },
  {
    nombre: 'un módulo borrado que otros importan',
    sembrar: quitar(/^src\/ui\/editorial\/alcance\.ts$/u),
    loVe: ['tipos:app'],
  },
  {
    nombre: 'una opción del compilador',
    sembrar: cambiar(
      'tsconfig.json',
      '"lib": ["ES2024", "ESNext.Iterator", "DOM", "DOM.Iterable"]',
      '"lib": ["ES5"]',
    ),
    loVe: ['tipos:app'],
  },
  {
    nombre: 'el dominio usa el navegador',
    sembrar: anadir('src/domain/azar/azar.ts', '\nexport const ANCHO: number = window.innerWidth;\n'),
    loVe: ['tipos:dominio'],
  },

  // Estilo: reglas que miran los tipos de lo importado.
  {
    nombre: 'una función pasa a devolver una promesa que otro archivo no espera',
    sembrar: varios(
      poner(
        'src/domain/azar/avisar.ts',
        'export function avisar(): Promise<void> {\n  return Promise.resolve();\n}\n',
      ),
      poner(
        'src/domain/azar/usar.ts',
        "import { avisar } from './avisar.ts';\n\nexport function usar(): void {\n  avisar();\n}\n",
      ),
    ),
    loVe: ['lint'],
  },
  {
    nombre: 'una condición que deja de hacer falta por un tipo de otro archivo',
    sembrar: cambiar(
      'src/domain/azar/azar.ts',
      'readonly valor: T;',
      'readonly valor: T;\n  /** Siempre presente. */\n  readonly sobra?: never;',
    ),
    loVe: ['tipos:app'],
  },
  {
    nombre: 'una regla nueva',
    sembrar: cambiar('eslint.config.js', 'rules: {', "rules: {\n      'no-ternary': 'error',"),
    loVe: ['lint'],
  },
  {
    nombre: 'una dependencia que la arquitectura no permite',
    sembrar: anadir(
      'src/domain/azar/azar.ts',
      "\nexport { nombrador } from '../../ui/editorial/consultas.ts';\n",
    ),
    loVe: ['lint'],
  },

  {
    nombre: 'una regla rota en un archivo con corchetes en el nombre',
    sembrar: cambiar(
      'src/pages/libro/[capitulo].astro',
      '---\n',
      '---\nlet nadieLoCambia = 1;\nvoid nadieLoCambia;\n',
    ),
    loVe: ['lint'],
  },

  // Formato.
  {
    nombre: 'un espacio de más',
    sembrar: anadir('src/domain/azar/azar.ts', '\n\n\n'),
    loVe: ['formato:comprobar'],
  },
  {
    nombre: 'un espacio de más en un archivo con corchetes en el nombre',
    sembrar: anadir('src/pages/libro/[capitulo].astro', '\n\n\n'),
    loVe: ['formato:comprobar'],
  },
  {
    nombre: 'las opciones del formato',
    sembrar: cambiar('.prettierrc.json', '"singleQuote": true', '"singleQuote": false'),
    loVe: ['formato:comprobar'],
  },
  {
    nombre: 'un archivo que deja de estar exento de formato',
    sembrar: cambiar('.prettierignore', '*.md\n', ''),
    loVe: ['formato:comprobar'],
  },

  // Pruebas que leen del disco lo que no importan.
  {
    nombre: 'un color sin contraste',
    sembrar: cambiar(
      'src/ui/estilo/tokens.css',
      '--tinta: light-dark(oklch(0.26 0.015 265)',
      '--tinta: light-dark(oklch(0.9 0.015 265)',
    ),
    loVe: [PRUEBAS, 'src/ui/estilo/tokens.prueba.ts'],
  },
  {
    nombre: 'una trama que no coincide con su lista',
    sembrar: cambiar('src/ui/estilo/tramas.css', '--trama-v1', '--trama-v11'),
    loVe: [PRUEBAS, 'src/ui/estilo/tramas.prueba.ts'],
  },
  {
    nombre: 'una letra borrada',
    sembrar: quitar(/^public\/fuentes\/.*\.woff2$/u),
    loVe: [PRUEBAS, 'src/ui/estilo/letra.prueba.ts'],
  },
  {
    nombre: 'una guía que una prueba lee',
    sembrar: poner('docs/guias/calidad.md', '# Vacía\n'),
    loVe: [PRUEBAS, 'herramientas/auditoria/nucleo/defectos.prueba.ts'],
  },
  {
    nombre: 'un guion que una prueba lanza como orden',
    sembrar: ({ leer, escribir }) => {
      const ruta = 'herramientas/prosa/revisar.ts';
      const texto = leer(ruta);
      const roto = texto.replaceAll(/process\.exitCode = [^;]+;/gu, 'process.exitCode = 0;');
      if (roto === texto) throw new Error(`${ruta} ya no pone su código de salida así`);
      escribir(ruta, roto);
    },
    loVe: [PRUEBAS, 'pruebas/prosa/orden.prueba.ts'],
  },
  {
    nombre: 'un término que enlaza a otro que no existe',
    sembrar: cambiar('contenido/ontologia/nombre.ts', '[[ambito|', '[[ambitoso|'),
    loVe: [PRUEBAS, 'pruebas/editorial/ontologia.prueba.ts'],
  },
  {
    nombre: 'un término borrado que otros enlazan',
    sembrar: quitar(/^contenido\/ontologia\/ambito\.ts$/u),
    loVe: [PRUEBAS, 'pruebas/editorial/ontologia.prueba.ts'],
  },
  {
    nombre: 'un término nuevo con el enlace roto',
    sembrar: ({ leer, escribir }) => {
      escribir(
        'contenido/ontologia/aaa-nuevo.ts',
        leer('contenido/ontologia/nombre.ts').replaceAll('[[ambito|', '[[no-existe|'),
      );
    },
    loVe: [PRUEBAS, 'pruebas/editorial/ontologia.prueba.ts'],
  },
  {
    nombre: 'el ayudante que cargan todas las pruebas',
    sembrar: anadir('pruebas/configuracion/propiedades.ts', "\nthrow new Error('roto');\n"),
    loVe: [PRUEBAS, 'src/domain/azar'],
  },
  {
    nombre: 'una prueba elegida a mano',
    sembrar: ({ leer, escribir }) => {
      const ruta = 'src/domain/azar/azar.prueba.ts';
      escribir(ruta, leer(ruta).replace(/^ {2}it\(/mu, '  it.only('));
    },
    loVe: [PRUEBAS, '--allowOnly=false', 'src/domain/azar/azar.prueba.ts'],
  },

  // Cobertura: ninguna prueba falla y el conjunto sí.
  {
    nombre: 'una prueba borrada',
    sembrar: ({ buscar, borrar }) => {
      for (const ruta of buscar(/^src\/application\/.*\.(?:prueba|propiedades)\.ts$/u)) borrar(ruta);
    },
    loVe: [PRUEBAS],
  },
  {
    nombre: 'código sin probar',
    sembrar: poner(
      'src/domain/azar/sobrante.ts',
      Array.from(
        { length: 400 },
        (_, i) =>
          `export function sobra${i}(n: number): number {\n  return n > ${i} ? n * ${i + 2} : n;\n}\n`,
      ).join('\n'),
    ),
    loVe: [PRUEBAS],
  },

  // El libro.
  {
    nombre: 'una fórmula sin cerrar',
    sembrar: anadir(CAPITULO, '\nEsto $\\frac{1$ no cierra.\n'),
    loVe: ['build'],
  },
  {
    nombre: 'un componente que no existe',
    sembrar: anadir(CAPITULO, '\n<Grafica />\n'),
    loVe: ['build'],
  },
  {
    nombre: 'una lámina borrada que un capítulo usa',
    sembrar: ({ buscar, borrar }) => {
      const rutas = buscar(/^contenido\/laminas\/lam-tres-caras-de-euclides\//u);
      if (rutas.length === 0) throw new Error('Ya no está esa lámina');
      for (const ruta of rutas) borrar(ruta);
    },
    loVe: ['build'],
  },
  {
    nombre: 'las fórmulas dejan de avisar de sus errores',
    sembrar: cambiar('astro.config.ts', 'rehypePlugins: [formulas]', 'rehypePlugins: []'),
    loVe: ['pruebas:construccion'],
  },
  {
    nombre: 'comillas que cambian solas',
    sembrar: cambiar('astro.config.ts', 'smartypants: false', 'smartypants: true'),
    loVe: ['pruebas:construccion'],
  },
  {
    nombre: 'una colección que no encuentra ningún capítulo',
    sembrar: cambiar('src/content.config.ts', '.mdx', '.mdxx'),
    loVe: ['pruebas:construccion'],
  },

  {
    nombre: 'un enlace del libro a algo que no existe',
    sembrar: anadir(CAPITULO, '\n<Desarrolla tema="tema-que-no-existe" />\n'),
    loVe: ['contenido:comprobar'],
  },

  // Chrome.
  {
    nombre: 'una hoja que solo se nota dibujada',
    sembrar: poner('src/ui/estilo/lineas.css', '.linea {\n  color: red;\n}\n'),
    loVe: ['navegador', 'pruebas/navegador/estilo.navegador.ts'],
  },
  {
    nombre: 'la impresión deja de ir en claro',
    sembrar: cambiar('src/ui/estilo/tokens.css', '@media print', '@media screen and (width < 0px)'),
    loVe: ['navegador', 'pruebas/navegador/estilo.navegador.ts'],
  },
  {
    nombre: 'la edición sin su hoja de estilo',
    sembrar: poner('src/ui/editorial/editorial.css', ''),
    loVe: ['navegador', 'pruebas/navegador/editorial.navegador.ts'],
  },
  {
    nombre: 'las páginas de muestra de la auditoría',
    sembrar: ({ buscar, escribir }) => {
      const rutas = buscar(/^pruebas\/navegador\/auditoria\/.*\.html$/u);
      if (rutas.length === 0) throw new Error('Ya no hay páginas de muestra');
      for (const ruta of rutas) escribir(ruta, '<!doctype html><title>x</title>');
    },
    loVe: ['navegador', 'pruebas/navegador/auditoria.navegador.ts'],
  },
  {
    nombre: 'una página del libro que solo se prueba construida',
    sembrar: cambiar('src/ui/armazon/Capitulo.astro', ' class="lectura" tabindex="-1"', ' class="lectura"'),
    loVe: ['navegador', 'pruebas/navegador/lectura.navegador.ts'],
  },
  {
    nombre: 'la biblioteca pide un catálogo que no existe',
    sembrar: cambiar(
      'src/pages/biblioteca/index.astro',
      '${base}biblioteca/catalogo.json',
      '${base}biblioteca/no-existe.json',
    ),
    loVe: ['navegador', 'pruebas/navegador/explorador/biblioteca.navegador.ts'],
  },

  // Publicación.
  {
    nombre: 'una regla de la guardia más estricta',
    sembrar: cambiar(
      'herramientas/repo/reglas-publicacion.ts',
      'archivo.bytes > TAMANO_MAXIMO',
      'archivo.bytes > 20_000',
    ),
    loVe: ['guardia'],
  },
  {
    nombre: 'una ruta de la máquina de alguien',
    sembrar: poner('docs/nota.txt', `Está en ${['', 'home', 'alguien', 'libro'].join('/')}.\n`),
    loVe: ['guardia'],
  },
];

// @ts-check
import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const USA_CASOS =
  'Con el número a secas, `CASOS` no cambia esta propiedad: pon `numRuns: casos(400)`, de #dominio/compartido/_pruebas/casos.ts.';

/** Cuántos casos prueba una propiedad se dice con `casos(…)`. `fc.sample` saca una muestra y no prueba nada. */
const casosAMano = [
  {
    selector:
      "ObjectExpression > Property[key.name='numRuns'][shorthand=false]:not([value.callee.name='casos'])" +
      ':not(CallExpression[callee.property.name=/^(?:sample|configureGlobal)$/] Property)',
    message: USA_CASOS,
  },
  { selector: "VariableDeclarator[id.name='numRuns']:not([init.callee.name='casos'])", message: USA_CASOS },
];

/**
 * Las fronteras hexagonales se comprueban aquí, no por convención.
 *
 *   dominio        → nada más que dominio (ni siquiera paquetes npm o `node:`)
 *   aplicacion     → dominio
 *   infraestructura→ dominio y los puertos de aplicacion
 *   ui             → dominio, aplicacion
 *   composicion    → todo (páginas, raíz de composición y herramientas de build)
 *
 * Ver docs/adr/0002-arquitectura-hexagonal.md
 */
const fronteras = {
  default: 'disallow',
  checkAllOrigins: true,
  policies: [
    {
      from: { element: { type: 'dominio' } },
      allow: { to: { element: { type: 'dominio' } } },
      message: 'El dominio es puro: solo puede importar dominio (ni npm, ni `node:`, ni otras capas).',
    },
    {
      from: { element: { type: 'aplicacion' } },
      allow: { to: { element: { types: ['dominio', 'aplicacion'] } } },
      message:
        'La capa de aplicación solo depende del dominio. Declara un puerto y deja que lo implemente infraestructura.',
    },
    {
      from: { element: { type: 'infraestructura' } },
      allow: { to: { element: { types: ['dominio', 'aplicacion', 'infraestructura'] } } },
    },
    {
      from: { element: { type: 'ui' } },
      allow: { to: { element: { types: ['dominio', 'aplicacion', 'ui'] } } },
      message: 'La interfaz no conoce infraestructura: recíbela desde src/ui/composicion.',
    },
    {
      from: { element: { type: 'composicion' } },
      allow: {
        to: { element: { types: ['dominio', 'aplicacion', 'infraestructura', 'ui', 'composicion'] } },
      },
    },
    {
      from: { element: { types: ['infraestructura', 'ui', 'composicion'] } },
      allow: { to: { module: { origin: ['external', 'core'] } } },
    },
    {
      from: { file: { categories: 'prueba' } },
      allow: { to: { module: { origin: ['external', 'core'] } } },
    },
    {
      from: { file: { categories: 'prueba' } },
      allow: {
        to: { element: { types: ['dominio', 'aplicacion', 'infraestructura', 'ui', 'composicion'] } },
      },
    },
  ],
};

/** Reglas que valen igual en un `.ts` que dentro de un `.astro`, porque no necesitan saber los tipos. */
const rigor = {
  // Cero `any`, cero aserciones sin guarda. `as const` sigue permitido.
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
  '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
  '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
  '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
  // Si el compilador se queja, se arregla el código: no se le manda callar.
  '@typescript-eslint/ban-ts-comment': [
    'error',
    { 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true, 'ts-check': false },
  ],
  eqeqeq: ['error', 'always'],
  'no-console': 'error',
  'no-param-reassign': ['error', { props: false }],
  'object-shorthand': 'error',
  'prefer-template': 'error',
};

export default tseslint.config(
  {
    // Una regla no se apaga desde el archivo que la incumple. Si estorba, se discute aquí, a la vista.
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' },
  },
  {
    ignores: [
      'dist/**',
      '.astro/**',
      '.cache/**',
      '.worktrees/**',
      '.equipo/**',
      '.stryker-tmp/**',
      'coverage/**',
      'reports/**',
      'playwright-report/**',
      'test-results/**',
      'ejemplos/**',
      'rayosx/**',
      'datos/**',
      'public/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      ...rigor,
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { requireDefaultForNonUnion: true, considerDefaultExhaustiveForUnions: false },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/prefer-readonly': 'error',
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    },
  },
  {
    // Determinismo: un motor del dominio da siempre el mismo resultado para la misma entrada.
    files: ['src/domain/**/*.ts'],
    ignores: ['**/*.prueba.ts', '**/*.propiedades.ts', '**/_pruebas/**'],
    rules: {
      'no-restricted-properties': [
        'error',
        { property: 'random', message: 'Usa el generador con semilla de #dominio/azar.' },
        { property: 'now', message: 'El dominio no lee el reloj: recibe el instante.' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "NewExpression[callee.name='Date'][arguments.length=0], CallExpression[callee.name='Date']",
          message: 'El dominio no lee el reloj: recibe el instante.',
        },
        {
          // `format()` sin argumentos da la fecha de hoy, y el resultado depende del idioma de la máquina.
          selector: "MemberExpression[object.name='Intl'][property.name='DateTimeFormat']",
          message: 'El dominio no da formato a las fechas: hazlo en la interfaz.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx,astro}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true, project: './tsconfig.json' } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'dominio', pattern: 'src/domain' },
        { type: 'aplicacion', pattern: 'src/application' },
        { type: 'infraestructura', pattern: 'src/infrastructure' },
        { type: 'composicion', pattern: 'src/ui/composicion' },
        { type: 'composicion', pattern: 'src/pages' },
        { type: 'ui', pattern: 'src/ui' },
      ],
      'boundaries/files': [
        { pattern: '**/*.prueba.{ts,tsx}', category: 'prueba' },
        { pattern: '**/*.propiedades.{ts,tsx}', category: 'prueba' },
        { pattern: '**/_pruebas/**', category: 'prueba' },
      ],
    },
    rules: { 'boundaries/dependencies': ['error', fronteras] },
  },
  {
    files: ['src/ui/**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ['**/*.{prueba,propiedades}.{ts,tsx}', '**/_pruebas/**/*.{ts,tsx}', 'pruebas/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...casosAMano] },
  },
  {
    // Un clic que solo llega con el ratón deja fuera a quien usa el teclado. Un <button> y una pieza del banco se
    // enfocan y responden a Intro; cualquier otro elemento, no.
    files: ['src/ui/{laboratorios,instrumentos}/**/*.tsx', 'src/ui/laboratorio/_muestra/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "JSXOpeningElement[name.type='JSXIdentifier'][name.name=/^[a-z]/][name.name!='button']" +
            ":not(:has(JSXSpreadAttribute > CallExpression[callee.name='pieza']))" +
            ":not(:has(JSXSpreadAttribute > CallExpression[callee.property.name='pieza']))" +
            ' > JSXAttribute[name.name=/^on(?:Click|DoubleClick|(?:Pointer|Mouse)(?:Down|Up)|Touch(?:Start|End))$/]',
          message:
            'Con el teclado no se llega aquí: ponlo en un <button> o en una pieza, con {...pieza(id)}.',
        },
        // Dos bloques con la misma regla no se suman: aquí manda este, también en las pruebas.
        ...casosAMano,
      ],
    },
  },
  ...astro.configs.recommended,
  {
    // El código de un `<script>` llega como un archivo que no está en el disco. Con el servicio de tipos
    // no se podría analizar, y el complemento de Astro se calla ese error.
    files: ['**/*.astro/*.ts'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: { parserOptions: { projectService: false, project: null } },
  },
  {
    // Los tipos de los `.astro` los comprueba `astro check`; estas reglas, todo lo demás.
    files: ['**/*.astro', '**/*.astro/*.ts'],
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: { ...rigor, 'no-undef': 'off', 'no-unused-vars': 'off' },
  },
  {
    // Las herramientas de línea de órdenes hablan por la consola.
    files: ['herramientas/**/*.ts', 'servidor/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['**/*.{prueba,propiedades}.{ts,tsx}', 'pruebas/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-expressions': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
    },
  },
);

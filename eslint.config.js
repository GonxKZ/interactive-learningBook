// @ts-check
import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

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

export default tseslint.config(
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
      // Cero `any`, cero aserciones sin guarda. `as const` sigue permitido.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { requireDefaultForNonUnion: true, considerDefaultExhaustiveForUnions: false },
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/prefer-readonly': 'error',
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      eqeqeq: ['error', 'always'],
      'no-console': 'error',
      'no-param-reassign': ['error', { props: false }],
      'object-shorthand': 'error',
      'prefer-template': 'error',
    },
  },
  {
    // Determinismo: un motor del dominio da siempre el mismo resultado para la misma entrada.
    files: ['src/domain/**/*.ts'],
    ignores: ['**/*.prueba.ts', '**/*.propiedades.ts', '**/_pruebas/**'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Usa el generador con semilla de #dominio/azar.' },
        { object: 'Date', property: 'now', message: 'El dominio no lee el reloj: recibe el instante.' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'El dominio no lee el reloj.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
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
  ...astro.configs.recommended,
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

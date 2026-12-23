import { describe, expect, it } from 'vitest';
import { ESCENAS } from '#dominio/instrumentos/ins-errores-paso-a-paso/escenas.ts';
import { textoDe } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { leerPrograma } from './leer.ts';

describe('leer un programa', () => {
  it.each(
    ESCENAS.flatMap(({ id, programa, contra }) => [
      [id, programa] as const,
      ...(contra === undefined ? [] : [[`${id}, la otra historia`, contra.programa] as const]),
    ]),
  )('el de «%s» se lee igual que se escribe', (_, programa) => {
    expect(leerPrograma(textoDe(programa).join('\n'))).toEqual(programa);
  });

  it('da igual cómo se ponga de espacios, y las líneas en blanco no cuentan', () => {
    expect(
      leerPrograma('\n  char*a=malloc( 24 ) ;\n\n strcpy( a , "di \\"hola\\" y \\\\" );\nputs(a);'),
    ).toEqual([
      { clase: 'pedir', en: 'a', bytes: 24 },
      { clase: 'copiar', en: 'a', texto: 'di "hola" y \\' },
      { clase: 'imprimir', que: 'a' },
    ]);
  });

  it.each([
    ['', 'El programa no tiene ninguna línea.'],
    ['char *a = malloc(24)', 'La línea 1 no acaba en punto y coma.'],
    ['a = malloc(24);', 'La línea 1 usa «a» sin declararlo. Le falta un «char *» delante.'],
    ['char *a = malloc(24);\nchar *a = malloc(8);', 'La línea 2 declara «a» otra vez. Sobra el «char *».'],
    [
      'char *a = malloc(24);\nfree(b);',
      'La línea 2 no compila: usa «b», que no está declarado en ninguna línea anterior.',
    ],
    ['char *free = malloc(24);', 'La línea 1 no compila: «free» no puede ser el nombre de una variable.'],
    ['char *a = malloc(2000);', 'Entre todos los «malloc» se pueden pedir 1024 bytes, y aquí se piden 2000.'],
    [`char *a = malloc(8);\nstrcpy(a, "${'x'.repeat(121)}");`, 'El texto de la línea 2 pasa de 120 letras.'],
    [
      `char *a = malloc(8);\n${'puts(a);\n'.repeat(12)}`,
      'En la hoja caben 12 líneas, y este programa tiene 13.',
    ],
  ])('dice qué está mal en %j', (texto, error) => {
    expect(leerPrograma(texto)).toEqual({ error });
  });

  it('lo que la mesa no sabe ejecutar no se adivina', () => {
    const suyo = leerPrograma('char *a = calloc(3, 8);');
    expect(suyo).toEqual({ error: expect.stringMatching(/^La línea 1 no se entiende\. /u) });
  });
});

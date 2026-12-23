import { describe, expect, it } from 'vitest';
import { analizar, nombreDe } from './analizador.ts';
import { fraseEnOrden, textoDe } from './frase.ts';
import { dondeSeAparta, ordenDe, RECETAS } from './recetas.ts';
import { entender } from './significado.ts';

/** Lo que dice cada receta de la última declaración del texto y en qué pieza se equivoca. */
function leer(texto: string) {
  const analisis = analizar(texto, 'cpp');
  const declarado = entender(analisis).declarados.at(-1);
  const nodo = Object.values(analisis.nodos).find(
    (uno) => uno.regla === 'declarador-completo' && uno.id === declarado?.nodo,
  );
  if (declarado === undefined || nodo?.regla !== 'declarador-completo')
    throw new Error(`No declara nada: ${texto}`);
  expect(nombreDe(nodo.declarador)?.nombre).toBe(declarado.nombre);
  const { capas } = declarado.lectura;
  return RECETAS.map((receta) => {
    const orden = ordenDe(receta, nodo.declarador, capas);
    const fallo = dondeSeAparta(orden, capas);
    expect(orden).toHaveLength(capas.length);
    return `${fallo === null ? 'bien' : `falla en la ${fallo + 1}`}: ${textoDe(fraseEnOrden(declarado, orden, analisis))}`;
  });
}

describe('las recetas para leer declaraciones', () => {
  it('coinciden cuando no hay paréntesis ni dos sufijos seguidos', () => {
    for (const texto of ['int *p;', 'extern int *a[3];', 'int f(char);', 'int **const *p;', 'int *f();']) {
      const [buena, ...otras] = leer(texto);
      expect(otras).toEqual([buena, buena]);
      expect(buena).toMatch(/^bien: /u);
    }
  });

  it('de derecha a izquierda, los paréntesis que agrupan no se ven', () => {
    expect(leer('extern int (*a)[3];')).toMatchInlineSnapshot(`
      [
        "bien: \`a\` es un puntero a un array de 3 \`int\`",
        "falla en la 1: \`a\` es un array de 3 punteros a \`int\`",
        "bien: \`a\` es un puntero a un array de 3 \`int\`",
      ]
    `);
  });

  it('la espiral salta al `*` cuando aún queda un sufijo pegado al nombre', () => {
    expect(leer('extern int *m[2][3];')).toMatchInlineSnapshot(`
      [
        "bien: \`m\` es un array de 2 arrays de 3 punteros a \`int\`",
        "falla en la 1: \`m\` es un array de 3 arrays de 2 punteros a \`int\`",
        "falla en la 2: \`m\` es un array de 2 punteros a arrays de 3 \`int\`",
      ]
    `);
  });

  it('la espiral acaba lo de dentro de un paréntesis antes de salir', () => {
    expect(leer('extern int *(*(*f)(int))[2];')).toMatchInlineSnapshot(`
      [
        "bien: \`f\` es un puntero a una función que recibe un \`int\` y devuelve un puntero a un array de 2 punteros a \`int\`",
        "falla en la 1: \`f\` es un array de 2 funciones que reciben un \`int\` y devuelven un puntero a un puntero a un puntero a \`int\`",
        "bien: \`f\` es un puntero a una función que recibe un \`int\` y devuelve un puntero a un array de 2 punteros a \`int\`",
      ]
    `);
  });

  it('cambiar de sitio dos piezas iguales no se nota', () => {
    expect(leer('extern int a[2][2];')[1]).toMatch(/^bien: /u);
    expect(leer('extern int a[2][5];')[1]).toMatch(/^falla en la 1: /u);
  });

  it('distingue los calificadores, las clases y las listas de parámetros', () => {
    const [punteros, referencias, miembros, funciones] = [
      'extern int *const (*(*f)[2])[2];',
      'extern int &(*(&f)(int))(int);',
      'struct S; extern int S::*(S::*const (*f)[2])[2];',
      'extern int (*(*f)(int))(int);',
    ].map((texto) => leer(texto).map((lectura) => /^[^:]+/u.exec(lectura)?.[0]));
    expect({ punteros, referencias, miembros, funciones }).toMatchInlineSnapshot(`
      {
        "funciones": [
          "bien",
          "falla en la 1",
          "bien",
        ],
        "miembros": [
          "bien",
          "falla en la 1",
          "bien",
        ],
        "punteros": [
          "bien",
          "falla en la 1",
          "bien",
        ],
        "referencias": [
          "bien",
          "falla en la 1",
          "bien",
        ],
      }
    `);
  });

  it('una lectura más corta que la buena se aparta donde se acaba', () => {
    const { capas } = entender(analizar('extern int *a[3];', 'cpp')).declarados[0]?.lectura ?? { capas: [] };
    expect(dondeSeAparta(capas.slice(0, 1), capas)).toBe(1);
    expect(dondeSeAparta([], [])).toBeNull();
  });
});

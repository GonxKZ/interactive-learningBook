import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { leerCapitulo } from './lector.ts';

/**
 * Identificadores que Astro 7.5.1, sin SmartyPants, puso a cada titular al construir `pruebas/contenido/titulares/titulares.mdx.txt`
 * como capítulo de verdad (copiado a `contenido/v1/titulares.mdx`), sacados del HTML generado. El de «¿?»
 * salió vacío: Astro escribió `<h2 id>`. El archivo acaba en `.txt` para que Prettier no lo toque: al dar
 * formato a un MDX junta los espacios dobles y cambia los asteriscos, y eso cambia los identificadores.
 */
const DE_ASTRO = [
  'el-nombre-está-en-el-texto-lo-nombrado-en-la-memoria',
  'un-dibujo-con-dos-ejes',
  'qué-pasa-si',
  'qué-pasa-si-1',
  'cuatro-preguntas----dos-respuestas',
  'tres-----guiones',
  'pegados--sin-espacio',
  'el-tlb-por-dentro',
  'una-línea-con-código-y-énfasis-y-fuerza',
  'comillas-españolas-y-rectas-y-simples',
  'ejercicios',
  'ejercicios-1',
  'ejercicios-2',
  'c23-y-x86-64-100--de-25-ghz',
  'ñandú-pingüino-áéíóú-ü',
  'con--comentario--expresión',
  'con-llaves',
  'número-1º-y-2ª-y--y--y-µ',
  'abc-y-a_b-y-ab-y-ab',
  'título-con-enlace-aquí',
  'un--doble---espacio',
  '',
  '-1',
  'con-cita--al-final',
  'con-hito-dentro',
  'nivel-cuatro',
  'griego-λ-y-flecha--y--y-',
  'con',
  'titular-dentro-de-nota',
  'con-1-nota-al-pie',
  'fin',
  // Añadidos después y comprobados con otra construcción: imagen, salto de línea en un titular
  // subrayado, enlaces por referencia, guiones dentro de código y notas al pie renumeradas.
  'con--dentro',
  'unodos',
  'con-referencia-y-corta',
  'con-código--con-guiones-y-tlb',
  'con-2-otra-nota-y-1-la-primera',
  // Llamadas con nombre: la del párrafo anterior se lleva el 3, la del titular el 4 aunque esté en
  // mayúsculas, y una llamada sin nota se queda como texto.
  'con-4-llamada-con-nombre',
  'con-nadie-llamada-sin-nota',
];

const titulares = readFileSync(
  new URL('../../../pruebas/contenido/titulares/titulares.mdx.txt', import.meta.url),
  'utf8',
);

describe('identificadores de los titulares', () => {
  test('coinciden uno a uno con los que puso Astro al construir el mismo capítulo', () => {
    expect(leerCapitulo('titulares', titulares).titulares.map((titular) => titular.id)).toEqual(DE_ASTRO);
  });

  test('una nota definida antes de su primera llamada no gasta número', () => {
    // Comprobado construyendo este mismo texto: Astro escribió <h2 id="titular-con1-llamada">.
    const fuente = [
      '[^a]: Nota definida antes, con espacios.',
      '## Titular con[^b] llamada',
      '[^b]: Otra nota.',
      'Y aquí se llama a la primera[^a].',
    ].join('\n\n');
    expect(leerCapitulo('cap', fuente).titulares.map((titular) => titular.id)).toEqual([
      'titular-con1-llamada',
    ]);
  });

  test('solo los ## y ### que no están dentro de nada son apartados', () => {
    const { secciones } = leerCapitulo('titulares', titulares);
    expect(secciones.map(({ id, nivel }) => `${nivel} ${id}`)).toEqual(
      DE_ASTRO.filter((id) => !['nivel-cuatro', 'titular-dentro-de-nota'].includes(id)).map(
        (id) => `${id === 'un-dibujo-con-dos-ejes' || id === 'ejercicios-2' ? 3 : 2} titulares#${id}`,
      ),
    );
  });

  test('el título de un apartado es su texto visible, sin las expresiones', () => {
    const { secciones } = leerCapitulo('titulares', titulares);
    expect(secciones.map((seccion) => seccion.titulo).slice(4, 10)).toEqual([
      'Cuatro preguntas -- dos respuestas',
      'Tres --- guiones',
      'Pegados--sin espacio',
      'El TLB por dentro',
      'Una línea con código y énfasis y fuerza',
      'Comillas «españolas» y "rectas" y \'simples\'',
    ]);
    expect(secciones[15]?.titulo).toBe('Con expresión');
    expect(secciones.slice(-7).map((seccion) => seccion.titulo)).toEqual([
      'Con dentro',
      'Uno dos',
      'Con referencia y corta',
      'Con código--con-guiones y TLB',
      'Con otra nota y la primera',
      'Con llamada con nombre',
      'Con [^nadie] llamada sin nota',
    ]);
  });
});

describe('componentes escritos', () => {
  const fuente = [
    'Antes de todo, <Define id="nombre">nombre</Define>.',
    '',
    '## Primero',
    '',
    'Uso <T id="pila" adelanto="Zona de memoria.">pila</T> y <Mito n={6} />.',
    '',
    '<Predice id="que-imprime" pregunta="¿Qué imprime?" ejemplo="cap/colgante">',
    "  <Opcion correcta salida={'7\\n8'}>Siete</Opcion>",
    '  <Opcion salida={`9`}>Nueve</Opcion>',
    '</Predice>',
    '',
    '### Segundo',
    '',
    '<Cronologia hitos={[\'ms-1960-algol\', "ms-1967-bcpl"]} />',
    '<Ejecucion id="cap/x" desde={-1} hasta={variable} />',
    '<Nota {...resto}>Aparte</Nota>',
    '<abbr title="x">X</abbr>',
  ].join('\n');

  test('cada uno con sus atributos leídos, su línea, su apartado y lo que lo rodea', () => {
    expect(leerCapitulo('cap', fuente).apariciones).toEqual([
      { componente: 'Define', atributos: { id: 'nombre' }, seccion: null, linea: 1, dentro: [] },
      {
        componente: 'T',
        atributos: { id: 'pila', adelanto: 'Zona de memoria.' },
        seccion: 'cap#primero',
        linea: 5,
        dentro: [],
      },
      { componente: 'Mito', atributos: { n: 6 }, seccion: 'cap#primero', linea: 5, dentro: [] },
      {
        componente: 'Predice',
        atributos: { id: 'que-imprime', pregunta: '¿Qué imprime?', ejemplo: 'cap/colgante' },
        seccion: 'cap#primero',
        linea: 7,
        dentro: [],
      },
      {
        componente: 'Opcion',
        atributos: { correcta: true, salida: '7\n8' },
        seccion: 'cap#primero',
        linea: 8,
        dentro: ['Predice'],
      },
      {
        componente: 'Opcion',
        atributos: { salida: '9' },
        seccion: 'cap#primero',
        linea: 9,
        dentro: ['Predice'],
      },
      {
        componente: 'Cronologia',
        atributos: { hitos: ['ms-1960-algol', 'ms-1967-bcpl'] },
        seccion: 'cap#segundo',
        linea: 14,
        dentro: [],
      },
      {
        componente: 'Ejecucion',
        atributos: { id: 'cap/x', desde: -1, hasta: null },
        seccion: 'cap#segundo',
        linea: 15,
        dentro: [],
      },
      { componente: 'Nota', atributos: { '{…}': null }, seccion: 'cap#segundo', linea: 16, dentro: [] },
      { componente: 'abbr', atributos: { title: 'x' }, seccion: 'cap#segundo', linea: 17, dentro: [] },
    ]);
  });
});

describe('defectos de forma', () => {
  function defectosDe(fuente: string): readonly string[] {
    return leerCapitulo('cap', fuente).defectos.map(
      ({ linea, que, arreglo }) => `${linea}: ${que} · ${arreglo}`,
    );
  }

  test('un MDX que no se puede leer dice dónde se rompe', () => {
    const [defecto = ''] = defectosDe('## Uno\n\nTexto <T id="x">sin cerrar.\n');
    expect(defecto).toMatch(/^3: El MDX no se puede leer: .+ · Corrige la sintaxis en esa línea$/u);
  });

  test('un componente de bloque que nadie cierra dice en qué línea se abrió', () => {
    // El analizador no da la línea aparte cuando el archivo acaba con el componente abierto.
    const [defecto = ''] = defectosDe('## Uno\n\n<Nota titulo="x">\n\nTexto de la nota.\n\n## Dos\n');
    expect(defecto).toMatch(/^3: El MDX no se puede leer: .*<Nota>/u);
  });

  test('un titular de nivel 1', () => {
    expect(defectosDe('# Título\n')).toEqual([
      '1: El capítulo tiene un titular de nivel 1 · El título lo pone la página: empieza los apartados con ##',
    ]);
  });

  test('una lista puede mezclar números y textos, pero no lo que haya que ejecutar', () => {
    const { apariciones } = leerCapitulo(
      'cap',
      "<Codigo llamadas={[3, 'malloc(']} />\n\n<Codigo llamadas={[3, uno]} />\n",
    );
    expect(apariciones.map(({ atributos }) => atributos)).toEqual([
      { llamadas: [3, 'malloc('] },
      { llamadas: null },
    ]);
  });

  test('un titular dentro de un componente, de una cita o de una lista', () => {
    expect(defectosDe('<Nota>\n\n## Dentro\n\n</Nota>\n\n> ## Citado\n\n- ### En lista\n')).toEqual([
      '3: El titular «Dentro» está dentro de <Nota> y no abre apartado · Sácalo fuera o escríbelo en negrita',
      '7: El titular «Citado» está dentro de una cita y no abre apartado · Sácalo fuera o escríbelo en negrita',
      '9: El titular «En lista» está dentro de una lista y no abre apartado · Sácalo fuera o escríbelo en negrita',
    ]);
  });

  test('un titular con fórmula, con nota al pie o sin letras', () => {
    expect(defectosDe('## La ley $S = 1/(1-p)$\n\n## Con nota[^a]\n\n[^a]: Nota.\n\n## ¿?\n')).toEqual([
      '1: El titular «La ley S = 1/(1-p)» lleva una fórmula, y su dirección saldría ilegible · Saca la fórmula al texto del apartado',
      '3: El titular «Con nota» lleva una llamada a nota al pie · Quítala y explica lo que haga falta con <Nota> en el texto',
      '7: El titular «¿?» no tiene letras ni cifras y se queda sin dirección · Escríbelo con palabras',
    ]);
  });

  test('una llamada a nota al pie cuenta aunque la nota tenga espacios, y sin nota no es llamada', () => {
    expect(defectosDe('## Con nota[^b]\n\n[^B]: Una nota larga.\n\n## Sin nota[^c]\n')).toEqual([
      '1: El titular «Con nota» lleva una llamada a nota al pie · Quítala y explica lo que haga falta con <Nota> en el texto',
    ]);
  });

  test('un titular cuya dirección sería la de algo incrustado en la página', () => {
    const fuente =
      '## Ejemplo de saltos\n\n#### Medicion sin tilde\n\n## Medición con tilde\n\n## Ejercicios\n';
    expect(defectosDe(fuente)).toEqual([
      '1: La dirección del titular «Ejemplo de saltos» sería «ejemplo-de-saltos», y las que empiezan por «ejemplo-» son de los ejemplos · Empieza el titular con otra palabra',
      '3: La dirección del titular «Medicion sin tilde» sería «medicion-sin-tilde», y las que empiezan por «medicion-» son de las mediciones · Empieza el titular con otra palabra',
    ]);
  });

  test('un titular escrito como etiqueta HTML', () => {
    expect(defectosDe('<h2>Suelto</h2>\n')).toEqual([
      '1: El titular está escrito como <h2> y no tendrá dirección · Escríbelo con ##',
    ]);
  });
});

describe('lo que ocupa cada tema', () => {
  test('cuenta las palabras de la prosa desde <Desarrolla> hasta el siguiente apartado', () => {
    const fuente = [
      '## Uno',
      '',
      '<Desarrolla tema="medir" />',
      '',
      'Medir el `tiempo` cuesta: <T id="ciclo">ciclos</T> y más.',
      '',
      '```c',
      'int x = 1;',
      '```',
      '',
      '$$',
      'a + b',
      '$$',
      '',
      '#### Un detalle sin apartado',
      '',
      '- Dos palabras $x$.',
      '',
      '## Dos',
      '',
      '<Desarrolla tema="contar" />',
      '',
      '> Una dos-tres <Nota>cuatro</Nota>.',
      '',
      '<Desarrolla tema={variable} />',
    ].join('\n');
    expect(leerCapitulo('cap', fuente).desarrollos).toEqual([
      { tema: 'medir', palabras: 9, linea: 3 },
      { tema: 'contar', palabras: 3, linea: 21 },
    ]);
  });

  test('un capítulo que no se puede leer no desarrolla nada', () => {
    expect(leerCapitulo('cap', '<Desarrolla tema="x"').desarrollos).toEqual([]);
  });
});

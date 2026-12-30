import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ejecutar } from './orden.ts';

let raiz = '';

function escribir(ruta: string, texto: string): void {
  const completa = join(raiz, ruta);
  mkdirSync(dirname(completa), { recursive: true });
  writeFileSync(completa, texto);
}

beforeEach(() => {
  raiz = mkdtempSync(join(tmpdir(), 'prosa-'));
});

afterEach(() => {
  rmSync(raiz, { recursive: true, force: true });
});

describe('la orden de revisión', () => {
  it('con --todo revisa el contenido entero y falla si hay errores', () => {
    escribir('contenido/v1/uno.mdx', '## Algo\n\nCabe destacar que la caché ayuda.\n');
    escribir('contenido/v1/dos.mdx', 'Nada que decir.\n');
    const { salida, codigo } = ejecutar(['--todo'], raiz);
    expect(codigo).toBe(1);
    expect(salida).toContain('contenido/v1/uno.mdx:3:1  error  cubrirse');
    expect(salida).toContain('1 error y ningún aviso en 1 de 2 archivos.');
  });

  it('con solo avisos termina bien', () => {
    escribir('contenido/v1/uno.mdx', 'Es rápido, seguro y fiable.\n');
    const { salida, codigo } = ejecutar(['contenido/v1/uno.mdx'], raiz);
    expect(codigo).toBe(0);
    expect(salida).toContain('aviso  triada');
  });

  it('revisa los datos en TypeScript y se salta las pruebas', () => {
    escribir('contenido/plan/volumen-1.ts', "export const v = { promesa: 'En resumen, aprenderás.' };\n");
    escribir('contenido/plan/volumen-1.prueba.ts', "const x = { promesa: 'En resumen, nada.' };\n");
    const { salida } = ejecutar(['contenido'], raiz);
    expect(salida).toContain('contenido/plan/volumen-1.ts:1:30  error  resumen');
    expect(salida).not.toContain('volumen-1.prueba.ts');
  });

  it('revisa también las fichas de las obras, que están en JSON por líneas', () => {
    escribir('contenido/v1/uno.mdx', 'Nada que decir.\n');
    escribir(
      'datos/textos/obras/05.jsonl',
      '{"id":"a","resumen":"Bien.","porQueImporta":"Cabe destacar que es corta."}\n',
    );
    escribir('datos/instantanea/obras.jsonl', '{"id":"a","resumen":"Cabe destacar."}\n');
    const { salida, codigo } = ejecutar(['--todo'], raiz);
    expect(codigo).toBe(1);
    expect(salida).toContain('datos/textos/obras/05.jsonl:1:46  error  cubrirse');
    expect(salida).toContain('1 error y ningún aviso en 1 de 2 archivos.');
  });

  it('de una obra añadida lee lo que se escribe en el libro, y no su título, que va en su idioma', () => {
    escribir(
      'datos/anadidas/paper-2019.json',
      '{ "title": "Actually, it is robust", "edition": "en resumen, la tercera",\n"why_essential": "Cabe destacar que es corta.",\n"web_ready_summary": "En resumen, repasa los árboles." }\n',
    );
    escribir('datos/procedencia.json', '{ "why_essential": "Cabe destacar que es corta." }\n');
    const { salida, codigo } = ejecutar(['--todo'], raiz);
    expect(codigo).toBe(1);
    expect(salida.match(/^datos\S+/gmu)).toEqual([
      'datos/anadidas/paper-2019.json:1:50',
      'datos/anadidas/paper-2019.json:2:19',
      'datos/anadidas/paper-2019.json:3:23',
    ]);
  });

  it('revisa el texto de la portada como el de un capítulo, con el título puesto por la página', () => {
    escribir('src/ui/apertura/descenso.mdx', '## Una fila\n\nCabe destacar que se abre entera.\n');
    escribir('src/ui/apertura/pelicula.ts', "export const x = 'Cabe destacar que dura poco.';\n");
    const { salida, codigo } = ejecutar(['--todo'], raiz);
    expect(codigo).toBe(1);
    expect(salida.match(/^src\S+ {2}error {2}\S+/gmu)).toEqual([
      'src/ui/apertura/descenso.mdx:3:1  error  cubrirse',
    ]);
  });

  it('revisa los textos de laboratorios e instrumentos y los manifiestos de los ejemplos, y nada más de ahí', () => {
    const mal = "export const x = () => 'Son 40 000 bytes';\n";
    escribir('src/domain/laboratorios/lab02/comun/textos.ts', mal);
    escribir('src/domain/instrumentos/ins-uno/piezas.ts', mal);
    escribir('src/domain/instrumentos/ins-uno/escenas.ts', mal);
    escribir('src/ui/laboratorio/textos.ts', mal);
    escribir('src/domain/instrumentos/ins-uno/piezas.prueba.ts', mal);
    escribir('src/domain/instrumentos/ins-uno/motor.ts', mal);
    escribir('src/domain/hipergrafo/textos.ts', mal);
    escribir('ejemplos/uno/manifiesto.json', '{ "titulo": "Son 40 000 bytes" }\n');
    escribir('ejemplos/uno/resultados.json', '{ "titulo": "Son 40 000 bytes" }\n');
    escribir('ejemplos/uno/programa.ts', "const x = { titulo: 'Son 40 000 bytes' };\n");
    const { salida, codigo } = ejecutar(['--todo'], raiz);
    expect(codigo).toBe(1);
    expect(salida.split('\n').filter((linea) => linea.includes('error  numeros'))).toEqual([
      'ejemplos/uno/manifiesto.json:1:18  error  numeros',
      'src/domain/instrumentos/ins-uno/escenas.ts:1:29  error  numeros',
      'src/domain/instrumentos/ins-uno/piezas.ts:1:29  error  numeros',
      'src/domain/laboratorios/lab02/comun/textos.ts:1:29  error  numeros',
      'src/ui/laboratorio/textos.ts:1:29  error  numeros',
    ]);
    expect(salida).toContain('se escribe «40\u202f000», con espacio fino irrompible.');
  });

  it('en un capítulo, un número mal separado es un error, salvo en los sitios donde no es prosa', () => {
    const texto = [
      'Son 40 000 bytes, 9.000 líneas y 2.5 GHz.',
      '',
      'Imprime `40 000`, con GCC 15.2.0, según el apartado 6.5.6 y https://ejemplo.org/9.000.',
      '',
      '```text',
      'Son 40 000 bytes y 9.000 líneas',
      '```',
      '',
    ].join('\n');
    for (const ruta of ['contenido/v1/uno.mdx', 'contenido/v1/uno.md']) {
      escribir(ruta, texto);
      const { salida } = ejecutar([ruta], raiz);
      expect(salida.split('\n').filter((linea) => / {2}(?:error|aviso) {2}/u.test(linea))).toEqual([
        `${ruta}:1:5  error  numeros`,
        `${ruta}:1:19  error  numeros`,
        `${ruta}:1:34  error  numeros`,
      ]);
    }
  });

  it('una línea que no es JSON es un error con su sitio', () => {
    escribir('datos/textos/obras/05.jsonl', '{"id":"a"}\n{"id":\n');
    expect(ejecutar(['--todo'], raiz).salida).toContain(
      'datos/textos/obras/05.jsonl:2:1  error  archivo-ilegible',
    );
  });

  it('da el resultado en JSON', () => {
    escribir('docs/guia.md', '# Guía\n\nCabe destacar algo.\n');
    const { salida, codigo } = ejecutar(['--json', 'docs'], raiz);
    expect(codigo).toBe(1);
    expect(JSON.parse(salida)).toMatchObject({ archivos: 1, errores: 1, avisos: 0 });
  });

  it('no avisa de las palabras que presenta la ontología', () => {
    escribir('contenido/v1/uno.mdx', 'El overhead de la llamada.\n');
    expect(ejecutar(['contenido/v1'], raiz).salida).toContain('anglicismo');
    escribir(
      'contenido/ontologia/sobrecoste.ts',
      "export const t = definirTermino({ nombre: 'overhead', variantes: [], definicion: 'Lo que cuesta de más.' });\n",
    );
    expect(ejecutar(['contenido/v1'], raiz).salida).not.toContain('anglicismo');
  });

  it('un archivo que no se puede leer es un error con su sitio', () => {
    escribir('contenido/v1/roto.mdx', 'Texto.\n\n<Nota titulo="a">\n');
    const { salida, codigo } = ejecutar(['--todo'], raiz);
    expect(codigo).toBe(1);
    expect(salida).toMatch(/contenido\/v1\/roto\.mdx:\d+:\d+ {2}error {2}archivo-ilegible/u);
  });

  it('una opción que no existe se explica sin traza y con el uso', () => {
    const uso =
      'Uso: pnpm prosa [--json] [--todo | archivo o carpeta…]\nSin rutas revisa los textos que cambia esta rama. Con --todo, el libro entero: contenido/, las fichas de\ndatos/textos/ y de datos/anadidas/, los manifiestos de ejemplos/ y los textos de la portada, de los laboratorios y\nde los instrumentos.\nCon --json da el resultado en JSON.\n';
    expect(ejecutar(['--libro'], raiz)).toEqual({
      salida: `pnpm prosa no tiene la opción --libro.\n${uso}`,
      codigo: 1,
    });
    expect(ejecutar(['contenido', '-j'], raiz).salida).toBe(`pnpm prosa no tiene la opción -j.\n${uso}`);
    expect(ejecutar(['--json=si'], raiz)).toEqual({
      salida: `--json va sola, sin «=» ni valor detrás.\n${uso}`,
      codigo: 1,
    });
    expect(ejecutar(['--todo', 'contenido'], raiz)).toEqual({
      salida: `Con --todo se revisa el libro entero: quita las rutas.\n${uso}`,
      codigo: 1,
    });
  });

  it('acepta --json detrás de las rutas y una ruta que empieza por guion detrás de --', () => {
    escribir('docs/-raro.md', '# Guía\n\nCabe destacar algo.\n');
    const { salida, codigo } = ejecutar(['docs', '--json'], raiz);
    expect(codigo).toBe(1);
    expect(JSON.parse(salida)).toMatchObject({ archivos: 1, errores: 1 });
    expect(ejecutar(['--', 'docs/-raro.md'], raiz).salida).toContain('docs/-raro.md:3:1  error  cubrirse');
  });

  it('una ruta que no existe es un error', () => {
    const { salida, codigo } = ejecutar(['no-existe.mdx'], raiz);
    expect(codigo).toBe(1);
    expect(salida).toContain('No existe: no-existe.mdx');
  });
});

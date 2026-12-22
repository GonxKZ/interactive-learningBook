import { describe, expect, it } from 'vitest';
import { celda, dato, rotulo, titulo } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { numeros } from './numeros.ts';

/** El espacio fino irrompible que separa los millares. */
const FINO = '\u202f';
const DURO = '\u00a0';
const ESTRECHO = '\u2009';

/** Lo que propone el aviso para cada número mal escrito. */
const propuestas = (texto: string): string[][] =>
  hallazgosDe(numeros, texto).map(({ fragmento, mensaje }) => [fragmento, mensaje]);

function calla(textos: readonly string[]): void {
  for (const texto of textos) expect(propuestas(texto), texto).toEqual([]);
}

describe('los números como manda la RAE', () => {
  it('es un error', () => {
    expect(hallazgosDe(numeros, 'Hay 1.840 obras.').map(({ regla, gravedad }) => [regla, gravedad])).toEqual([
      ['numeros', 'error'],
    ]);
  });

  it('deja los números bien escritos', () => {
    calla([
      'Hay 1840 obras, 4096 bytes por página y 7 volúmenes.',
      `Son 16${FINO}384 partículas y 1${FINO}000${FINO}000 de pasos.`,
      `Tarda 2,5 ns, 0,125 ms o 16${FINO}384,75 ciclos.`,
      'Salió en 1972 y cambió en 2011.',
      'Un 25 % de 128 sale a 32.',
    ]);
  });

  it('los millares no llevan punto: cuatro cifras juntas, y cinco o más con espacio fino', () => {
    expect(propuestas('Son 1.840 obras.')).toEqual([
      ['1.840', '«1.840» lleva un punto en los millares: se escribe «1840», sin nada en medio.'],
    ]);
    expect(propuestas('Son 16.384 partículas y 10.000.000 de pasos.')).toEqual([
      [
        '16.384',
        `«16.384» lleva un punto en los millares: se escribe «16${FINO}384», con espacio fino irrompible.`,
      ],
      [
        '10.000.000',
        `«10.000.000» lleva un punto en los millares: se escribe «10${FINO}000${FINO}000», con espacio fino irrompible.`,
      ],
    ]);
    expect(propuestas('Quedan 9.000.')).toHaveLength(1);
    expect(propuestas('(1.024)')).toHaveLength(1);
  });

  it('los millares tampoco llevan comas, si son dos grupos o más: uno solo puede ser un decimal', () => {
    expect(propuestas('Son 1,048,576 bytes.')).toEqual([
      [
        '1,048,576',
        `«1,048,576» separa los millares con comas: se escribe «1${FINO}048${FINO}576», con espacio fino irrompible.`,
      ],
    ]);
    calla(['Tarda 1,024 ms.', 'Los casos 1, 048, 576.', 'Es 0,125,250.', 'Van 1,048,5761 y 1,048,576,1.']);
  });

  it('cuatro cifras no llevan ningún espacio', () => {
    for (const blanco of [FINO, DURO, ESTRECHO]) {
      expect(propuestas(`Son 1${blanco}840 obras.`)).toEqual([
        [`1${blanco}840`, `«1${blanco}840» tiene cuatro cifras: se escribe «1840», sin nada en medio.`],
      ]);
    }
  });

  it('el espacio de los millares es el fino irrompible, no otro', () => {
    for (const blanco of [' ', DURO, ESTRECHO]) {
      expect(propuestas(`Son 16${blanco}384 partículas.`)).toEqual([
        [
          `16${blanco}384`,
          `«16${blanco}384» puede partirse entre dos líneas o quedar ancho: se escribe «16${FINO}384», con espacio fino irrompible.`,
        ],
      ]);
    }
    expect(fragmentosDe(numeros, `Son 1${FINO}000 000 de pasos.`)).toEqual(['1 000 000']);
  });

  it('un espacio corriente entre dos números de los que no salen millares no es un separador', () => {
    calla([
      'En 1991 128 nodos eran muchos.',
      'El volumen 3 200 páginas más tarde.',
      'Va de 12 34 a 56.',
      'El C++98 100 veces.',
    ]);
  });

  it('cinco cifras seguidas se separan si son una cantidad de algo', () => {
    expect(propuestas('Hay 65536 páginas.')).toEqual([
      [
        '65536',
        `«65536» son muchas cifras seguidas: se escribe «65${FINO}536», con espacio fino irrompible.`,
      ],
    ]);
    expect(fragmentosDe(numeros, 'Con 1048576 bytes y 100000 ns basta.')).toEqual(['1048576', '100000']);
  });

  it('un nombre, una norma, un puerto o una errata no son cantidades', () => {
    calla([
      'Llega al 80386 en 1985.',
      'Empieza por 00012 bytes.',
      'La norma ISO 14882 es la de C++.',
      'La UART 16550 que emula QEMU.',
      'Escucha en el puerto 10240 y cambia después.',
      'Corrige la errata 13134 del chip.',
      'El 80386 además tiene paginación.',
      'El 68000 es otro.',
      'Hay 1840 obras.',
    ]);
  });

  it('los decimales llevan coma cuando detrás va una unidad', () => {
    expect(propuestas('Va a 2.5 GHz.')).toEqual([
      ['2.5', '«2.5» lleva un punto en los decimales: se escribe «2,5», con coma.'],
    ]);
    expect(fragmentosDe(numeros, 'Sube un 0.5 %, tarda 0.125 ms y rinde 1.75 veces más.')).toEqual([
      '0.5',
      '0.125',
      '1.75',
    ]);
  });

  it('una versión, un apartado o una dirección no son decimales ni millares', () => {
    calla([
      'GCC 15.2 y Clang 21.1 lo aceptan.',
      'Con GCC 15.2.0 no pasa.',
      'El apartado 6.7.9 lo cuenta.',
      'Lo dice en 6.5.6.',
      'Lo prohíbe el párrafo 6.5.6.100.',
      'Está en la dirección 0x7fff 1000.',
      'Desde Linux 2.6.100 va mejor.',
      'La versión 2.100 lo arregla.',
      'Las versiones 2.100 y siguientes.',
      'El controlador 580.126 sirve.',
      'Escribe a 192.168.100.200 y espera.',
      'Lo cita x.100 y a/1.024.',
    ]);
  });

  it('las asignaturas del MIT se llaman con un punto', () => {
    calla([
      'La clase 3 de MIT 6.172 lo recomienda.',
      'Se usa en los cursos 6.828 y 6.824.',
      'Las prácticas de 6.828 escriben un núcleo.',
      'Viene en los apuntes del 6.172.',
      'Es la asignatura 18.404 del instituto.',
    ]);
    expect(fragmentosDe(numeros, 'Son 6.172 fichas.')).toEqual(['6.172']);
    expect(fragmentosDe(numeros, 'El MIT tiene 11.500 alumnos.')).toEqual(['11.500']);
  });

  it('mira todos los textos, y no lo que va como código, en una dirección o entre comillas', () => {
    expect(
      fragmentosDe(
        numeros,
        titulo(2, 'Las 1.024 líneas'),
        celda('2.048'),
        rotulo('4.096 bytes'),
        dato('8.192'),
      ),
    ).toEqual(['1.024', '2.048', '4.096', '8.192']);
    calla(['Imprime `1.024`, dice «1.024» y está en https://ejemplo.org/1.024.']);
  });
});

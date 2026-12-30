import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { antes, indexar, salto, van } from './indice.ts';
import { mesaDelTelar } from './instrumento.ts';
import { seAcabo } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDelTelar;
const LEER: Accion = { tipo: 'leer' };

const buscar = (patron: string, texto = 'patata'): Estado => motor.iniciar({ texto, patron });

function entera(inicio: Estado) {
  const pasos: { readonly estado: Estado; readonly dicho: string }[] = [];
  let estado = inicio;
  while (!seAcabo(estado)) {
    const paso = motor.reducir(estado, LEER);
    estado = paso.estado;
    pasos.push({ estado, dicho: paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ') });
  }
  return { estado, pasos };
}

const intervalos = (patron: string): readonly string[] =>
  entera(buscar(patron)).pasos.map(({ estado }) => `${estado.desde} ${estado.hasta}`);

describe('el índice', () => {
  it('las columnas de «patata» son las del capítulo', () => {
    const indice = indexar('patata');
    expect(indice.ultima.join('')).toBe('attp$aa');
    expect(indice.primera.join('')).toBe('$aaaptt');
    // La última columna de la tabla que imprime `bwt.py`.
    expect(indice.ultima.map((_, fila) => salto(indice, fila))).toEqual([1, 5, 6, 4, 0, 2, 3]);
  });

  it('las dos cuentas', () => {
    const indice = indexar('patata');
    expect(['$', 'a', 'p', 't'].map((letra) => antes(indice, letra))).toEqual([0, 1, 4, 5]);
    expect([0, 1, 5, 6, 7].map((fila) => van(indice, 'a', fila))).toEqual([0, 1, 1, 2, 3]);
  });

  propiedad.prop([fc.string({ unit: fc.constantFrom('a', 'b', 'c'), maxLength: 12 })])(
    'saltando de L a F desde la fila 0 sale el texto entero, de atrás adelante',
    (texto) => {
      const indice = indexar(texto);
      let [fila, vuelta] = [0, ''];
      while (indice.ultima[fila] !== '$' && vuelta.length < texto.length) {
        vuelta = (indice.ultima[fila] ?? '') + vuelta;
        fila = salto(indice, fila);
      }
      expect(vuelta).toBe(texto);
      expect(indice.ultima[fila]).toBe('$');
    },
  );
});

describe('la búsqueda', () => {
  it('da los mismos intervalos que el programa del capítulo', () => {
    expect(intervalos('ata')).toEqual(['1 4', '5 7', '2 4']);
    expect(intervalos('pata')).toEqual(['1 4', '5 7', '2 4', '4 5']);
    expect(intervalos('tapa')).toEqual(['1 4', '4 5', '2 2']);
  });

  it('los patrones del ejercicio se vacían donde dice la solución', () => {
    const { estado } = entera(buscar('aata'));
    expect([estado.leidas, estado.hasta - estado.desde]).toEqual([4, 0]);
    expect(entera(buscar('tatt')).estado.leidas).toBe(2);
    expect(entera(buscar('taap')).estado.leidas).toBe(2);
  });

  propiedad.prop([
    fc.string({ unit: fc.constantFrom('a', 'b', 'c'), minLength: 1, maxLength: 14 }),
    fc.string({ unit: fc.constantFrom('a', 'b', 'c'), minLength: 1, maxLength: 5 }),
  ])('cuenta las veces que está el patrón', (texto, patron) => {
    const { estado } = entera(buscar(patron, texto));
    const veces = Array.from(texto).filter((_, lugar) => texto.startsWith(patron, lugar)).length;
    expect(Math.max(0, estado.hasta - estado.desde)).toBe(veces);
  });

  propiedad.prop([
    fc.string({ unit: fc.constantFrom('a', 'b', 'c'), minLength: 1, maxLength: 14 }),
    fc.string({ unit: fc.constantFrom('a', 'b', 'c'), minLength: 1, maxLength: 5 }),
  ])('los saltos no se cruzan nunca', (texto, patron) => {
    let estado = buscar(patron, texto);
    while (!seAcabo(estado)) {
      const paso = motor.reducir(estado, LEER);
      for (const suceso of paso.sucesos) {
        if (suceso.tipo !== 'lee') continue;
        expect(suceso.saltos.map(({ a }) => a)).toEqual(
          suceso.saltos.map((_, lugar) => suceso.desde + lugar),
        );
      }
      ({ estado } = paso);
    }
  });
});

describe('cómo se cuenta', () => {
  const dichos = (patron: string, texto?: string): readonly string[] =>
    entera(buscar(patron, texto)).pasos.map(({ dicho }) => dicho);

  it('qué filas quedan después de cada letra', () => {
    expect(dichos('pata')).toEqual([
      'Las filas que empiezan por «a» van de la 1 a la 3.',
      'Las filas que empiezan por «ta» van de la 5 a la 6.',
      'Las filas que empiezan por «ata» van de la 2 a la 3.',
      'La fila que empieza por «pata» es la 4. El patrón está una vez.',
    ]);
    expect(dichos('ta').at(-1)).toBe(
      'Las filas que empiezan por «ta» van de la 5 a la 6. El patrón está 2 veces.',
    );
  });

  it('por qué se para', () => {
    expect(dichos('tapa').at(-1)).toBe(
      'En esas filas no hay ninguna a en L, así que «apa» no está en el texto. No hace falta seguir leyendo.',
    );
    // Aquí se vacía con la última que quedaba por leer.
    expect(dichos('aata').at(-1)).toBe(
      'En esas filas no hay ninguna a en L, así que «aata» no está en el texto.',
    );
    expect(dichos('mata')).toHaveLength(4);
    expect(dichos('mata').at(-1)).toBe('En el texto no hay ninguna m, y no hay nada que buscar.');
  });

  it('antes de cada paso, qué letra toca', () => {
    expect(motor.describir(LEER, buscar('pata'))).toBe('Leer la última letra, la a');
    const [primero] = entera(buscar('pata')).pasos;
    expect(motor.describir(LEER, primero?.estado ?? buscar('pata'))).toBe('Leer la t que hay delante');
    const { estado } = entera(buscar('pata'));
    expect(motor.describir(LEER, estado)).toBe('Seguir leyendo el patrón');
    expect(motor.siguiente(estado)).toBeNull();
    const [suceso] = motor.reducir(estado, LEER).sucesos;
    expect(suceso === undefined ? '' : motor.narrar(suceso).texto).toBe('La búsqueda ya ha acabado.');
  });
});

describe('las piezas', () => {
  it('el patrón, las columnas y las filas que quedan', () => {
    const inicio = buscar('pata');
    expect(['patron', 'ele', 'efe', 'quedan'].map((id) => motor.examinar(inicio, id)?.valor)).toEqual([
      ...['«pata», sin leer', 'attp$aa', '$aaaptt', '7 filas, desde la 0'],
    ]);
    const [, segundo, , cuarto] = entera(inicio).pasos;
    const [tras2, tras4] = [segundo?.estado ?? inicio, cuarto?.estado ?? inicio];
    expect(motor.examinar(tras2, 'patron')?.valor).toBe('«pata», leído hasta «ta»');
    expect(motor.examinar(tras2, 'quedan')).toMatchObject({
      valor: '2 filas, desde la 5',
      explicacion: 'Son las que empiezan por «ta», y siempre están seguidas.',
    });
    expect(motor.examinar(tras4, 'quedan')?.valor).toBe('1 fila, desde la 4');
    expect(motor.examinar(entera(buscar('tapa')).estado, 'quedan')).toMatchObject({
      valor: 'ninguna',
      explicacion: 'Lo que se ha leído no está en el texto.',
    });
    expect(motor.examinar(inicio, 'nada')).toBeNull();
  });
});

it('las escenas son dos', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['dos-patrones', 'libre']);
});

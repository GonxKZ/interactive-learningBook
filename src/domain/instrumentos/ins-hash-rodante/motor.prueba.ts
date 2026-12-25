import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelHash } from './instrumento.ts';
import { cuantosSitios, falsos, idDeCifra, idDeSitio, motor, numeroDe, pesoDe } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const ENTRE_97: Configuracion = { texto: '481571628', patron: '7162', divisor: 97 };
const ENTRE_9: Configuracion = { texto: '4312431234', patron: '1234', divisor: 9 };
const ENTRE_8: Configuracion = { texto: '723481234', patron: '1234', divisor: 8 };
const NO_ESTA: Configuracion = { texto: '1111', patron: '12', divisor: 97 };

function tras(configuracion: Configuracion, pasos = Infinity): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < pasos && motor.siguiente(estado) !== null; i += 1)
    ({ estado } = motor.reducir(estado, { tipo: 'seguir' }));
  return estado;
}

const pieza = (estado: Estado, id: string) => motor.examinar(estado, id);
const narrar = (configuracion: Configuracion, pasos: number): string =>
  motor
    .reducir(tras(configuracion, pasos), { tipo: 'seguir' })
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('de 4815 a 8157', () => {
  it('se quita, se corre y se pone, y el resto es el de 8157', () => {
    expect([0, 1, 2, 3, 4].map((pasos) => tras(ENTRE_97, pasos).resto)).toEqual([62, 62, 39, 2, 9]);
    expect([0, 1, 2, 3, 4].map((pasos) => numeroDe(tras(ENTRE_97, pasos)))).toEqual([
      4815, 4815, 815, 8150, 8157,
    ]);
    expect(8157 % 97).toBe(9);
    expect(pesoDe(ENTRE_97)).toBe(30);
    expect(cuantosSitios(ENTRE_97)).toBe(6);
  });

  it('acaba en el quinto sitio, con una sola comparación', () => {
    const final = tras(ENTRE_97);
    expect(final).toMatchObject({ sitio: 4, resto: 81, comparaciones: 1, fase: 'acabado' });
    expect(final.sitios.map(({ resto }) => resto)).toEqual([62, 9, 19, 90, 81]);
  });

  it('si no está, para en el último sitio', () => {
    expect(tras(NO_ESTA)).toMatchObject({ sitio: 2, fase: 'acabado', comparaciones: 0 });
    expect(tras(NO_ESTA).sitios.map(({ hallazgo }) => hallazgo)).toEqual([
      'distinto',
      'distinto',
      'distinto',
    ]);
  });
});

describe('los divisores malos', () => {
  it('con 9 coinciden cinco que no son', () => {
    expect(falsos(tras(ENTRE_9))).toBe(5);
    expect(pesoDe(ENTRE_9)).toBe(1);
  });

  it('con 8 la primera cifra no pesa nada', () => {
    expect(falsos(tras(ENTRE_8))).toBe(1);
    expect(pesoDe(ENTRE_8)).toBe(0);
  });

  it('un falso en el último sitio también acaba la búsqueda', () => {
    const final = tras({ texto: '0021', patron: '12', divisor: 9 });
    expect(final.sitios.at(-1)).toEqual({ resto: 3, hallazgo: 'falso' });
    expect(final.fase).toBe('acabado');
  });
});

describe('lo que se cuenta de cada pieza', () => {
  it('del resto, de dónde ha salido', () => {
    expect(pieza(tras(ENTRE_97, 0), 'resto')).toMatchObject({
      nombre: 'El resto de la ventana',
      valor: '62',
      explicacion: 'Es lo que sobra al dividir 4815 entre 97. No es el que se busca.',
      relaciones: [{ tipo: 'describe', hacia: 'numero' }],
    });
    expect(pieza(tras(ENTRE_97, 2), 'resto')?.explicacion).toBe(
      'Se ha quitado el 4 de la izquierda, que valía 4 × 30. Si da negativo se suma 97 hasta que deje de serlo.',
    );
    expect(pieza(tras(ENTRE_97, 3), 'resto')?.explicacion).toBe(
      'Se ha multiplicado por 10, y se han quitado todos los 97 que cabían.',
    );
    expect(pieza(tras(ENTRE_97), 'resto')?.explicacion).toBe(
      'Es lo que sobra al dividir 7162 entre 97, y ha salido sin leer la ventana entera. Es el que se busca.',
    );
  });

  it('del número, del patrón y de lo que vale la primera cifra', () => {
    expect(pieza(tras(ENTRE_97, 3), 'numero')).toMatchObject({
      nombre: 'El número de la ventana',
      valor: '8150',
    });
    expect(pieza(tras(ENTRE_97), 'buscado')).toMatchObject({
      nombre: 'El resto del patrón',
      valor: '81',
      explicacion: 'Es lo que sobra al dividir 7162 entre 97. Se calcula una vez, antes de empezar.',
    });
    expect(pieza(tras(ENTRE_97), 'peso')).toMatchObject({
      nombre: 'Lo que vale la primera cifra',
      valor: '30',
      explicacion: 'Un uno en ese puesto son 1000, y entre 97 sobran 30.',
    });
    expect(pieza(tras(ENTRE_8), 'peso')?.explicacion).toBe(
      'Un uno en ese puesto son 1000, que es múltiplo de 8. La primera cifra no cambia el resto.',
    );
  });

  it('de una cifra, dónde está y cuántas veces se ha usado', () => {
    const estado = tras(ENTRE_97, 2);
    expect(pieza(estado, idDeCifra(0))).toMatchObject({
      nombre: 'Cifra 1 del texto',
      valor: '4, ya ha salido',
      explicacion: 'Se ha usado dos veces, al entrar y al salir, por mucho que midiera la ventana.',
    });
    expect(pieza(estado, idDeCifra(3))).toMatchObject({
      valor: '5, en la ventana',
      explicacion: 'Se ha usado una vez, al entrar.',
    });
    expect(pieza(estado, idDeCifra(4))).toMatchObject({
      valor: '7, sin leer',
      explicacion: 'La ventana todavía no ha llegado.',
    });
    expect(pieza(tras(ENTRE_97, 4), idDeCifra(4))?.valor).toBe('7, en la ventana');
    expect(pieza(estado, 'cifra-9')).toBeNull();
  });

  it('de un sitio, su resto y qué ha salido', () => {
    expect(pieza(tras(ENTRE_97), idDeSitio(5))).toMatchObject({
      nombre: 'Sitio 6',
      valor: 'sin mirar',
      explicacion: 'La ventana todavía no se ha parado aquí.',
    });
    expect(pieza(tras(ENTRE_97), idDeSitio(0))).toMatchObject({
      valor: 'resto 62, no coincide',
      explicacion: 'Con restos distintos los números también lo son, y no hace falta mirar las cifras.',
    });
    expect(pieza(tras(ENTRE_97), idDeSitio(4))).toMatchObject({
      valor: 'resto 81, está aquí',
      explicacion: 'Coinciden el resto y las cifras.',
    });
    expect(pieza(tras(ENTRE_9, 1), idDeSitio(0))).toMatchObject({
      valor: 'resto 1, coincide',
      explicacion: 'Falta comparar las cifras, porque dos números distintos pueden dejar el mismo resto.',
    });
    expect(pieza(tras(ENTRE_9, 2), idDeSitio(0))).toMatchObject({
      valor: 'resto 1, coincide y no es',
      explicacion: 'Los dos números dejan el mismo resto. Se han comparado las cifras y no son las mismas.',
    });
    expect(pieza(tras(ENTRE_97), 'sitio-6')).toBeNull();
  });
});

describe('lo que se lee en cada paso', () => {
  it('cada cuenta, con sus números', () => {
    expect(narrar(ENTRE_97, 0)).toBe('El resto es 62 y el del patrón, 81. Aquí no puede estar.');
    expect(narrar(ENTRE_97, 1)).toBe('Sale el 4, que valía 4 × 30. El resto queda en 39.');
    expect(narrar(ENTRE_97, 2)).toBe(
      'Todo pasa un puesto a la izquierda, que es multiplicar por 10. El resto queda en 2.',
    );
    expect(narrar(ENTRE_97, 3)).toBe('Entra el 7 por la derecha. El resto queda en 9.');
  });

  it('las coincidencias, las falsas y la buena', () => {
    expect(narrar(ENTRE_9, 0)).toBe('El resto es 1, el mismo que el del patrón.');
    expect(narrar(ENTRE_9, 1)).toBe('Se comparan las cifras y no son las mismas. Era una coincidencia.');
    expect(narrar(ENTRE_97, 17)).toBe('Se comparan las cifras y son las mismas. Está aquí.');
    expect(narrar(ENTRE_97, 99)).toBe('La búsqueda ya ha acabado.');
    expect(narrar(NO_ESTA, 8)).toBe(
      'El resto es 11 y el del patrón, 12. Aquí no puede estar. No quedan más sitios.',
    );
    expect(narrar({ texto: '21', patron: '12', divisor: 9 }, 1)).toBe(
      'Se comparan las cifras y no son las mismas. Era una coincidencia. No quedan más sitios.',
    );
  });

  it('y antes de darlo, lo que va a pasar', () => {
    const antes = (configuracion: Configuracion, pasos: number): string =>
      motor.describir({ tipo: 'seguir' }, tras(configuracion, pasos));
    expect([0, 1, 2, 3].map((pasos) => antes(ENTRE_97, pasos))).toEqual([
      'Se compara el resto con el del patrón',
      'Sale la primera cifra',
      'Todo pasa un puesto a la izquierda',
      'Entra la cifra siguiente',
    ]);
    expect(antes(ENTRE_9, 1)).toBe('Se comparan las cifras una a una');
  });
});

describe('las preguntas', () => {
  it.each([
    ['una-sale-y-otra-entra', 'Solo donde está', 'Solo en uno, el último.'],
    ['entre-nueve', 'En cinco', 'En cinco. Entre 9, el 10 deja lo mismo que el 1'],
    ['entre-ocho', 'La primera', 'Por eso 7234 y 1234 dejan el mismo resto.'],
  ])('%s: %s', (id, esperada, dice) => {
    const escena = mesaDelHash.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    expect(escena?.prediccion?.opciones[respuesta.opcion]).toBe(esperada);
    expect(respuesta.explicacion).toContain(dice);
  });
});

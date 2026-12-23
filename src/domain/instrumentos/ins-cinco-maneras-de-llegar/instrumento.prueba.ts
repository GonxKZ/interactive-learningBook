import { describe, expect, it } from 'vitest';
import { mesaDeLasManeras } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';

const { ficha, motor, escenarios } = mesaDeLasManeras;

const empezarEn = (id: string): Estado => {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return motor.iniciar(escena.configuracion);
};
const contar = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);
const seguir = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const lleva = (estado: Estado, manera: string): string | undefined =>
  motor.examinar(estado, `manera/${manera}`)?.cifras?.find(({ nombre }) => nombre === 'Lleva')?.valor;

const crece = empezarEn('la-caja-crece');

describe('lo que cuenta', () => {
  it('la mudanza, quién entra y a dónde lleva cada manera', () => {
    expect(contar(crece, { tipo: 'anadir' })).toEqual([
      'En la caja no cabe otra. Pide otro array de 8 casillas en `0x1020`, copia las 4 partículas y libera el viejo.',
      '`e` entra en la casilla 4. En la tabla le toca el lugar 4, con generación 0.',
      'La dirección, el puntero y la referencia llevan a memoria liberada.',
      'El índice y el handle llevan a `c`, en la casilla 2.',
    ]);
  });

  it('quién se va y quién ocupa su casilla', () => {
    expect(contar(crece, { tipo: 'quitar', posicion: 2 })).toEqual([
      '`c` se va de la casilla 2. Su lugar en la tabla, el 2, sube de generación.',
      '`d`, que era la última, pasa de la casilla 3 a la 2 para no dejar un hueco.',
      'La dirección, el puntero, la referencia y el índice llevan a `d`, que es otra partícula.',
      'El handle no lleva a ningún sitio, porque la generación no coincide.',
    ]);
  });

  it('la memoria que se vuelve a repartir', () => {
    const crecida = seguir(crece, { tipo: 'anadir' });
    expect(contar(crecida, { tipo: 'pedir-otra' })).toEqual([
      'Otra parte del programa pide cuatro casillas, y le dan las de `0x1000`.',
      'La dirección lleva a `Y`, que es de otra parte del programa.',
      'El puntero y la referencia llevan a un trozo que ya no es el suyo, y usarlo es comportamiento indefinido.',
    ]);
  });

  it('por qué no se puede hacer algo', () => {
    expect(contar(crece, { tipo: 'quitar', posicion: 9 })).toEqual([
      'En esa casilla no hay ninguna partícula que quitar.',
    ]);
    const conOtra = seguir(crece, { tipo: 'pedir-otra' });
    expect(contar(conOtra, { tipo: 'pedir-otra' })).toEqual([
      'La otra parte del programa ya tiene su trozo.',
    ]);
  });

  it('distingue la caja llena de haberse quedado sin letras', () => {
    const anadir: Accion = { tipo: 'anadir' };
    const llena = seguir(crece, ...Array.from({ length: 12 }, () => anadir));
    expect(contar(llena, anadir)).toEqual([
      'La caja no crece más. Con dieciséis partículas ya se ve lo que pasa.',
    ]);
    const cambios = Array.from({ length: 22 }, (): Accion[] => [{ tipo: 'quitar', posicion: 0 }, anadir]);
    const conTres = seguir(crece, ...cambios.flat(), { tipo: 'quitar', posicion: 0 });
    expect(contar(conTres, anadir)).toEqual([
      'Se han acabado las letras para nombrar partículas. Vuelve al principio para seguir.',
    ]);
  });
});

describe('el guion', () => {
  it('se gasta al seguirlo y espera si el lector hace otra cosa', () => {
    const inicio = empezarEn('se-va-la-vigilada');
    expect(motor.siguiente(inicio)).toEqual({ tipo: 'quitar', posicion: 2 });
    const desviado = seguir(inicio, { tipo: 'ordenar' });
    expect(motor.siguiente(desviado)).toEqual({ tipo: 'quitar', posicion: 2 });
    const casi = seguir(inicio, { tipo: 'quitar', posicion: 1 });
    expect(motor.siguiente(casi)).toEqual({ tipo: 'quitar', posicion: 2 });
    const alFinal = seguir(inicio, { tipo: 'quitar', posicion: 2 }, { tipo: 'anadir' });
    expect(motor.siguiente(alFinal)).toBeNull();
  });

  it('una acción que no procede no cambia nada', () => {
    expect(motor.reducir(crece, { tipo: 'quitar', posicion: 9 }).estado).toBe(crece);
  });
});

describe('las piezas', () => {
  it('la partícula se muda y sigue siendo la misma pieza', () => {
    const crecida = seguir(crece, { tipo: 'anadir' });
    expect(motor.examinar(crece, 'particula/c')?.padre).toBe('bloque/1/2');
    expect(motor.examinar(crecida, 'particula/c')?.padre).toBe('bloque/2/2');
    expect(motor.examinar(crecida, 'bloque/1/2')).toMatchObject({ valor: '`c`', partes: [] });
  });

  it('un trozo liberado no promete que sus bytes sigan como estaban', () => {
    const crecida = seguir(crece, { tipo: 'anadir' });
    expect(motor.examinar(crecida, 'bloque/1')?.explicacion).toBe(
      'Ya no es de nadie, y puede ocuparlo quien pida memoria.',
    );
    expect(motor.examinar(crecida, 'bloque/1/2')?.explicacion).toBe('Empieza en `0x1010`.');
    expect(ficha.omite.some((nota) => nota.includes('`free` apunta sus datos'))).toBe(true);
  });

  it('cada manera dice qué guarda y a dónde lleva', () => {
    const crecida = seguir(crece, { tipo: 'anadir' });
    expect(motor.examinar(crecida, 'manera/puntero')?.valor).toBe('`0x1010`');
    expect(motor.examinar(crecida, 'manera/handle')?.valor).toBe('lugar 2, generación 0');
    expect(['direccion', 'indice'].map((manera) => lleva(crecida, manera))).toEqual([
      'a memoria liberada',
      'a `c`',
    ]);
  });

  it('las flechas acaban donde lleva cada una, y la del handle pasa por la tabla', () => {
    const crecida = seguir(crece, { tipo: 'anadir' });
    const hacia = (id: string): readonly string[] =>
      motor.examinar(crecida, id)?.relaciones.map((relacion) => relacion.hacia) ?? [];
    expect(['manera/puntero', 'manera/indice', 'manera/handle', 'tabla/2'].map(hacia)).toEqual([
      ['bloque/1/2'],
      ['bloque/2/2'],
      ['tabla/2'],
      ['bloque/2/2'],
    ]);
  });

  it.each(['bloque/9', 'bloque/1/4', 'tabla/7', 'tabla/1/2', 'particula/z', 'manera/otra', 'bloque/01', ''])(
    '«%s» no existe',
    (id) => {
      expect(motor.examinar(crece, id)).toBeNull();
    },
  );
});

describe('las respuestas de las escenas', () => {
  it.each([
    ['la-caja-crece', 'El índice y el handle'],
    ['se-va-la-vigilada', 'Solo el handle'],
    ['se-van-otras', 'Solo el handle'],
    ['otro-orden', 'Solo el handle'],
  ])('en %s, la buena es «%s»', (id, buena) => {
    const escena = escenarios.find((una) => una.id === id);
    const prediccion = escena?.prediccion;
    if (escena === undefined || prediccion?.segun !== 'esta-historia') throw new Error('sin predicción');
    const estado = seguir(motor.iniciar(escena.configuracion), ...escena.configuracion.guion);
    expect(prediccion.opciones[prediccion.correcta([{ estado, terminada: true }])]).toBe(buena);
  });
});

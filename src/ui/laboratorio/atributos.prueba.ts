import { describe, expect, it } from 'vitest';
import { mesaDeCuenta, motorDeCuenta } from '#aplicacion/laboratorio/_pruebas/cuenta.ts';
import { crearExaminador } from '#aplicacion/laboratorio/examen.ts';
import { crearReproductor, instantes } from '#aplicacion/laboratorio/reproductor.ts';
import { repartir, sinMarcas, SIN_ATENCION } from './atributos.ts';

const reproductor = crearReproductor(mesaDeCuenta);
const inicio = reproductor.abrir('dos-hilos');
const examinador = crearExaminador(motorDeCuenta);
const enPaso = (marca: number) => {
  const [instante] = instantes(reproductor.ordenar(inicio, { tipo: 'ir', marca }));
  if (instante === undefined) throw new Error('Falta la historia');
  return instante;
};

describe('lo que hace tocable una pieza', () => {
  it('dice cómo se llama y cuánto vale, y si el paso la ha cambiado', () => {
    const { pieza } = repartir(examinador, enPaso(1), SIN_ATENCION, 'pantalla');
    expect(pieza('hilo-1')).toEqual({
      'data-pieza': 'hilo-1',
      'data-elegida': undefined,
      'data-senalada': undefined,
      'data-cambiada': '',
      'data-vecina': undefined,
      role: 'button',
      tabIndex: -1,
      'aria-label': 'Hilo 1: 1 de 2 vueltas',
    });
    expect(pieza('hilo-2')['data-cambiada']).toBeUndefined();
  });

  it('la que tiene partes es un grupo: dentro de un botón, el lector de pantalla no las encontraría', () => {
    const { pieza } = repartir(examinador, enPaso(1), SIN_ATENCION, 'pantalla');
    expect(motorDeCuenta.examinar(enPaso(1).estado, 'hilos')?.partes).toContain('hilo-1');
    expect(pieza('hilos')).toMatchObject({ role: 'group', tabIndex: -1 });
    expect(pieza('hilo-1').role).toBe('button');
  });

  it('en la partida no ha cambiado nada', () => {
    expect(repartir(examinador, enPaso(0), SIN_ATENCION, 'pantalla').pieza('cuenta')['data-cambiada']).toBe(
      undefined,
    );
  });

  it('marca la elegida, la señalada y las que tienen algo que ver con la elegida', () => {
    const { pieza } = repartir(examinador, enPaso(1), { elegida: 'cuenta', senalada: 'hilos' }, 'pantalla');
    expect(pieza('cuenta')).toMatchObject({ 'data-elegida': '', 'data-vecina': undefined });
    expect(pieza('hilos')).toMatchObject({ 'data-senalada': '', 'data-vecina': undefined });
    expect(pieza('hilo-1')['data-vecina']).toBe('');
  });

  it('basta con señalar una para que se enciendan las que tienen algo que ver', () => {
    const { pieza } = repartir(examinador, enPaso(1), { elegida: null, senalada: 'cuenta' }, 'pantalla');
    expect(pieza('hilo-1')).toMatchObject({ 'data-elegida': undefined, 'data-vecina': '' });
  });

  it('no enciende la que se llama igual que la de otra lámina', () => {
    const conOtraLamina = crearExaminador({
      ...motorDeCuenta,
      examinar: (estado, id) => {
        const pieza = motorDeCuenta.examinar(estado, id);
        return pieza === null || id !== 'hilo-1'
          ? pieza
          : {
              ...pieza,
              relaciones: [
                { tipo: 'apunta', hacia: 'hilo-2', enLamina: 'lam-cpu', explicacion: 'Es otro hilo.' },
              ],
            };
      },
    });
    const { pieza } = repartir(conOtraLamina, enPaso(1), { elegida: 'hilo-1', senalada: null }, 'pantalla');
    expect(pieza('hilo-2')['data-vecina']).toBeUndefined();
  });

  it('en papel no hay botones ni nombres ocultos', () => {
    expect(repartir(examinador, enPaso(1), SIN_ATENCION, 'papel').pieza('cuenta')).toMatchObject({
      role: undefined,
      tabIndex: undefined,
      'aria-label': undefined,
      'data-cambiada': '',
    });
  });

  it('no se rompe si la vista dibuja algo que el motor no conoce', () => {
    expect(repartir(examinador, enPaso(1), SIN_ATENCION, 'pantalla').pieza('nada')['aria-label']).toBe(
      undefined,
    );
  });
});

describe('lo que hace tocable una flecha', () => {
  it('se enciende con cualquiera de sus dos extremos', () => {
    const encendida = (elegida: string | null, senalada: string | null = null) =>
      repartir(examinador, enPaso(1), { elegida, senalada }, 'pantalla').relacion('hilo-1', 'cuenta')[
        'data-encendida'
      ];
    expect(encendida('hilo-1')).toBe('');
    expect(encendida('cuenta')).toBe('');
    expect(encendida(null, 'cuenta')).toBe('');
    expect(encendida('hilo-2')).toBeUndefined();
    expect(encendida(null)).toBeUndefined();
  });

  it('dice de dónde sale y adónde llega', () => {
    const { relacion } = repartir(examinador, enPaso(1), SIN_ATENCION, 'papel');
    expect(relacion('hilo-1', 'cuenta')).toMatchObject({
      'data-relacion': 'hilo-1 cuenta',
      'data-desde': 'hilo-1',
      'data-hacia': 'cuenta',
    });
  });
});

describe('un texto sin sus marcas', () => {
  it('conserva las palabras', () => {
    expect(sinMarcas('El valor de `x` es *otro*: [[tlb|la TLB]] y [[tlb]]')).toBe(
      'El valor de x es otro: la TLB y tlb',
    );
    expect(sinMarcas(String.raw`\*p vale 3`)).toBe('*p vale 3');
    expect(sinMarcas('La línea 2: `int *p = &x;`')).toBe('La línea 2: int *p = &x;');
  });
});

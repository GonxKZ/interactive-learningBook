import { describe, expect, it } from 'vitest';
import { mesaDeLoQueNoSeEscribe } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';
import { LENGUAJES, PROGRAMAS } from './programas.ts';
import type { Lenguaje } from './programas.ts';

const { motor, escenarios } = mesaDeLoQueNoSeEscribe;

const empezar = (id: string): Estado => {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return motor.iniciar(escena.configuracion);
};

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const avanzar = (estado: Estado, pasos: number): Estado =>
  hacer(estado, ...Array.from({ length: pasos }, (): Accion => ({ tipo: 'avanzar' })));

const contar = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

const ponerEn = (lenguaje: Lenguaje, calladas: boolean): Estado =>
  motor.iniciar({ lenguaje, alLadoDeC: true, calladas });

describe('avanzar', () => {
  it('cuenta una vuelta entera', () => {
    let estado = ponerEn('java', false);
    const contado: string[] = [];
    for (let paso = 0; paso < 7; paso += 1) {
      contado.push(...contar(estado, { tipo: 'avanzar' }));
      estado = avanzar(estado, 1);
    }
    expect(contado).toEqual([
      'Empieza el programa.',
      'Nace la partícula, con `x` a 0 y `v` a 3.',
      'Queda una vuelta por dar, la 1.',
      'Se llama a `mover`.',
      '`x` pasa de 0 a 3.',
      '`mover` ha terminado y se vuelve al bucle.',
      'Se escribe `paso 1: x = 3`.',
    ]);
  });

  it('acaba después de tres vueltas, y ya no se mueve', () => {
    const final = avanzar(ponerEn('python', false), 40);
    expect(final.calculo.salida).toEqual(['paso 1: x = 3', 'paso 2: x = 6', 'paso 3: x = 9']);
    expect(motor.siguiente(final)).toBeNull();
    expect(motor.reducir(final, { tipo: 'avanzar' }).estado).toBe(final);
    expect(contar(final, { tipo: 'avanzar' })).toEqual(['El programa ya ha terminado.']);
  });

  it('dice que no quedan vueltas y que el programa acaba', () => {
    const casi = avanzar(ponerEn('c', false), 17);
    expect(contar(casi, { tipo: 'avanzar' })).toEqual(['No quedan vueltas por dar.']);
    expect(contar(avanzar(casi, 1), { tipo: 'avanzar' })).toEqual(['El programa termina.']);
  });

  it('con lo callado a la vista, lo cuenta detrás de cada operación', () => {
    const antesDeSumar = avanzar(ponerEn('cpp', true), 4);
    expect(contar(antesDeSumar, { tipo: 'avanzar' })).toEqual([
      '`x` pasa de 0 a 3.',
      'Sin estar escrito: `x` y `v` a secas se leen como `this->x` y `this->v`, los campos del objeto que ha llegado.',
    ]);
    expect(contar(avanzar(ponerEn('cpp', false), 4), { tipo: 'avanzar' })).toHaveLength(1);
  });

  it('cada paso tiene nombre', () => {
    expect(motor.describir({ tipo: 'avanzar' }, ponerEn('rust', false))).toBe('Arrancar');
    expect(motor.describir({ tipo: 'avanzar' }, avanzar(ponerEn('rust', false), 1))).toBe(
      'Crear la partícula',
    );
    expect(motor.describir({ tipo: 'avanzar' }, avanzar(ponerEn('rust', false), 40))).toBe('Terminar');
  });
});

describe('cambiar de lenguaje', () => {
  it('sigue por el mismo punto del cálculo', () => {
    const antes = avanzar(ponerEn('java', true), 5);
    const despues = hacer(antes, { tipo: 'cambiar-de-lenguaje', a: 'bash' });
    expect(despues).toEqual({ ...antes, lenguaje: 'bash' });
    expect(contar(antes, { tipo: 'cambiar-de-lenguaje', a: 'bash' })).toEqual([
      'El mismo cálculo, escrito en Bash. Va por el mismo punto.',
    ]);
    expect(motor.describir({ tipo: 'cambiar-de-lenguaje', a: 'bash' }, antes)).toBe('Leer el de Bash');
  });

  it('al que ya está no hace nada', () => {
    const estado = ponerEn('java', true);
    expect(motor.reducir(estado, { tipo: 'cambiar-de-lenguaje', a: 'java' }).estado).toBe(estado);
    expect(contar(estado, { tipo: 'cambiar-de-lenguaje', a: 'java' })).toEqual([
      'Ya estás leyendo el de Java.',
    ]);
  });
});

describe('enseñar lo que no está escrito', () => {
  it('se enciende y se apaga', () => {
    const apagado = ponerEn('rust', false);
    const encender: Accion = { tipo: 'ensenar-lo-callado', si: true };
    expect(hacer(apagado, encender).calladas).toBe(true);
    expect(contar(apagado, encender)).toEqual([
      'Aparece lo que Rust hace sin que esté escrito. Son 2 cosas.',
    ]);
    expect(contar(ponerEn('cpp', false), encender)[0]).toContain('Son 3 cosas.');
    expect(contar(ponerEn('c', false), encender)).toEqual([
      'En C no hay nada que enseñar. Todo está escrito.',
    ]);
    const encendido = ponerEn('rust', true);
    expect(contar(encendido, { tipo: 'ensenar-lo-callado', si: false })).toEqual([
      'Queda solo lo que está escrito.',
    ]);
    expect(motor.reducir(encendido, encender).estado).toBe(encendido);
    expect(contar(encendido, encender)).toEqual(['Ya estaba así.']);
    expect(motor.describir(encender, apagado)).toBe('Enseñar lo que no está escrito');
    expect(motor.describir({ tipo: 'ensenar-lo-callado', si: false }, apagado)).toBe('Dejar solo lo escrito');
  });
});

describe('lo que se puede examinar', () => {
  it.each(LENGUAJES)('las ocho operaciones de %s señalan un trozo de su programa', (lenguaje) => {
    const estado = ponerEn(lenguaje, true);
    const partes = motor.examinar(estado, 'programa')?.partes ?? [];
    expect(partes).toHaveLength(8);
    for (const parte of partes) {
      const pieza = motor.examinar(estado, parte);
      expect(PROGRAMAS[lenguaje].texto).toContain(pieza?.valor.split(' … ')[0]?.replace(/^`|`$/gu, ''));
    }
  });

  it('lo callado cuelga de la operación en que ocurre, y dice cómo se comprueba', () => {
    const estado = ponerEn('bash', true);
    expect(motor.examinar(estado, 'llamar')?.partes).toEqual(['llamar/el-proceso-hijo']);
    expect(motor.examinar(estado, 'llamar/el-proceso-hijo')).toMatchObject({
      padre: 'llamar',
      nombre: 'El proceso hijo',
      valor: 'no está escrito',
      explicacion:
        'Bash crea otro proceso, y es ese proceso el que ejecuta `mover`. `strace -f` cuenta tres llamadas a `clone`, una por vuelta.',
    });
    expect(motor.examinar({ ...estado, calladas: false }, 'llamar')?.partes).toEqual([]);
    expect(motor.examinar({ ...estado, calladas: false }, 'llamar/el-proceso-hijo')).toBeNull();
    expect(motor.examinar(estado, 'llamar/del-texto-al-numero')).toBeNull();
    expect(motor.examinar(estado, 'saltar/el-proceso-hijo')).toBeNull();
  });

  it('las variables valen lo que toca', () => {
    const inicio = ponerEn('c', false);
    expect(motor.examinar(inicio, 'x')?.valor).toBe('sin crear');
    const mitad = avanzar(inicio, 5);
    expect(motor.examinar(mitad, 'x')?.valor).toBe('3');
    expect(motor.examinar(mitad, 'v')?.valor).toBe('3');
    expect(motor.examinar(mitad, 'salida')?.valor).toBe('nada');
    expect(motor.examinar(avanzar(mitad, 2), 'salida')?.valor).toBe('paso 1: x = 3');
  });

  it('el programa de C solo está si se pide', () => {
    expect(motor.piezas(ponerEn('rust', false))).toContain('programa-de-c');
    expect(motor.examinar(ponerEn('rust', false), 'programa-de-c')?.valor).toBe('particula.c');
    const solo = motor.iniciar({ lenguaje: 'rust', alLadoDeC: false, calladas: false });
    expect(motor.piezas(solo)).not.toContain('programa-de-c');
    expect(motor.examinar(solo, 'programa-de-c')).toBeNull();
  });

  it('la operación que acaba de hacerse está señalada', () => {
    const relaciones = (estado: Estado) =>
      motor.examinar(estado, 'programa')?.relaciones.map(({ hacia }) => hacia);
    expect(relaciones(ponerEn('c', false))).toEqual([]);
    expect(relaciones(avanzar(ponerEn('c', false), 2))).toEqual(['crear']);
  });
});

describe('las escenas', () => {
  it('una pone el programa al lado del de C y la otra enseña lo que falta', () => {
    expect(empezar('al-lado-de-c')).toMatchObject({ alLadoDeC: true, calladas: false });
    expect(empezar('lo-que-falta')).toMatchObject({ alLadoDeC: false, calladas: true });
  });
});

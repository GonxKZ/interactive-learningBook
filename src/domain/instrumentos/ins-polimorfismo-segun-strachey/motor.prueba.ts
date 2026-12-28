import { describe, expect, it } from 'vitest';
import { conversionesDe, cuerposDe, motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { DATOS, OPERACIONES, clasificar } from './operaciones.ts';

function historia(configuracion: Configuracion) {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos };
}

describe('de qué clase es cada una', () => {
  it.each([
    ['suma', 'sobrecarga', 3],
    ['ultimo', 'parametrico', 1],
    ['mitad', 'coercion', 1],
    ['describe', 'inclusion', 1],
    ['al-cuadrado', 'clase-de-tipos', 1],
  ] as const)('%s es %s, con %i', (operacion, clase, cuerpos) => {
    expect(clasificar(operacion)).toBe(clase);
    expect(cuerposDe(historia({ operacion, guion: DATOS }).estado)).toHaveLength(cuerpos);
  });

  it.each([
    ['suma', ['entero', 'real', 'texto']],
    ['ultimo', DATOS],
    ['mitad', ['entero', 'real']],
    ['describe', ['circulo', 'cuadrado']],
    ['al-cuadrado', ['entero', 'real']],
  ] as const)('%s acepta %j', (operacion, buenos) => {
    expect(DATOS.filter((dato) => OPERACIONES[operacion].responder(dato).vale)).toEqual(buenos);
  });

  it.each([
    ['suma', ['int', 'double', 'string']],
    ['ultimo', ['lo que sea']],
    ['mitad', ['un `double`']],
    ['describe', ['una `Figura`']],
    ['al-cuadrado', ['un `Numero`']],
  ] as const)(
    'cada trozo de %s dice lo que pide, y no se ejecuta ninguno que no esté escrito',
    (id, pide) => {
      const { trozos, responder } = OPERACIONES[id];
      expect(trozos.map((trozo) => trozo.pide.replaceAll('`', ''))).toEqual(
        pide.map((uno) => uno.replaceAll('`', '')),
      );
      const escritos = trozos.map(({ cuerpo }) => cuerpo);
      for (const respuesta of DATOS.map(responder))
        if (respuesta.vale) expect(escritos).toContain(respuesta.cuerpo);
    },
  );

  it('solo convierte `mitad`, y solo el entero', () => {
    expect(conversionesDe(historia({ operacion: 'mitad', guion: DATOS }).estado)).toBe(1);
    expect(conversionesDe(historia({ operacion: 'describe', guion: DATOS }).estado)).toBe(0);
  });
});

describe('lo que cuenta', () => {
  it('distingue el trozo que se repite, el que se convierte y el que no vale', () => {
    expect(historia({ operacion: 'mitad', guion: ['real', 'entero', 'texto'] }).textos).toEqual([
      '`mitad(3.5)` ejecuta el cuerpo de `mitad`.',
      'El 3 se convierte antes en `3.0`. `mitad(3)` ejecuta el cuerpo de `mitad`, el mismo de antes.',
      '`mitad(nombre)` no compila, porque no hay manera de convertir un texto en un real.',
      'Hay un solo trozo que solo sabe de un tipo, y lo demás se convierte antes de llegar. Para Strachey, ad hoc. Para Cardelli y Wegner, coerción, de los ad hoc.',
    ]);
  });

  it('las clases de tipos no las tenían ni Strachey ni Cardelli y Wegner, y lo dice de los dos', () => {
    const { textos, estado } = historia({ operacion: 'al-cuadrado', guion: ['real'] });
    expect(textos.at(-1)).toMatch(/no la tenían ni Strachey ni Cardelli y Wegner/u);
    expect(motor.examinar(estado, 'clase')?.valor).toMatch(/^Es de 1989/u);
  });

  it('de un trozo se dice lo que pide', () => {
    const { estado } = historia({ operacion: 'describe', guion: ['circulo', 'cuadrado'] });
    expect(motor.examinar(estado, 'cuerpos/1')?.explicacion).toBe(
      'Lo ha escrito alguien una vez, y pide una `Figura`. Se ha ejecutado con un círculo, un cuadrado.',
    );
  });

  it('con un trait dice de dónde sale la operación', () => {
    expect(historia({ operacion: 'al-cuadrado', guion: ['real'] }).textos[0]).toBe(
      '`cuadrado(3.5)` ejecuta el cuerpo de `cuadrado`. Dentro usa el `por` de los reales.',
    );
  });
});

describe('lo que se puede cambiar', () => {
  it('le da las mismas cosas a otra operación', () => {
    const { estado } = historia({ operacion: 'suma', guion: ['entero', 'real'] });
    const { estado: otro } = motor.reducir(estado, { tipo: 'cambia-la-operacion', operacion: 'ultimo' });
    expect(otro).toEqual({ operacion: 'ultimo', guion: ['entero', 'real'], hechas: [], clasificada: false });
  });

  it('lo que le da quien lee se quita de la lista', () => {
    const antes = motor.iniciar({ operacion: 'suma', guion: ['entero', 'real', 'texto'] });
    const { estado } = motor.reducir(antes, { tipo: 'llama', dato: 'real' });
    expect(estado).toMatchObject({ hechas: ['real'], guion: ['entero', 'texto'] });
  });

  it('dos veces lo mismo no cambia nada, y lo dice', () => {
    const { estado } = historia({ operacion: 'mitad', guion: ['entero'] });
    const otra = motor.reducir(estado, { tipo: 'llama', dato: 'entero' });
    expect(otra.estado).toBe(estado);
    expect(otra.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Ya se le había dado un entero, y volvería a hacer lo mismo.',
    ]);
  });

  it('acabada, se le puede dar otra cosa', () => {
    const { estado } = historia({ operacion: 'suma', guion: ['entero'] });
    expect(motor.reducir(estado, { tipo: 'sigue' })).toEqual({ estado, sucesos: [{ tipo: 'ya-esta' }] });
    const mas = motor.reducir(estado, { tipo: 'llama', dato: 'cuadrado' });
    expect(mas.estado.hechas).toEqual(['entero', 'cuadrado']);
    expect(motor.examinar(mas.estado, 'llamadas/2')?.valor).toBe('no compila');
  });
});

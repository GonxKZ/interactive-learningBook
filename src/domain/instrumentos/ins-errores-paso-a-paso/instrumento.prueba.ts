import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escena } from './escenas.ts';
import type { IdEscena } from './escenas.ts';
import { mesaDeErrores, motor } from './instrumento.ts';
import type { Situacion, Suceso } from './instrumento.ts';
import { copiar, imprimir, liberar, pedir } from './programa.ts';
import type { Programa } from './programa.ts';

const situar = (programa: Programa, hechas: number): Situacion => ({ programa, hechas });
const en = (id: IdEscena, hechas: number): Situacion => situar(escena(id).programa, hechas);

/** El bloque de `a` pasa a `b`, y el puntero viejo lee lo del dueño nuevo. */
const ROBO: Programa = [
  pedir('a', 24),
  copiar('a', 'hola'),
  liberar('a'),
  pedir('b', 24),
  copiar('b', 'abracadabra'),
  imprimir('a'),
];
const robo = (hechas: number): Situacion => situar(ROBO, hechas);

const textos = (sucesos: readonly Suceso[]): readonly string[] =>
  sucesos.map((suceso) => motor.narrar(suceso).texto);

describe('avanzar', () => {
  it('ejecuta las líneas en orden hasta la última', () => {
    let situacion = motor.iniciar({ programa: ROBO });
    const lineas: number[] = [];
    for (let accion = motor.siguiente(situacion); accion !== null; accion = motor.siguiente(situacion)) {
      if ('linea' in accion) lineas.push(accion.linea);
      situacion = motor.reducir(situacion, accion).estado;
    }
    expect(lineas).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('se para donde lo para glibc', () => {
    expect(motor.siguiente(en('el-apodo', 5))).toBeNull();
    expect(motor.siguiente(en('el-apodo', 4))).toEqual({ linea: 5 });
  });

  it('explica por qué no se puede ejecutar otra línea', () => {
    const intentar = (situacion: Situacion, linea: number): readonly string[] => {
      const { estado, sucesos } = motor.reducir(situacion, { linea });
      expect(estado).toBe(situacion);
      return textos(sucesos);
    };
    expect(intentar(robo(2), 5)).toEqual(['Ahora toca la línea 3, y no la 5.']);
    expect(intentar(robo(2), 2)).toEqual(['Ahora toca la línea 3, y no la 2.']);
    expect(intentar(robo(6), 7)).toEqual(['El programa ya ha terminado.']);
    expect(intentar(en('el-apodo', 5), 6)).toEqual([
      'El programa se paró en la línea 5 y ya no ejecuta ninguna más.',
    ]);
  });

  it('dice qué va a hacer cada línea', () => {
    expect(motor.describir({ linea: 3 }, robo(2))).toBe('Ejecuta la línea 3, `free(a);`');
    expect(motor.describir({ linea: 9 }, robo(2))).toBe('Ejecuta la línea 9, que no existe');
  });
});

describe('cambiar el programa', () => {
  const cambiar = (programa: Programa) => motor.reducir(robo(4), { programa });

  it('empieza otra vez con el nuevo', () => {
    const { estado, sucesos } = cambiar([pedir('x', 8)]);
    expect(estado).toEqual({ programa: [pedir('x', 8)], hechas: 0 });
    expect(sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      { texto: 'El programa es otro, y el montón vuelve a estar vacío.' },
    ]);
  });

  it('lo que no compila se queda como estaba y dice por qué', () => {
    const situacion = robo(4);
    const { estado, sucesos } = motor.reducir(situacion, { programa: [liberar('x')] });
    expect(estado).toBe(situacion);
    expect(textos(sucesos)).toEqual([
      'La línea 1 no compila: usa `x`, que no está declarado en ninguna línea anterior.',
    ]);
  });

  it('se anuncia con lo que mide el nuevo', () => {
    expect(motor.describir({ programa: [pedir('x', 8)] }, robo(0))).toBe(
      'Cambia el programa por otro de 1 línea',
    );
    expect(motor.describir({ programa: ROBO }, robo(0))).toBe('Cambia el programa por otro de 6 líneas');
  });

  it('sin las tres líneas de dos-veces que nombran `clave`, glibc detecta la segunda liberación', () => {
    const { programa } = escena('dos-veces');
    let { estado } = motor.reducir(en('dos-veces', 0), {
      programa: programa.filter((_, indice) => ![2, 3, 7].includes(indice)),
    });
    let ultimo: readonly string[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      const paso = motor.reducir(estado, accion);
      estado = paso.estado;
      ultimo = textos(paso.sucesos);
    }
    expect(estado.hechas).toBe(3);
    expect(ultimo[1]).toBe('Según glibc: Para el programa con «free(): double free detected in tcache 2».');
  });
});

describe('contar un paso', () => {
  it('el error lo cuenta C y glibc no se entera', () => {
    const { sucesos } = motor.reducir(en('el-apodo', 2), { linea: 3 });
    expect(sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      {
        texto:
          'Según C: Escribe 1 byte más allá del final de `apodo`. Desde aquí el comportamiento es indefinido.',
        categoria: 'norma',
        piezas: [
          'programa',
          'programa/linea-3',
          'programa/linea-4',
          'objeto-1',
          'bloque-10/0',
          'bloque-10/8',
          'bloque-10/16',
          'bloque-30/cabecera',
        ],
      },
      {
        texto: 'Según glibc: No se entera, porque esta instrucción no pasa por el asignador.',
        categoria: 'implementacion',
        piezas: [],
      },
    ]);
  });

  it('lo que cambia `free` en el montón lo cuenta glibc', () => {
    const { sucesos } = motor.reducir(robo(2), { linea: 3 });
    const [segunC, segunGlibc] = sucesos.map((suceso) => motor.narrar(suceso).piezas);
    expect(segunC).toEqual(['programa', 'programa/linea-3', 'programa/linea-4', 'objetos', 'objeto-1']);
    expect(segunGlibc).toContain('lista-32');
    expect(segunGlibc).toContain('tabla-de-listas');
    expect(segunGlibc).toContain('bloque-10/8');
    expect(segunGlibc).not.toContain('bloque-10/16');
  });
});

describe('las piezas', () => {
  it('se listan las de fuera, y las demás se examinan por su nombre', () => {
    const inicio = robo(0);
    expect(motor.piezas(inicio)).toEqual(['programa', 'punteros', 'objetos', 'monton']);
    expect(motor.examinar(inicio, 'programa/linea-1')?.valor).toBe('la siguiente');
    expect(motor.examinar(inicio, 'cima')).toBeNull();
    expect(motor.examinar(inicio, 'no-existe')).toBeNull();
    expect(motor.examinar(robo(4), 'bloque-10')?.valor).toBe('de `b`');
  });

  /** Lo que se enciende al ejecutar una línea, según quién la cuente. */
  const enciende = (situacion: Situacion, linea: number): readonly (readonly string[])[] =>
    motor.reducir(situacion, { linea }).sucesos.map((suceso) => motor.narrar(suceso).piezas ?? []);

  it('al entregar un bloque de la lista equivocada se encienden la lista y el bloque, y no el de al lado', () => {
    const [segunC, segunGlibc] = enciende(en('saldo-ajeno', 6), 7);
    expect(segunC).toContain('puntero-aviso');
    expect(segunC).toContain('objeto-4');
    expect(segunC).not.toContain('objeto-3');
    expect(segunGlibc).toContain('lista-112');
    expect(segunGlibc).toContain('bloque-30');
    expect(segunGlibc).not.toContain('bloque-50');
  });

  it('al escribir por un puntero colgante cambian los bytes del dueño nuevo, y ningún objeto', () => {
    const [segunC, segunGlibc] = enciende(en('otro-dueno', 8), 9);
    expect(segunC).toEqual(['programa', 'programa/linea-9', 'programa/linea-10', 'bloque-10/0']);
    expect(segunGlibc).toEqual([]);
  });
});

describe('la pregunta del apodo', () => {
  it('se contesta con la línea en la que aborta', () => {
    const [primera] = mesaDeErrores.escenarios;
    const respuesta = responderEscena(motor, primera);
    expect(respuesta).toMatchObject({ opcion: 1 });
    expect(JSON.stringify(respuesta)).toContain('no se entera hasta que lee esa cabecera, en la 5.');
  });

  it('con otro apodo, la explicación sigue siendo verdad', () => {
    const [primera] = mesaDeErrores.escenarios;
    const con = (apodo: string): unknown => {
      const programa = escena('el-apodo').programa.with(2, copiar('apodo', apodo));
      return responderEscena(motor, { ...primera, configuracion: { programa } });
    };
    expect(con('Reinas de los Siete Mares')).toMatchObject({ opcion: 3 });
    expect(JSON.stringify(con('Reinas de los Siete Mares'))).toContain('Esta vez no se entera nunca.');
    expect(con('Rey de los Siete Mares')).toMatchObject({ opcion: 3 });
    expect(JSON.stringify(con('Rey de los Siete Mares'))).toContain('no hay ningún error');
  });
});

it('los invariantes se rompen si se pide un paso al que nunca se llega', () => {
  const rotos = (situacion: Situacion): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(situacion)).map(({ nombre }) => nombre);
  expect(rotos(en('el-apodo', 5))).toEqual([]);
  expect(rotos(en('dos-veces', 8))).toEqual([]);
  expect(rotos(en('el-apodo', 6))).toEqual(['cuando el programa se para no se ejecuta ninguna línea más']);
  expect(rotos(robo(-1))).toHaveLength(1);
});

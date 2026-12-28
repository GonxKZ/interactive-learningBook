import { describe, expect, it } from 'vitest';
import { FUENTES, TODAS_LAS_FUENTES } from './fuentes.ts';
import { mesaDelCompiladorQueAprende } from './instrumento.ts';
import { compilar, huella, motor, SITIO } from './motor.ts';
import type { Accion, Binario, Estado } from './motor.ts';

const escena = (id: string): Estado => {
  const encontrada = mesaDelCompiladorQueAprende.escenarios.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return motor.iniciar(encontrada.configuracion);
};

const hacer = (estado: Estado, ...acciones: readonly Accion[]) => {
  let ahora = estado;
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(ahora, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ahora = paso.estado;
  }
  return { estado: ahora, textos };
};

const hastaElFinal = (id: string) => {
  const inicio = escena(id);
  return hacer(inicio, ...inicio.guion.map((): Accion => ({ tipo: 'sigue' })));
};

const parejas = ({ comparaciones }: Estado): readonly string[] =>
  comparaciones.map(({ uno, otro, iguales }) => `${uno} ${iguales ? '=' : '≠'} ${otro}`);

const delEstante = (estado: Estado, nombre: string): Binario => {
  const uno = estado.estante.find((este) => este.nombre === nombre);
  if (uno === undefined) throw new Error(`No está ${nombre}`);
  return uno;
};

/** Lo mismo que sale en `ejemplos/compiladores-que-se-compilan/arroba`, con los compiladores de verdad. */
describe('las historias, contra las salidas de los programas', () => {
  it('compilándose tres veces, el segundo y el tercero salen iguales', () => {
    expect(parejas(hastaElFinal('tres-veces').estado)).toEqual(['uno ≠ dos', 'dos = tres']);
  });

  it('la letra nueva no se conoce, se enseña con su número y se queda', () => {
    const { estado, textos } = hastaElFinal('aprender-una-letra');
    expect(textos[0]).toBe(
      'El compilador `tres` lee `con-v.arr`, llega a `@v` y no la conoce. Se para ahí y no sale nada.',
    );
    expect(parejas(estado)).toEqual(['sabe = recuerda']);
    expect(estado.estante.map(({ nombre }) => nombre)).toEqual(['tres', 'sabe', 'recuerda', 'nieto']);
    expect(motor.examinar(estado, 'estante/nieto/letras')?.valor).toBe('@n, @a, @v');
  });

  it('los recuerdos sobreviven a dos generaciones de fuente limpia', () => {
    const { estado, textos } = hastaElFinal('recuerdos');
    expect(motor.examinar(estado, 'estante/hola')?.valor).toBe('escribe «recuerdos del compilador» y «hola»');
    expect(motor.examinar(estado, 'estante/hola2')?.valor).toBe(
      'escribe «recuerdos del compilador» y «hola»',
    );
    expect(delEstante(estado, 'bisnieto').fuente).toBe('arroba');
    expect(parejas(estado)).toEqual(['nieto = bisnieto']);
    expect(textos.at(-1)).toBe('Los archivos `nieto` y `bisnieto` son iguales, byte a byte.');
  });

  it('por el otro camino, el que manda recuerdos no coincide y el limpio sí', () => {
    const sucio = escena('dos-caminos');
    expect(parejas(hastaElFinal('dos-caminos').estado)).toEqual([
      'repetido = dudoso',
      'aparte ≠ dudoso',
      'comprobado ≠ dudoso',
    ]);
    const limpio: Estado = {
      ...sucio,
      estante: sucio.estante.map((uno) => ({ ...uno, recuerdos: false })),
    };
    expect(parejas(hacer(limpio, ...limpio.guion).estado)).toEqual([
      'repetido = dudoso',
      'aparte ≠ dudoso',
      'comprobado = dudoso',
    ]);
  });
});

describe('comparar', () => {
  it('el escrito a mano y el que se ha compilado a sí mismo son el mismo archivo', () => {
    const { estado } = hacer(hastaElFinal('tres-veces').estado, {
      tipo: 'compara',
      uno: 'cero',
      otro: 'tres',
    });
    expect(parejas(estado).at(-1)).toBe('cero = tres');
  });

  it('dice de quién es cada uno cuando no coinciden', () => {
    const { textos } = hastaElFinal('dos-caminos');
    expect(textos[3]).toBe(
      'Los archivos `aparte` y `dudoso` son distintos. No quiere decir que hagan cosas distintas, porque no los ha escrito el mismo.',
    );
    expect(textos[5]).toBe(
      'Los archivos `comprobado` y `dudoso` son distintos. Los dos los ha escrito gcc, así que uno hace algo que el otro no.',
    );
  });

  it('hasta que no se comparan dos, no hay nada que mirar', () => {
    const inicial = escena('dos-caminos');
    expect(motor.piezas(inicial)).toEqual(['fuentes', 'estante']);
    expect(motor.examinar(inicial, 'comparacion')).toBeNull();
    const { estado } = hacer(inicial, { tipo: 'compara', uno: 'otro', otro: 'dudoso' });
    expect(motor.piezas(estado)).toContain('comparacion');
    expect(motor.examinar(estado, 'comparacion')?.valor).toBe('`otro` y `dudoso`, distintos');
  });

  it('no repite ni compara uno consigo mismo', () => {
    const { textos, estado } = hacer(
      escena('dos-caminos'),
      { tipo: 'compara', uno: 'otro', otro: 'dudoso' },
      { tipo: 'compara', uno: 'dudoso', otro: 'otro' },
      { tipo: 'compara', uno: 'dudoso', otro: 'dudoso' },
      { tipo: 'compara', uno: 'dudoso', otro: 'nadie' },
    );
    expect(textos.slice(1)).toEqual([
      'Ya se han comparado `dudoso` y `otro`.',
      'Cualquier archivo es igual que él mismo, también `dudoso`.',
      'Para comparar hacen falta dos archivos del estante.',
    ]);
    expect(estado.comparaciones).toHaveLength(1);
  });

  it('las cifras solo coinciden cuando hacen lo mismo y son de la misma mano', () => {
    const base = delEstante(escena('recuerdos'), 'tres');
    const todos = TODAS_LAS_FUENTES.flatMap((fuente) =>
      [false, true].flatMap((recuerdos) =>
        (['gcc', 'clang'] as const).map((remata) =>
          compilar(fuente, { ...base, conoce: ['n', 'a', 'v'], recuerdos, remata }, 'x'),
        ),
      ),
    );
    const clave = ({ hace, conoce, recuerdos, mano }: Binario): string =>
      [hace, conoce.join(''), recuerdos, mano].join();
    for (const uno of todos)
      for (const otro of todos) expect(huella(uno) === huella(otro)).toBe(clave(uno) === clave(otro));
  });
});

describe('compilar', () => {
  it('con el programa que saluda no se puede', () => {
    const { textos } = hacer(
      escena('recuerdos'),
      { tipo: 'compila', fuente: 'hola', con: 'tres', nombre: 'hola' },
      { tipo: 'compila', fuente: 'arroba', con: 'hola', nombre: null },
      { tipo: 'compila', fuente: 'arroba', con: 'nadie', nombre: null },
    );
    expect(textos).toEqual([
      'Con `tres` se compila `hola.arr` y sale `hola`. Al ejecutarlo escribe «hola».',
      'El programa `hola` saluda. Con él no se puede compilar nada.',
      'En el estante no hay ningún `nadie`.',
    ]);
  });

  it('la fuente con recuerdos no se puede compilar con uno que ya los manda', () => {
    const { estado } = hastaElFinal('recuerdos');
    for (const con of ['amable', 'nieto', 'bisnieto']) {
      const paso = hacer(estado, { tipo: 'compila', fuente: 'con-recuerdos', con, nombre: null });
      expect(paso.estado).toEqual(estado);
      expect(paso.textos).toEqual([
        `En lo que escribe \`${con}\` a partir de \`con-recuerdos.arr\`, unas líneas salen dos veces, y con dos cosas que se llaman igual gcc no lo acepta. No sale nada.`,
      ]);
    }
  });

  it('pone un nombre libre y se para cuando no cabe más', () => {
    const una: Accion = { tipo: 'compila', fuente: 'arroba', con: 'tres', nombre: 'tres' };
    const { estado, textos } = hacer(escena('recuerdos'), ...Array.from({ length: SITIO }, () => una));
    expect(estado.estante.map(({ nombre }) => nombre).slice(0, 4)).toEqual(['tres', 'uno', 'dos', 'cuatro']);
    expect(estado.estante).toHaveLength(SITIO);
    expect(textos.at(-1)).toMatch(/^El estante está lleno/);
  });
});

describe('las piezas', () => {
  it('las que existen dicen algo, y las que no, no', () => {
    const { estado } = hastaElFinal('recuerdos');
    for (const id of motor.piezas(estado)) expect(motor.examinar(estado, id)?.explicacion).not.toBe('');
    for (const id of TODAS_LAS_FUENTES)
      expect(motor.examinar(estado, `fuentes/${id}`)?.valor).toBe(FUENTES[id].linea);
    for (const id of [
      'nada',
      'fuentes/nada',
      'fuentes/hola/nada',
      'estante/nada',
      'estante/hola/letras',
      'estante/tres/nada',
      'estante/tres/bytes/nada',
    ])
      expect(motor.examinar(estado, id)).toBeNull();
  });

  it('del que te han dado hecho no se cuenta lo que lleva dentro', () => {
    const estado = escena('dos-caminos');
    for (const id of ['estante/dudoso', 'estante/dudoso/letras', 'estante/dudoso/bytes'])
      expect(JSON.stringify(motor.examinar(estado, id))).not.toMatch(/recuerdos/);
  });
});

describe('los invariantes', () => {
  const { estado } = hastaElFinal('recuerdos');
  const cumple = (otro: Estado): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) => seCumple(otro));
  const con = (nombre: string, cambio: Partial<Binario>): Estado => ({
    ...estado,
    estante: estado.estante.map((uno) => (uno.nombre === nombre ? { ...uno, ...cambio } : uno)),
  });

  it('se cumplen, y notan un estado estropeado', () => {
    expect(cumple(estado)).toEqual([true, true, true]);
    expect(cumple(con('nieto', { fuente: 'con-v' }))).toEqual([false, true, true]);
    expect(cumple(con('bisnieto', { recuerdos: false }))).toEqual([true, false, true]);
    expect(cumple({ ...estado, estante: [...estado.estante, ...estado.estante] })).toEqual([
      true,
      true,
      false,
    ]);
  });
});

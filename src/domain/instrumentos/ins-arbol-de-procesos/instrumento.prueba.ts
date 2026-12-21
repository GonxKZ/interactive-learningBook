import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelArbol } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { iniciar } from './maquina.ts';
import type { Configuracion, Estado } from './maquina.ts';

const { motor, escenarios } = mesaDelArbol;
const base: Configuracion = { orden: 'ls | wc -l', archivos: [], olvidaCerrar: false, capacidad: 4 };

const escena = (id: string): (typeof escenarios)[number] => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};

/** Aplica las acciones y devuelve el estado final y lo que se ha contado. */
function contar(estado: Estado, acciones: readonly Accion[]): { estado: Estado; textos: readonly string[] } {
  const textos: string[] = [];
  let actual = estado;
  for (const accion of acciones) {
    const { estado: despues, sucesos } = motor.reducir(actual, accion);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    actual = despues;
  }
  return { estado: actual, textos };
}

const pasos = (...pids: readonly number[]): readonly Accion[] => pids.map((pid) => ({ tipo: 'avanza', pid }));

describe('lo que descubre cada escena', () => {
  it.each([
    ['redirigir', 1, 'lista.txt'],
    ['sin-cerrar', 2, 'extremo de escritura'],
    ['quien-llega-antes', 2, 'las dos'],
    ['nadie-lee', 1, 'SIGPIPE'],
  ])('«%s» se contesta con la opción %i', (id, opcion, palabra) => {
    const respuesta = responderEscena(motor, escena(id));
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(palabra);
  });
});

describe('lo que cuenta cada paso', () => {
  it('nombra el proceso, la llamada y lo que ha cambiado', () => {
    expect(contar(iniciar(base), pasos(100, 100, 100, 100, 100, 100)).textos).toEqual([
      'El 100 (bash) llama a `pipe(t)`. El núcleo crea una tubería y le da sus dos extremos, el 3 para leer y el 4 para escribir.',
      'El 100 (bash) llama a `fork()` y nace el proceso 101, que es otro bash con copias de los mismos descriptores.',
      'El 100 (bash) llama a `close(4)` y suelta ese descriptor. Otros procesos conservan el suyo.',
      'El 100 (bash) llama a `fork()` y nace el proceso 102, que es otro bash con copias de los mismos descriptores.',
      'El 100 (bash) llama a `close(3)` y suelta ese descriptor. Otros procesos conservan el suyo.',
      'El 100 (bash) no puede seguir. Espera a que termine alguno de sus hijos.',
    ]);
  });

  it('dice cuándo se cierra el último extremo y cuándo un programa sustituye a bash', () => {
    const { textos } = contar(iniciar(base), pasos(100, 100, 100, 101, 101, 101, 101, 101, 101));
    expect(textos.slice(4)).toEqual([
      'El 101 (bash) llama a `dup2(4, 1)`. Ahora su descriptor 1 lleva al mismo sitio que el 4.',
      'El 101 (bash) llama a `close(4)` y suelta ese descriptor. Otros procesos conservan el suyo.',
      'El 101 (bash) llama a `execvp("ls")`. El mismo proceso, con el mismo número y los mismos descriptores, ejecuta ahora `ls`.',
      'El 101 (ls) llama a `readdir()` y encuentra la carpeta vacía.',
      'El 101 (ls) llama a `exit(0)`. Termina, se cierran sus descriptores y queda como zombi hasta que su padre lo recoja.',
    ]);
  });

  it('explica lo que no se puede hacer sin cambiar el estado', () => {
    const estado = iniciar({ ...base, orden: 'ls |' });
    const intento = contar(estado, [
      { tipo: 'avanza', pid: 100 },
      { tipo: 'mata', pid: 100 },
      { tipo: 'mata', pid: 7 },
    ]);
    expect(intento.estado).toBe(estado);
    expect(intento.textos).toEqual([
      'El 100 (bash) no tiene nada que ejecutar. Falta una orden a un lado de `|`.',
      'En este instrumento, el 100 (bash) no se puede matar, porque es quien recoge a los demás.',
      'No hay ningún proceso 7.',
    ]);
  });
});

describe('las piezas', () => {
  it('unen cada descriptor con lo que tiene abierto y a quien espera con lo que espera', () => {
    const { estado } = contar(iniciar(base), pasos(100, 100, 100, 100, 100));
    expect(motor.piezas(estado)).toEqual([
      'proceso-100',
      'proceso-101',
      'proceso-102',
      'tuberia-1',
      'terminal',
    ]);
    expect(motor.examinar(estado, 'proceso-101/descriptor-4')).toMatchObject({
      nombre: 'Descriptor 4 del 101',
      valor: 'escribe en la tubería 1',
      relaciones: [{ tipo: 'apunta', hacia: 'tuberia-1/escritura' }],
    });
    expect(motor.examinar(estado, 'proceso-100')).toMatchObject({
      valor: 'bash, bloqueado',
      relaciones: [
        { tipo: 'espera', hacia: 'proceso-101' },
        { tipo: 'espera', hacia: 'proceso-102' },
      ],
    });
    expect(motor.examinar(estado, 'tuberia-1/escritura')).toMatchObject({ valor: '1 descriptor' });
  });

  it('enseñan la posición de cada archivo abierto y el contenido de cada archivo', () => {
    const { estado } = contar(
      iniciar({ ...base, orden: 'echo hola > a.txt' }),
      pasos(100, 101, 101, 101, 101, 101),
    );
    expect(motor.piezas(estado)).toEqual([
      'proceso-100',
      'proceso-101',
      'abierto-1',
      'archivo-1',
      'terminal',
    ]);
    expect(motor.examinar(estado, 'abierto-1')).toMatchObject({
      valor: 'línea 1',
      relaciones: [{ tipo: 'apunta', hacia: 'archivo-1' }],
    });
    expect(motor.examinar(estado, 'archivo-1')).toMatchObject({ nombre: '`a.txt`', valor: '1 línea' });
  });

  it('no existen si nadie las tiene', () => {
    const estado = iniciar(base);
    for (const id of [
      'proceso-101',
      'proceso-100/descriptor-3',
      'tuberia-1',
      'tuberia-1/lectura',
      'abierto-1',
      'x',
    ])
      expect(motor.examinar(estado, id)).toBeNull();
  });
});

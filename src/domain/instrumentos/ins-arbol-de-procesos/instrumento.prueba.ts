import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelArbol } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { iniciar } from './maquina.ts';
import type { Configuracion, Estado, Fin } from './maquina.ts';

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
    ['redirigir', 1, 'como los demás: 3 nombres.'],
    ['sin-cerrar', 2, '`wc` escribe 2 y todo termina.'],
    ['sin-cerrar', 2, 'Al final hay 2 procesos parados'],
    ['quien-llega-antes', 2, 'pueden darse las dos cosas: 0 y 1.'],
    ['nadie-lee', 1, 'En la terminal quedan 2 líneas.'],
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

describe('lo que se contestaría si las cosas ocurrieran de otra manera', () => {
  const vacio = iniciar(base);
  const conArchivo = (nombre: string, lineas: readonly string[]): Estado => ({
    ...vacio,
    archivos: [{ nombre, lineas }],
  });
  const final = (estado: Estado): { readonly estado: Estado; readonly terminada: boolean } => ({
    estado,
    terminada: true,
  });

  it.each<[readonly string[], number]>([
    [[], 2],
    [['carta.txt', 'notas.txt'], 0],
    [['carta.txt', 'lista.txt', 'notas.txt'], 1],
  ])('«redirigir», con %j en el archivo', (lineas, opcion) => {
    const { prediccion } = escena('redirigir');
    if (prediccion?.segun !== 'esta-historia') throw new Error('Se contesta con una sola historia');
    expect(prediccion.correcta([final(conArchivo('lista.txt', lineas))])).toBe(opcion);
    expect(prediccion.correcta([final(vacio)])).toBe(2);
  });

  it('«sin-cerrar», según acaben iguales, distintas o no acabe la segunda', () => {
    const { prediccion } = escena('sin-cerrar');
    if (prediccion?.segun !== 'las-dos-historias') throw new Error('Se contesta con dos historias');
    const bien = final({ ...vacio, terminal: ['2', 'fin'] });
    expect(prediccion.correcta([bien, bien])).toBe(0);
    expect(prediccion.correcta([bien, final({ ...vacio, terminal: ['3'] })])).toBe(1);
    const { estado } = contar(vacio, pasos(100, 100));
    expect(prediccion.correcta([bien, final(estado)])).toBe(2);
    expect(prediccion.explicacion([bien, bien])).toContain('`wc` escribe 2 fin y todo termina.');
  });

  it.each<[readonly (readonly string[])[], number, string]>([
    [[['0'], ['0']], 0, 'las dos cosas: 0.'],
    [[['1']], 1, 'las dos cosas: 1.'],
    [[['1'], ['0'], ['1']], 2, 'las dos cosas: 0 y 1.'],
  ])('«quien-llega-antes», con los finales %j', (finales, opcion, dice) => {
    const { prediccion } = escena('quien-llega-antes');
    if (prediccion?.segun !== 'todas-las-historias') throw new Error('Se contesta con todas');
    const [primero, ...resto] = finales.map((lineas) => final(conArchivo('cuenta.txt', lineas)));
    if (primero === undefined) throw new Error('Hace falta al menos un final');
    expect(prediccion.correcta([primero, ...resto])).toBe(opcion);
    expect(prediccion.explicacion([primero, ...resto])).toContain(dice);
  });

  it.each<[string, Fin, number]>([
    ['yes', { clase: 'senal', senal: 'SIGPIPE' }, 1],
    ['yes', { clase: 'senal', senal: 'SIGKILL' }, 2],
    ['yes', { clase: 'codigo', codigo: 0 }, 2],
    ['head', { clase: 'senal', senal: 'SIGPIPE' }, 0],
  ])('«nadie-lee», si `%s` acaba con %o', (nombre, fin, opcion) => {
    const { prediccion } = escena('nadie-lee');
    if (prediccion?.segun !== 'esta-historia') throw new Error('Se contesta con una sola historia');
    expect(prediccion.correcta([final({ ...vacio, recogidos: [{ pid: 101, nombre, fin }] })])).toBe(opcion);
  });
});

describe('cada escena, si nadie interviene', () => {
  const alFinal = (id: string): Estado => {
    const { configuracion, horizonte } = escena(id);
    let estado = motor.iniciar(configuracion);
    for (let paso = 0; paso < horizonte; paso += 1) {
      const accion = motor.siguiente(estado);
      if (accion === null) return estado;
      estado = motor.reducir(estado, accion).estado;
    }
    throw new Error(`«${id}» no acaba en ${horizonte} pasos`);
  };
  const lineas = (estado: Estado, archivo: string): readonly string[] | undefined =>
    estado.archivos.find(({ nombre }) => nombre === archivo)?.lineas;

  it('acaba con lo que haría bash con la misma línea', () => {
    expect(alFinal('una-orden').terminal).toEqual(['carta.txt', 'notas.txt']);
    expect(lineas(alFinal('una-orden'), 'carta.txt')).toEqual(['hola']);
    expect(lineas(alFinal('una-orden'), 'notas.txt')).toEqual(['pan', 'leche']);
    expect(lineas(alFinal('redirigir'), 'lista.txt')).toEqual(['carta.txt', 'lista.txt', 'notas.txt']);
    expect(alFinal('entubar').terminal).toEqual(['2']);
    expect(alFinal('sin-cerrar').terminal).toEqual(['2']);
    expect(alFinal('nadie-lee').terminal).toEqual(['y', 'y']);
    const libre = alFinal('libre');
    expect(lineas(libre, 'unicas.txt')).toEqual(['higo', 'pera', 'uva']);
    expect(lineas(libre, 'frutas.txt')).toEqual(['pera', 'uva', 'pera', 'higo']);
    expect(libre.procesos).toHaveLength(1);
  });
});

describe('cómo se dice lo que va a pasar', () => {
  it('nombra el proceso y la llamada', () => {
    const { estado } = contar(iniciar(base), pasos(100, 100));
    expect(motor.describir({ tipo: 'avanza', pid: 101 }, estado)).toBe('El 101 (bash) llama a `close(3)`');
    expect(motor.describir({ tipo: 'mata', pid: 101 }, estado)).toBe('Matar el 101 (bash) con `SIGKILL`');
    expect(motor.describir({ tipo: 'avanza', pid: 7 }, estado)).toBe('El proceso 7, que no existe');
    const muerto = motor.reducir(estado, { tipo: 'mata', pid: 101 }).estado;
    expect(motor.describir({ tipo: 'avanza', pid: 101 }, muerto)).toBe(
      'El 101 (bash) no tiene nada que hacer',
    );
  });
});

describe('lo que ha cambiado en cada paso', () => {
  const loQueCambia = (estado: Estado, accion: Accion): readonly string[] | undefined => {
    const [suceso] = motor.reducir(estado, accion).sucesos;
    return suceso === undefined ? undefined : motor.narrar(suceso).piezas;
  };

  it('señala las piezas nuevas, las que ya no están y las que han quedado distintas', () => {
    const alEmpezar = iniciar(base);
    expect(loQueCambia(alEmpezar, { tipo: 'avanza', pid: 100 })).toEqual([
      'proceso-100',
      'proceso-100/descriptor-3',
      'proceso-100/descriptor-4',
      'tuberia-1',
      'tuberia-1/lectura',
      'tuberia-1/escritura',
    ]);
    const { estado } = contar(alEmpezar, pasos(100, 100));
    expect(loQueCambia(estado, { tipo: 'avanza', pid: 100 })).toEqual([
      'proceso-100',
      'proceso-100/descriptor-4',
      'tuberia-1/escritura',
    ]);
  });

  it('no señala nada si no ha cambiado nada', () => {
    const [suceso] = motor.reducir(iniciar(base), { tipo: 'mata', pid: 100 }).sucesos;
    expect(suceso === undefined ? null : motor.narrar(suceso)).toEqual({
      texto: 'En este instrumento, el 100 (bash) no se puede matar, porque es quien recoge a los demás.',
    });
  });
});

describe('las reglas que se vigilan', () => {
  const { estado } = contar(iniciar(base), pasos(100, 100));
  const cumplidas = (roto: Estado): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) => seCumple(roto));

  it('se cumplen en un estado corriente', () => {
    expect(cumplidas(estado)).toEqual([true, true, true, true]);
  });

  it('notan un descriptor de uno solo de los procesos que no lleva a nada', () => {
    const [bash, ...hijos] = estado.procesos;
    if (bash === undefined) throw new Error('Falta bash');
    const roto = { ...bash, descriptores: [...bash.descriptores, { numero: 9, abierto: 'abierto-9' }] };
    expect(cumplidas({ ...estado, procesos: [roto, ...hijos] })[0]).toBe(false);
  });

  it('notan una tubería que rebosa y una que no tiene a nadie', () => {
    const lineas = ['1', '2', '3', '4', '5'];
    expect(cumplidas({ ...estado, tuberias: [{ id: 'tuberia-1', lineas }] })[1]).toBe(false);
    expect(cumplidas({ ...estado, tuberias: [{ id: 'tuberia-1', lineas: lineas.slice(1) }] })[1]).toBe(true);
    expect(cumplidas({ ...estado, tuberias: [{ id: 'tuberia-7', lineas: [] }] })[2]).toBe(false);
  });

  it('notan un hijo sin recoger, salvo si bash se ha olvidado de cerrar', () => {
    const [bash, hijo] = estado.procesos;
    if (bash === undefined || hijo === undefined) throw new Error('Faltan procesos');
    const parados = [bash, hijo].map((proceso) => ({ ...proceso, pendientes: [], programa: null }));
    const [, , , recogidos] = motor.invariantes;
    expect(recogidos?.seCumple({ ...estado, procesos: parados })).toBe(false);
    expect(recogidos?.exigible?.(estado)).toBe(true);
    expect(recogidos?.exigible?.({ ...estado, olvidaCerrar: true })).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { KIB } from './reparto.ts';

const EDITOR = { id: 'editor', codigo: 10, monton: 6, pila: 3 };
const RELOJ = { id: 'reloj', codigo: 5, monton: 4, pila: 2 };

const base: Configuracion = {
  esquema: 'entero',
  conLimite: true,
  programas: [EDITOR, RELOJ],
  guion: [],
};

/** Aplica las acciones y devuelve el estado final y los sucesos de la última. */
function tras(configuracion: Configuracion, ...acciones: readonly Accion[]): [Estado, readonly Suceso[]] {
  let estado = motor.iniciar(configuracion);
  let sucesos: readonly Suceso[] = [];
  for (const accion of acciones) ({ estado, sucesos } = motor.reducir(estado, accion));
  return [estado, sucesos];
}

/** Sigue al piloto hasta que no queda nada por ocurrir y devuelve lo que ha pasado, en orden. */
function hastaElFinal(estado: Estado): [Estado, readonly Suceso[]] {
  const todos: Suceso[] = [];
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    const { estado: nuevo, sucesos } = motor.reducir(actual, accion);
    actual = nuevo;
    todos.push(...sucesos);
  }
  return [actual, todos];
}

const cargar = (programa: string): Accion => ({ tipo: 'cargar', programa });
const seguir: Accion = { tipo: 'seguir' };
const leer = (programa: string, direccion: number): Accion => ({
  tipo: 'acceder',
  programa,
  direccion,
  operacion: 'leer',
});

const tipos = (sucesos: readonly Suceso[]): string[] => sucesos.map(({ tipo }) => tipo);
const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('cargar un programa', () => {
  it('lo mete de un golpe si solo hay una base', () => {
    const [estado, sucesos] = tras(base, cargar('editor'), seguir);
    expect(tipos(sucesos)).toEqual(['coloca', 'cargado']);
    expect(valor(estado, 'editor/espacio')).toBe('de 64 a 112 KiB');
    expect(motor.siguiente(estado)).toBeNull();
  });

  it('con segmentos coloca un trozo en cada paso', () => {
    const [estado, sucesos] = tras({ ...base, esquema: 'segmentos' }, cargar('editor'), seguir);
    expect(tipos(sucesos)).toEqual(['coloca']);
    expect(motor.siguiente(estado)).toEqual(seguir);
    const [final, resto] = hastaElFinal(estado);
    expect(tipos(resto)).toEqual(['coloca', 'coloca', 'cargado']);
    expect(valor(final, 'editor/pila')).toBe('de 80 a 83 KiB');
  });

  it('si no cabe, la RAM se queda como estaba y se dice cuánto había libre', () => {
    const grande = { id: 'juego', codigo: 16, monton: 16, pila: 16 };
    const programas = ['uno', 'dos', 'tres', 'cuatro', 'cinco'].map((id) => ({ ...grande, id }));
    const configuracion: Configuracion = { ...base, esquema: 'segmentos', programas };
    const [lleno] = tras({
      ...configuracion,
      guion: programas.slice(0, 3).map(({ id }) => ({ tipo: 'cargar', programa: id })),
    });
    const [conTres] = hastaElFinal(lleno);
    const reloj = {
      ...conTres,
      programas: [...conTres.programas, { ...RELOJ, codigo: 14, monton: 14, pila: 16 }],
    };
    const [conCuatro] = hastaElFinal(motor.reducir(reloj, cargar('reloj')).estado);
    const [final, sucesos] = hastaElFinal(motor.reducir(conCuatro, cargar('cinco')).estado);
    expect(sucesos).toEqual([
      {
        tipo: 'no-cabe',
        programa: 'cinco',
        tramo: 'codigo',
        pide: 16 * KIB,
        libre: 4 * KIB,
        mayorHueco: 4 * KIB,
        quita: 0,
      },
    ]);
    expect(final.zonas).toEqual(conCuatro.zonas);
    expect(valor(final, 'cinco')).toBe('No cabe');
  });

  it('no carga dos veces el mismo ni uno que no existe', () => {
    const [estado] = tras(base, cargar('editor'), seguir);
    expect(motor.reducir(estado, cargar('editor'))).toMatchObject({
      estado,
      sucesos: [{ tipo: 'no-procede', motivo: 'ya-cargado' }],
    });
    expect(motor.reducir(estado, cargar('nadie')).sucesos).toMatchObject([{ motivo: 'no-existe' }]);
  });

  it.each([
    { tipo: 'descargar', programa: 'nadie' },
    { tipo: 'mudar', programa: 'nadie' },
    leer('nadie', 0),
  ] as const)('de un programa que no existe no dice que se cargue: $tipo', (accion) => {
    expect(motor.reducir(motor.iniciar(base), accion).sucesos).toMatchObject([{ motivo: 'no-existe' }]);
  });

  it('un programa rechazado puede volver a intentarlo', () => {
    const programas = ['uno', 'dos', 'tres', 'cuatro', 'cinco'].map((id) => ({ ...EDITOR, id }));
    const [lleno] = hastaElFinal(
      motor.iniciar({
        ...base,
        programas,
        guion: programas.map(({ id }) => ({ tipo: 'cargar', programa: id })),
      }),
    );
    expect(lleno.rechazados).toEqual(['cinco']);
    const sinDos = motor.reducir(lleno, { tipo: 'descargar', programa: 'dos' }).estado;
    const [final] = hastaElFinal(motor.reducir(sinDos, cargar('cinco')).estado);
    expect(final.rechazados).toEqual([]);
    expect(valor(final, 'cinco/espacio')).toBe('de 112 a 160 KiB');
  });
});

describe('acceder con una base y un límite', () => {
  const [cargado] = tras(base, cargar('editor'), seguir);

  it('primero compara y después suma', () => {
    const { estado, sucesos } = motor.reducir(cargado, leer('editor', 100));
    expect(sucesos).toEqual([{ tipo: 'pide', programa: 'editor', direccion: 100, operacion: 'leer' }]);
    const [final, resto] = hastaElFinal(estado);
    expect(resto).toMatchObject([
      { tipo: 'pasa', direccion: 100, limite: 48 * KIB },
      { tipo: 'llega', base: 65536, desplazamiento: 100, fisica: 65636, cae: 'editor' },
    ]);
    expect(final.acceso).toMatchObject({ fase: 'hecho', fisica: 65636, cae: 'editor' });
  });

  it('si se pasa del límite, no llega a sumar', () => {
    const [final, sucesos] = hastaElFinal(motor.reducir(cargado, leer('editor', 49152)).estado);
    expect(sucesos).toMatchObject([{ tipo: 'excepcion', fallo: 'limite' }]);
    expect(final.acceso).toMatchObject({ fase: 'excepcion', fisica: null });
  });

  it('sin límite no compara, y la suma cae en el programa de al lado', () => {
    const [conDos] = tras({ ...base, conLimite: false }, cargar('editor'), seguir, cargar('reloj'), seguir);
    const [final, sucesos] = hastaElFinal(motor.reducir(conDos, leer('editor', 49252)).estado);
    expect(sucesos).toMatchObject([{ tipo: 'llega', fisica: 114788, cae: 'reloj' }]);
    expect(motor.invariantes[0]?.seCumple(final)).toBe(false);
    expect(motor.invariantes[0]?.exigible?.(final)).toBe(false);
  });

  it('un programa sin cargar no puede pedir nada, y una dirección tiene 16 bits', () => {
    expect(motor.reducir(cargado, leer('reloj', 0)).sucesos).toMatchObject([{ motivo: 'sin-cargar' }]);
    expect(motor.reducir(cargado, leer('editor', 65536)).sucesos).toMatchObject([{ motivo: 'direccion' }]);
    expect(motor.reducir(cargado, leer('editor', 1.5)).sucesos).toMatchObject([{ motivo: 'direccion' }]);
    expect(motor.reducir(cargado, leer('editor', -1)).sucesos).toMatchObject([{ motivo: 'direccion' }]);
  });

  it('mientras una operación está a medias no empieza otra', () => {
    const { estado } = motor.reducir(cargado, leer('editor', 100));
    for (const accion of [leer('editor', 0), cargar('reloj'), { tipo: 'compactar' } as const]) {
      expect(motor.reducir(estado, accion)).toMatchObject({ estado, sucesos: [{ motivo: 'ocupado' }] });
    }
  });
});

describe('acceder con trozos', () => {
  it('con segmentos, primero elige el registro con los bits altos', () => {
    const [cargado] = hastaElFinal(tras({ ...base, esquema: 'segmentos' }, cargar('editor'))[0]);
    const [, sucesos] = hastaElFinal(motor.reducir(cargado, leer('editor', 16484)).estado);
    expect(tipos(sucesos)).toEqual(['elige', 'pasa', 'llega']);
    expect(sucesos[0]).toMatchObject({ trozo: 'monton', desplazamiento: 100 });
  });

  it('con páginas, elige la línea de la tabla', () => {
    const [cargado] = hastaElFinal(tras({ ...base, esquema: 'paginas' }, cargar('editor'))[0]);
    const [, sucesos] = hastaElFinal(motor.reducir(cargado, leer('editor', 17000)).estado);
    expect(sucesos).toMatchObject([
      { tipo: 'elige', trozo: 4, desplazamiento: 616 },
      { tipo: 'pasa' },
      { tipo: 'llega', fisica: 78440 },
    ]);
  });

  it('la excepción llega al comprobar, cuando ya se sabe qué trozo era', () => {
    const [cargado] = hastaElFinal(tras({ ...base, esquema: 'paginas' }, cargar('editor'))[0]);
    const [final, sucesos] = hastaElFinal(motor.reducir(cargado, leer('editor', 12288)).estado);
    expect(tipos(sucesos)).toEqual(['elige', 'excepcion']);
    expect(final.acceso).toMatchObject({ trozo: 3, fallo: 'sin-pagina' });
  });
});

describe('mudar y compactar', () => {
  it('copia el programa entero, cambia la base y la dirección virtual sigue siendo la misma', () => {
    const [cargado] = tras(base, cargar('editor'), seguir, cargar('reloj'), seguir);
    const { estado, sucesos } = motor.reducir(cargado, { tipo: 'mudar', programa: 'editor' });
    expect(sucesos).toEqual([
      { tipo: 'muda', programa: 'editor', de: 64 * KIB, a: 160 * KIB, copia: 48 * KIB },
    ]);
    expect(estado.copiados).toBe(48 * KIB);
    const [final] = hastaElFinal(motor.reducir(estado, leer('editor', 100)).estado);
    expect(final.acceso?.fisica).toBe(163940);
  });

  it('no se muda si no hay otro sitio donde quepa', () => {
    const programas = ['uno', 'dos', 'tres', 'cuatro'].map((id) => ({ ...EDITOR, id }));
    const [lleno] = hastaElFinal(
      motor.iniciar({
        ...base,
        programas,
        guion: programas.map(({ id }) => ({ tipo: 'cargar', programa: id })),
      }),
    );
    expect(motor.reducir(lleno, { tipo: 'mudar', programa: 'uno' })).toMatchObject({
      estado: lleno,
      sucesos: [{ motivo: 'sin-sitio' }],
    });
  });

  it('compactar baja un trozo en cada paso hasta que los huecos son uno solo', () => {
    const segmentos: Configuracion = { ...base, esquema: 'segmentos' };
    const [cargado] = hastaElFinal(
      tras({
        ...segmentos,
        guion: [
          { tipo: 'cargar', programa: 'editor' },
          { tipo: 'cargar', programa: 'reloj' },
          { tipo: 'descargar', programa: 'editor' },
        ],
      })[0],
    );
    const { estado, sucesos } = motor.reducir(cargado, { tipo: 'compactar' });
    const [final, resto] = hastaElFinal(estado);
    expect(tipos([...sucesos, ...resto])).toEqual(['baja', 'baja', 'baja', 'compactado']);
    expect(final.zonas.map(({ base }) => base / KIB)).toEqual([64, 69, 73]);
    expect(final.copiados).toBe(11 * KIB);
  });

  it('con páginas no hace falta compactar ni mudarse', () => {
    const [cargado] = hastaElFinal(tras({ ...base, esquema: 'paginas' }, cargar('editor'))[0]);
    expect(motor.reducir(cargado, { tipo: 'compactar' }).sucesos).toMatchObject([
      { motivo: 'huecos-sueltos' },
    ]);
    expect(motor.reducir(cargado, { tipo: 'mudar', programa: 'editor' }).sucesos).toMatchObject([
      { motivo: 'no-hace-falta' },
    ]);
  });
});

describe('lo que señala cada paso', () => {
  /** Las piezas que se señalan al contar la última acción. */
  const senala = (configuracion: Configuracion, ...acciones: readonly Accion[]): readonly string[] =>
    tras(configuracion, ...acciones)[1].flatMap((suceso) => motor.narrar(suceso).piezas ?? []);
  const segmentos: Configuracion = { ...base, esquema: 'segmentos' };
  const paginas: Configuracion = { ...base, esquema: 'paginas' };
  const dentro = [cargar('editor'), seguir, seguir, seguir];

  it('al cargar, el trozo que se pone y después su tabla', () => {
    expect(senala(base, cargar('editor'))).toEqual(['editor']);
    expect(senala(base, cargar('editor'), seguir)).toEqual(['editor/espacio', 'editor', 'tabla-editor']);
    expect(senala(segmentos, cargar('editor'), seguir)).toEqual(['editor/codigo']);
    expect(senala(paginas, cargar('editor'), seguir, seguir)).toEqual(['editor/pagina-4', 'editor/pagina-5']);
  });

  it('con una base: el límite al comparar, la base al sumar y el sitio al llegar', () => {
    const pide = [cargar('editor'), seguir, leer('editor', 100)];
    expect(senala(base, ...pide)).toEqual(['editor', 'acceso', 'mmu']);
    expect(senala(base, ...pide, seguir)).toEqual(['acceso', 'tabla-editor/limite']);
    expect(senala(base, ...pide, seguir, seguir)).toEqual(['acceso', 'tabla-editor/base', 'editor/espacio']);
    expect(senala(base, cargar('editor'), seguir, leer('editor', 49152), seguir)).toEqual([
      'acceso',
      'tabla-editor/limite',
    ]);
  });

  it('sin límite: el sitio del vecino, la RAM si no es de nadie y la base si se sale', () => {
    const suelto: Configuracion = { ...base, conLimite: false };
    const dos = [cargar('editor'), seguir, cargar('reloj'), seguir];
    expect(senala(suelto, ...dos, leer('editor', 49252), seguir)).toEqual([
      'acceso',
      'tabla-editor/base',
      'reloj/espacio',
    ]);
    expect(senala(suelto, ...dos, leer('reloj', 49252), seguir)).toEqual([
      'acceso',
      'tabla-reloj/base',
      'ram',
    ]);
    const cuatro = ['a', 'b', 'c', 'd'].map((id) => ({ ...EDITOR, id }));
    expect(
      senala(
        { ...suelto, programas: cuatro },
        ...cuatro.flatMap(({ id }) => [cargar(id), seguir]),
        leer('d', 60000),
        seguir,
      ),
    ).toEqual(['acceso', 'tabla-d/base']);
  });

  it('con trozos, la línea o el segmento, y la tabla entera si no hay ninguno', () => {
    expect(senala(segmentos, ...dentro, leer('editor', 16484), seguir)).toEqual([
      'acceso',
      'tabla-editor/monton',
    ]);
    expect(senala(segmentos, ...dentro, leer('editor', 16484), seguir, seguir, seguir)).toEqual([
      'acceso',
      'tabla-editor/monton',
      'editor/monton',
    ]);
    expect(senala(segmentos, ...dentro, leer('editor', 50000), seguir)).toEqual(['acceso', 'tabla-editor']);
    expect(senala(paginas, ...dentro, leer('editor', 45055), seguir)).toEqual([
      'acceso',
      'tabla-editor/linea-10',
    ]);
    expect(senala(paginas, ...dentro, leer('editor', 49151), seguir, seguir, seguir)).toEqual([
      'acceso',
      'tabla-editor/linea-11',
      'editor/pagina-11',
    ]);
    expect(senala(paginas, ...dentro, leer('editor', 49152), seguir)).toEqual(['acceso', 'tabla-editor']);
  });

  it('al mover, lo que se mueve y el número que cambia', () => {
    const dos = [cargar('editor'), seguir, cargar('reloj'), seguir];
    expect(senala(base, ...dos, { tipo: 'mudar', programa: 'editor' })).toEqual([
      'editor/espacio',
      'tabla-editor/base',
    ]);
    const suelta: readonly Accion[] = [{ tipo: 'descargar', programa: 'editor' }, { tipo: 'compactar' }];
    expect(senala(base, ...dos, ...suelta)).toEqual(['reloj/espacio', 'tabla-reloj/base', 'ram']);
    expect(senala(segmentos, ...dentro, cargar('reloj'), seguir, seguir, seguir, ...suelta)).toEqual([
      'reloj/codigo',
      'tabla-reloj/codigo',
    ]);
  });

  it('si algo no procede, el programa del que se habla, si existe', () => {
    expect(senala(base, leer('reloj', 0))).toEqual(['reloj']);
    expect(senala(base, cargar('nadie'))).toEqual([]);
    expect(senala(base, seguir)).toEqual([]);
    expect(senala(base, cargar('editor'), seguir, { tipo: 'descargar', programa: 'editor' })).toEqual([
      'editor',
      'ram',
    ]);
  });
});

describe('el guion', () => {
  it('se ejecuta orden a orden, sin saltarse los pasos de cada una', () => {
    const estado = motor.iniciar({
      ...base,
      guion: [
        { tipo: 'cargar', programa: 'editor' },
        { tipo: 'acceder', programa: 'editor', direccion: 100, operacion: 'leer' },
        { tipo: 'descargar', programa: 'editor' },
      ],
    });
    expect(motor.describir({ tipo: 'guion' }, estado)).toBe('El sistema operativo carga el editor');
    const [final, sucesos] = hastaElFinal(estado);
    expect(tipos(sucesos)).toEqual(['empieza', 'coloca', 'cargado', 'pide', 'pasa', 'llega', 'descarga']);
    expect(final.zonas).toEqual([]);
    expect(final.guion).toEqual([]);
  });

  it('una orden que no procede se gasta igual, para no quedarse atascado en ella', () => {
    const estado = motor.iniciar({ ...base, guion: [{ tipo: 'descargar', programa: 'editor' }] });
    const { estado: final, sucesos } = motor.reducir(estado, { tipo: 'guion' });
    expect(sucesos).toMatchObject([{ motivo: 'sin-cargar' }]);
    expect(final.guion).toEqual([]);
  });
});

describe('las piezas', () => {
  it('la tabla de un programa enseña sus líneas, con hueco donde no hay nada', () => {
    const [cargado] = hastaElFinal(tras({ ...base, esquema: 'paginas' }, cargar('editor'))[0]);
    expect(motor.examinar(cargado, 'tabla-editor')?.partes).toHaveLength(12);
    expect(valor(cargado, 'tabla-editor/linea-4')).toBe('marco 19, leer y escribir');
    expect(valor(cargado, 'tabla-editor/linea-3')).toBe('Vacía');
  });

  it('un hueco dice cuánto mide y dónde está', () => {
    const [cargado] = tras(base, cargar('editor'), seguir);
    expect(motor.examinar(cargado, 'hueco-112')).toMatchObject({
      nombre: 'Hueco en 112 KiB',
      valor: '144 KiB',
    });
  });

  it('lo que no existe es null', () => {
    const estado = motor.iniciar(base);
    for (const id of [
      'nadie',
      'editor/espacio',
      'hueco-0',
      'acceso',
      'tabla-editor',
      'editor/heap',
      'mmu/tabla',
    ]) {
      expect(motor.examinar(estado, id)).toBeNull();
    }
  });
});

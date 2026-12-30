import { describe, expect, it } from 'vitest';
import type { Celda } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const con = (cambios: Partial<Configuracion> = {}): Configuracion => ({
  invitado: 4,
  anfitrion: 4,
  guarda: { fisicas: false, tablas: false },
  separadas: [],
  ...cambios,
});
const TODO = { fisicas: true, tablas: true };

const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const veces = (cuantas: number, accion: Accion): readonly Accion[] =>
  Array.from({ length: cuantas }, () => accion);

const hastaElFinal = (configuracion: Configuracion): Estado => {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = dar(estado, accion);
  return estado;
};
const lecturas = (cambios: Partial<Configuracion>): readonly number[] => hastaElFinal(con(cambios)).lecturas;
const contar = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);
const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

const LEER: Accion = { tipo: 'leer' };
const FILA: Accion = { tipo: 'acabar-la-fila' };
const OTRA: Accion = { tipo: 'otra-pagina' };
const OLVIDAR: Accion = { tipo: 'olvidar' };

describe('una traducción sin nada guardado', () => {
  it('con cuatro niveles a cada lado cuesta 24 lecturas', () => {
    expect(lecturas({})).toEqual([24]);
  });

  it('sin hipervisor cuesta una por nivel', () => {
    expect(lecturas({ anfitrion: 0 })).toEqual([4]);
    expect(lecturas({ invitado: 5, anfitrion: 0 })).toEqual([5]);
  });

  it('da lo que dicen los ejercicios del capítulo', () => {
    expect(lecturas({ anfitrion: 5 })).toEqual([29]);
    expect(lecturas({ anfitrion: 3 })).toEqual([19]);
    expect(lecturas({ invitado: 3 })).toEqual([19]);
    expect(lecturas({ invitado: 3, anfitrion: 3 })).toEqual([15]);
  });

  it('lee cuatro tablas del hipervisor antes de poder leer la primera del invitado', () => {
    const a = motor.iniciar(con());
    expect(contar(a, LEER)).toEqual([
      'Se lee la primera tabla del hipervisor. Falta para saber dónde está la página «física» 37.',
    ]);
    const b = dar(a, ...veces(3, LEER));
    expect(contar(b, LEER)).toEqual([
      'Se lee la cuarta tabla del hipervisor y sale el marco. La página «física» 37 está en el 50.',
    ]);
    expect(contar(dar(b, LEER), LEER)).toEqual([
      'Ahora sí se puede leer la primera tabla del invitado. En la línea 170 dice que la tabla siguiente está en la página «física» 94, y esa dirección también hay que traducirla.',
    ]);
  });

  it('la fila del dato no tiene entrada del invitado', () => {
    const final = hastaElFinal(con());
    const ultima: readonly Celda[] = ['leida', 'leida', 'leida', 'leida'];
    expect(final.celdas.at(-1)).toEqual(ultima);
    expect(final.celdas.map((fila) => fila.length)).toEqual([5, 5, 5, 5, 4]);
    expect(motor.examinar(final, 'fila-5/invitado')).toBeNull();
  });

  it('al llegar dice cuántas ha leído y que no se ha ahorrado ninguna', () => {
    const casi = dar(motor.iniciar(con()), ...veces(23, LEER));
    expect(contar(casi, LEER).at(-1)).toBe(
      'El dato está en el marco 62. Ha hecho falta leer 24 entradas para saberlo. No se ha ahorrado ninguna.',
    );
  });
});

describe('lo que se recuerda de una página a otra', () => {
  it('la de al lado cuesta 24, 8, 9 o 5 según lo que se guarde', () => {
    const separadas = [4];
    expect(lecturas({ separadas })).toEqual([24, 24]);
    expect(lecturas({ separadas, guarda: { fisicas: true, tablas: false } })).toEqual([24, 8]);
    expect(lecturas({ separadas, guarda: { fisicas: false, tablas: true } })).toEqual([24, 9]);
    expect(lecturas({ separadas, guarda: TODO })).toEqual([24, 5]);
  });

  it('la que se separa en la raíz solo ahorra la traducción de la raíz', () => {
    expect(lecturas({ separadas: [1], guarda: TODO })).toEqual([24, 20]);
  });

  it('la que se separa a medio camino aprovecha lo de arriba', () => {
    // Se sabe llegar a la tercera tabla: su entrada, y después la cuarta y el dato enteros.
    expect(lecturas({ separadas: [3], guarda: TODO })).toEqual([24, 1 + 5 + 4]);
  });

  it('cuenta por qué se salta filas y tablas', () => {
    const una = dar(motor.iniciar(con({ separadas: [4], guarda: TODO })), ...veces(24, LEER));
    expect(contar(una, OTRA)).toEqual([
      'Empieza la página 2.',
      'El procesador recuerda en qué página «física» está la cuarta tabla del invitado y empieza por ella. Se ahorran 15 lecturas.',
      'La página «física» 208 ya se tradujo antes y está en el marco 251. Se ahorran 4 lecturas.',
    ]);
  });

  it('cuenta lo que se apunta al leerlo', () => {
    const a = motor.iniciar(con({ guarda: TODO }));
    expect(contar(dar(a, ...veces(3, LEER)), LEER).at(-1)).toBe(
      'El procesador se apunta que la página «física» 37 está en el marco 50.',
    );
    expect(contar(dar(a, ...veces(4, LEER)), LEER).at(-1)).toBe(
      'El procesador se apunta que la segunda tabla del invitado está en la página «física» 94.',
    );
  });

  it('olvidar obliga a empezar de cero', () => {
    const una = dar(motor.iniciar(con({ separadas: [4], guarda: TODO })), ...veces(24, LEER), OLVIDAR, OTRA);
    expect(una).toMatchObject({ fisicas: [], tablas: [] });
    expect(dar(una, ...veces(5, FILA)).lecturas).toEqual([24, 24]);
    expect(contar(una, OLVIDAR)).toEqual(['El procesador no tenía nada guardado.']);
  });
});

describe('las acciones que no proceden', () => {
  const a = motor.iniciar(con({ separadas: [4] }));

  it('no deja pasar a otra página sin acabar esta', () => {
    expect(motor.reducir(a, OTRA)).toEqual({ estado: a, sucesos: [{ tipo: 'sin-acabar' }] });
  });

  it('dice que esta ya está cuando queda otra, y que no hay más al final', () => {
    const una = dar(a, ...veces(24, LEER));
    expect(motor.reducir(una, LEER)).toEqual({ estado: una, sucesos: [{ tipo: 'traducida' }] });
    expect(motor.siguiente(una)).toEqual(OTRA);
    const final = hastaElFinal(con());
    expect(motor.reducir(final, LEER)).toEqual({ estado: final, sucesos: [{ tipo: 'terminado' }] });
    expect(motor.reducir(final, OTRA).sucesos).toEqual([{ tipo: 'terminado' }]);
    expect(motor.siguiente(final)).toBeNull();
  });
});

describe('las piezas', () => {
  it('dicen lo que se sabe en cada momento', () => {
    const a = motor.iniciar(con());
    expect(valor(a, 'fila-1')).toBe('página «física» 37');
    expect(valor(a, 'fila-2')).toBe('todavía no se sabe dónde está');
    expect(valor(a, 'fila-1/hipervisor-4')).toBe('sin leer');
    const b = dar(a, FILA);
    expect(valor(b, 'fila-1')).toBe('página «física» 37, marco 50');
    expect(valor(b, 'fila-1/hipervisor-4')).toBe('leída, línea 37');
    expect(valor(b, 'fila-1/invitado')).toBe('leída, da la página «física» 94');
    expect(valor(b, 'fila-2')).toBe('página «física» 94');
    expect(valor(b, 'cuenta')).toBe('5 de 24');
  });

  it('dicen qué filas no hacen falta y qué hay guardado', () => {
    const b = dar(motor.iniciar(con({ separadas: [4], guarda: TODO })), ...veces(24, LEER), OTRA);
    expect(valor(b, 'fila-1')).toBe('no hace falta');
    expect(valor(b, 'fila-4/hipervisor-1')).toBe('no hace falta');
    expect(valor(b, 'cuenta/esta')).toBe('0 leídas y 19 ahorradas');
    expect(valor(b, 'guardado')).toBe('8 cosas guardadas');
    expect(valor(b, 'guardado/tablas')).toBe('líneas 170; líneas 170, 341; líneas 170, 341, 170');
  });
});

describe('lo que hará cada acción', () => {
  it('se describe antes de hacerla', () => {
    const a = motor.iniciar(con({ separadas: [4] }));
    expect(motor.describir(LEER, a)).toBe(
      'Lee la tabla 1 del hipervisor, para la primera tabla del invitado',
    );
    expect(motor.describir(LEER, dar(a, ...veces(4, LEER)))).toBe('Lee la primera tabla del invitado');
    expect(motor.describir(FILA, dar(a, ...veces(4, FILA)))).toBe('Lee todo lo que falta para el dato');
    expect(motor.describir(OTRA, a)).toBe('Traduce la página 2');
    expect(motor.describir(LEER, dar(a, ...veces(5, FILA)))).toBe('No queda nada que leer en esta página');
  });
});

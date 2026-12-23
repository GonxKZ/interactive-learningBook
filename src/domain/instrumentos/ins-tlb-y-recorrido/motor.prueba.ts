import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const paginas = (cuantas: number, vueltas: number): Configuracion => ({
  entradas: 4,
  reemplazo: 'la-mas-antigua',
  semilla: 1,
  recorrido: { forma: 'array', enteros: cuantas * 1024, paso: 1024, vueltas },
});

const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const hastaElFinal = (configuracion: Configuracion): Estado => {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = dar(estado, accion);
  return estado;
};

const LEER: Accion = { tipo: 'leer' };
const SEGUIR: Accion = { tipo: 'seguir' };
const VACIAR: Accion = { tipo: 'vaciar' };

const enLaTlb = ({ entradas }: Estado): readonly (number | null)[] =>
  entradas.map((entrada) => entrada?.pagina ?? null);

const contar = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

describe('una lectura', () => {
  const vacia = motor.iniciar(paginas(5, 2));

  it('empieza con la TLB vacía y sin haber leído nada', () => {
    expect(enLaTlb(vacia)).toEqual([null, null, null, null]);
    expect(vacia).toMatchObject({ hechos: 0, fallos: 0, lecturas: 0, ultimo: null });
  });

  it('que falla cuesta cuatro lecturas de las tablas y la del dato, y apunta la traducción', () => {
    const estado = dar(vacia, LEER);
    expect(estado).toMatchObject({ hechos: 1, fallos: 1, lecturas: 5 });
    expect(enLaTlb(estado)).toEqual([0, null, null, null]);
    expect(estado.ultimo).toMatchObject({ nombre: 'v[0]', pagina: 0, acierto: false, hueco: 0 });
  });

  it('que acierta cuesta una', () => {
    const estado = dar(motor.iniciar({ ...paginas(1, 2) }), LEER, LEER);
    expect(estado).toMatchObject({ hechos: 2, fallos: 1, lecturas: 6 });
    expect(estado.ultimo).toMatchObject({ acierto: true, hueco: 0 });
  });

  it('cuenta en orden que falla, que recorre las tablas y dónde lo apunta', () => {
    expect(contar(vacia, LEER)).toEqual([
      'La página 0 no está en la TLB, así que `v[0]` es un fallo de TLB.',
      'Se leen cuatro entradas de las tablas, una detrás de otra, y dicen que la página 0 está en el marco 37.',
      'La traducción de la página 0 se apunta en el hueco 1, que estaba libre, y se lee el dato.',
    ]);
  });

  it('dice a quién echa cuando no queda sitio', () => {
    const llena = dar(vacia, LEER, LEER, LEER, LEER);
    expect(contar(llena, LEER).at(-1)).toBe(
      'La traducción de la página 4 se apunta en el hueco 1. Para hacerle sitio se borra la de la página 0, la que llevaba más tiempo sin usarse, y se lee el dato.',
    );
  });

  it('no puede seguir cuando se ha leído todo', () => {
    const final = hastaElFinal(paginas(5, 2));
    const despues = motor.reducir(final, LEER);
    expect(despues.estado).toBe(final);
    expect(despues.sucesos).toEqual([{ tipo: 'terminado' }]);
    expect(motor.siguiente(final)).toBeNull();
    expect(motor.describir(LEER, final)).toBe('No queda nada que leer');
  });
});

describe('seguir en la misma página', () => {
  const seguido: Configuracion = {
    ...paginas(1, 1),
    recorrido: { forma: 'array', enteros: 2048, paso: 1, vueltas: 1 },
  };

  it('lee de una vez los aciertos que quedan', () => {
    const estado = dar(motor.iniciar(seguido), LEER, SEGUIR);
    expect(estado).toMatchObject({ hechos: 1024, fallos: 1, lecturas: 4 + 1024 });
    expect(contar(dar(motor.iniciar(seguido), LEER), SEGUIR)).toEqual([
      'Los 1023 enteros que quedan en la página 0 aciertan. La traducción ya está en el hueco 1, y cada uno cuesta una lectura.',
    ]);
  });

  it('incluye el fallo si la página no estaba', () => {
    const estado = dar(motor.iniciar(seguido), SEGUIR);
    expect(estado).toMatchObject({ hechos: 1024, fallos: 1, lecturas: 4 + 1024 });
    expect(motor.reducir(motor.iniciar(seguido), SEGUIR).sucesos.map(({ tipo }) => tipo)).toEqual([
      'fallo',
      'recorre',
      'apunta',
      'acierto',
    ]);
  });

  it('es lo que se hace solo después de un fallo, si quedan enteros en la página', () => {
    const nada = motor.iniciar(seguido);
    expect(motor.siguiente(nada)).toEqual(LEER);
    expect(motor.describir(LEER, nada)).toBe('Lee `v[0]`, en la página 0');
    const una = dar(nada, LEER);
    expect(motor.siguiente(una)).toEqual(SEGUIR);
    expect(motor.describir(SEGUIR, una)).toBe('Lee los 1023 enteros que quedan en la página 0');
  });

  it('se queda en leer uno si solo queda uno', () => {
    const una = dar(motor.iniciar(paginas(1, 2)), LEER);
    expect(motor.siguiente(una)).toEqual(LEER);
    expect(motor.describir(SEGUIR, una)).toBe('Lee `v[0]`, en la página 0');
    expect(contar(una, SEGUIR)).toEqual([
      '`v[0]` acierta. La traducción de la página 0 está en el hueco 1 y basta una lectura, la del dato.',
    ]);
  });
});

describe('a quién se echa', () => {
  it('a la más antigua, que con una página de más es siempre la que viene después', () => {
    expect(hastaElFinal(paginas(5, 6))).toMatchObject({ hechos: 30, fallos: 30 });
  });

  it('a la que lleva más tiempo sin usarse, y no a la que entró primero', () => {
    const recorrido = { forma: 'array', enteros: 4 * 1024, paso: 1024, vueltas: 1 } as const;
    const llena = dar(motor.iniciar({ ...paginas(4, 1), entradas: 2, recorrido }), LEER, LEER);
    expect(enLaTlb(llena)).toEqual([0, 1]);
    const usada = { ...llena, entradas: llena.entradas.map((e) => e && { ...e, usada: 10 - e.usada }) };
    expect(enLaTlb(dar(usada, LEER))).toEqual([0, 2]);
  });

  it('a una cualquiera, y entonces algunas se salvan', () => {
    const final = hastaElFinal({ ...paginas(5, 6), reemplazo: 'al-azar' });
    expect(final.fallos).toBeGreaterThan(5);
    expect(final.fallos).toBeLessThan(30);
  });

  it('dice que ha sido al azar', () => {
    const llena = dar(motor.iniciar({ ...paginas(5, 1), reemplazo: 'al-azar' }), LEER, LEER, LEER, LEER);
    expect(contar(llena, LEER).at(-1)).toMatch(
      /se borra la de la página \d, elegida al azar, y se lee el dato\.$/u,
    );
  });

  it('a nadie mientras haya huecos', () => {
    expect(hastaElFinal(paginas(4, 6))).toMatchObject({ hechos: 24, fallos: 4 });
  });

  it('cambia con la semilla', () => {
    const con = (semilla: number) =>
      enLaTlb(hastaElFinal({ ...paginas(7, 4), reemplazo: 'al-azar', semilla })).join();
    expect(new Set([1, 2, 3, 4, 5].map(con)).size).toBeGreaterThan(1);
  });
});

describe('borrar traducciones', () => {
  const llena = dar(motor.iniciar(paginas(4, 2)), LEER, LEER, LEER, LEER);

  it('vaciar las quita todas, como al cambiar de proceso, y hay que volver a buscarlas', () => {
    const vaciada = dar(llena, VACIAR);
    expect(enLaTlb(vaciada)).toEqual([null, null, null, null]);
    expect(dar(vaciada, LEER).fallos).toBe(5);
    expect(contar(llena, VACIAR)).toEqual([
      'La TLB se vacía, como al pasar a otro proceso sin identificadores. Se pierden 4 traducciones.',
    ]);
    expect(motor.describir(VACIAR, llena)).toBe('Vacía la TLB');
  });

  it('vaciar una TLB vacía no cambia nada', () => {
    const vacia = motor.iniciar(paginas(4, 2));
    const { estado, sucesos } = motor.reducir(vacia, VACIAR);
    expect(estado).toBe(vacia);
    expect(sucesos).toEqual([{ tipo: 'ya-vacia' }]);
  });

  it('una sola traducción se dice en singular', () => {
    expect(contar(dar(motor.iniciar(paginas(4, 2)), LEER), VACIAR)).toEqual([
      'La TLB se vacía, como al pasar a otro proceso sin identificadores. Se pierde 1 traducción.',
    ]);
  });

  it('invalidar quita la de una página y deja las demás', () => {
    const accion: Accion = { tipo: 'invalidar', pagina: 2 };
    expect(enLaTlb(dar(llena, accion))).toEqual([0, 1, null, 3]);
    expect(motor.describir(accion, llena)).toBe('Invalida la página 2');
    expect(contar(llena, accion)).toEqual([
      'Se borra del hueco 3 la traducción de la página 2. La tabla no cambia, y la próxima lectura de esa página será un fallo.',
    ]);
  });

  it('invalidar una página que no está no cambia nada', () => {
    const { estado, sucesos } = motor.reducir(llena, { tipo: 'invalidar', pagina: 9 });
    expect(estado).toBe(llena);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'La página 9 no está en la TLB, así que no hay nada que borrar.',
    ]);
  });
});

describe('las piezas', () => {
  const llena = dar(motor.iniciar(paginas(5, 2)), LEER, LEER, LEER, LEER, LEER);

  it('hay un hueco por entrada y dice qué traducción tiene', () => {
    expect(motor.examinar(llena, 'tlb')?.partes).toEqual([
      'tlb/hueco-1',
      'tlb/hueco-2',
      'tlb/hueco-3',
      'tlb/hueco-4',
    ]);
    expect(motor.examinar(llena, 'tlb/hueco-1')).toMatchObject({ padre: 'tlb', valor: 'página 4, marco 9' });
    expect(motor.examinar(motor.iniciar(paginas(5, 2)), 'tlb/hueco-1')?.valor).toBe('vacío');
    expect(motor.examinar(llena, 'tlb')?.valor).toBe('4 de 4 huecos ocupados');
  });

  it('avisa de cuál sería la siguiente en salir', () => {
    expect(motor.examinar(llena, 'tlb/hueco-2')?.explicacion).toContain('la siguiente en salir');
    expect(motor.examinar(llena, 'tlb/hueco-1')?.explicacion).not.toContain('la siguiente en salir');
  });

  it('no avisa si se elige al azar o si queda sitio', () => {
    const alAzar = dar(motor.iniciar({ ...paginas(5, 2), reemplazo: 'al-azar' }), LEER, LEER, LEER, LEER);
    const conSitio = dar(motor.iniciar(paginas(5, 2)), LEER);
    for (const estado of [alAzar, conSitio])
      expect(motor.examinar(estado, 'tlb/hueco-1')?.explicacion).not.toContain('la siguiente en salir');
  });

  it('la dirección se parte en página y posición', () => {
    const estado = dar(
      motor.iniciar({ ...paginas(1, 1), recorrido: { forma: 'array', enteros: 2, paso: 1, vueltas: 1 } }),
      LEER,
      LEER,
    );
    expect(motor.examinar(estado, 'direccion')).toMatchObject({ valor: '`v[1]`' });
    expect(motor.examinar(estado, 'direccion/pagina')?.valor).toBe('0');
    expect(motor.examinar(estado, 'direccion/byte')?.valor).toBe('4');
    expect(motor.examinar(motor.iniciar(paginas(1, 1)), 'direccion')?.valor).toBe('todavía ninguna');
  });

  it('la cuenta separa aciertos, fallos y lecturas, y saca la media', () => {
    expect(motor.examinar(llena, 'cuenta/aciertos')?.valor).toBe('0');
    expect(motor.examinar(llena, 'cuenta/fallos')?.valor).toBe('5');
    expect(motor.examinar(llena, 'cuenta/lecturas')?.valor).toBe('25');
    expect(motor.examinar(llena, 'cuenta')?.valor).toBe('5 lecturas de memoria por entero');
    expect(motor.examinar(llena, 'tablas')?.valor).toBe('recorridas 5 veces');
  });

  it('escribe la media con coma', () => {
    const configuracion: Configuracion = {
      ...paginas(1, 1),
      recorrido: { forma: 'array', enteros: 1024, paso: 1, vueltas: 1 },
    };
    expect(motor.examinar(hastaElFinal(configuracion), 'cuenta')?.valor).toBe(
      '1,004 lecturas de memoria por entero',
    );
  });

  it.each(['tlb/hueco-0', 'tlb/hueco-5', 'tlb/hueco-x', 'nada', 'direccion/marco', 'cuenta/otra'])(
    '«%s» no existe',
    (id) => {
      expect(motor.examinar(llena, id)).toBeNull();
    },
  );
});

describe('las páginas', () => {
  const recorrido = { forma: 'matriz', filas: 3, ancho: 1024, columnas: 2, orden: 'por-columnas' } as const;
  const nueva = motor.iniciar({ ...paginas(1, 1), entradas: 2, recorrido });

  it('son piezas, de la primera a la última que lee el bucle', () => {
    expect(motor.piezas(nueva)).toEqual([
      'direccion',
      'tlb',
      'tablas',
      'pagina-0',
      'pagina-1',
      'pagina-2',
      'cuenta',
    ]);
    expect(motor.examinar(nueva, 'pagina-3')).toBeNull();
    expect(motor.examinar(nueva, 'pagina-01')).toBeNull();
  });

  it('dicen si su traducción está en la TLB, cuánto se ha leído en ellas y cuánto ha fallado', () => {
    const que = (estado: Estado, pagina: number) => {
      const pieza = motor.examinar(estado, `pagina-${pagina}`);
      return [pieza?.valor, ...(pieza?.cifras ?? []).map(({ valor }) => valor)];
    };
    const estado = dar(nueva, LEER, LEER, LEER, LEER);
    expect(que(nueva, 0)).toEqual(['su traducción no está en la TLB', '0', '0']);
    expect(que(estado, 0)).toEqual(['su traducción está en el hueco 2', '2', '2']);
    expect(que(estado, 1)).toEqual(['su traducción no está en la TLB', '1', '1']);
    expect(que(estado, 2)).toEqual(['su traducción está en el hueco 1', '1', '1']);
    expect(motor.examinar(estado, 'pagina-0')?.relaciones.map(({ hacia }) => hacia)).toEqual(['tlb/hueco-2']);
    expect(motor.examinar(estado, 'pagina-1')?.relaciones).toEqual([]);
    expect(motor.examinar(estado, 'pagina-0')?.explicacion).toBe(
      'Son 4096 bytes seguidos de los datos, y empieza en `a[0][0]`. Mientras la traducción siga ahí, leer en ella cuesta una lectura de memoria.',
    );
    expect(motor.examinar(estado, 'pagina-1')?.explicacion).toBe(
      'Son 4096 bytes seguidos de los datos, y empieza en `a[1][0]`. La próxima lectura que caiga en ella tendrá que mirar las tablas.',
    );
  });

  it('se apunta por dónde va el bucle, y seguir en la misma página es la misma visita', () => {
    const porFilas = motor.iniciar({
      ...paginas(1, 1),
      recorrido: { ...recorrido, orden: 'por-filas' },
    });
    expect(dar(porFilas, LEER, LEER, LEER).visitas).toEqual([
      { pagina: 0, leidas: 2, fallos: 1 },
      { pagina: 1, leidas: 1, fallos: 1 },
    ]);
    expect(dar(porFilas, LEER, VACIAR, LEER).visitas).toEqual([{ pagina: 0, leidas: 2, fallos: 2 }]);
  });

  it('se señala la que se lee, la que se queda sin traducción y la que se invalida', () => {
    const senala = (estado: Estado, accion: Accion): readonly string[] =>
      motor
        .reducir(estado, accion)
        .sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])
        .filter((id) => id.startsWith('pagina-'));
    const dos = dar(nueva, LEER, LEER);
    expect(senala(nueva, LEER)).toEqual(['pagina-0']);
    expect(senala(dos, LEER)).toEqual(['pagina-2', 'pagina-0']);
    expect(senala(dos, { tipo: 'invalidar', pagina: 1 })).toEqual(['pagina-1']);
    const una = dar(motor.iniciar({ ...paginas(1, 1), recorrido: { ...recorrido, filas: 1 } }), LEER);
    expect(senala(una, LEER)).toEqual(['pagina-0']);
  });
});

describe('el reloj', () => {
  it('son las lecturas de memoria', () => {
    expect(motor.reloj?.momento(dar(motor.iniciar(paginas(1, 1)), LEER))).toBe(5);
    expect(motor.reloj?.describir(1)).toBe('1 lectura de memoria');
    expect(motor.reloj?.describir(12_345)).toBe('12\u202F345 lecturas de memoria');
  });
});

describe('los invariantes', () => {
  const sano = dar(motor.iniciar(paginas(5, 2)), LEER, LEER);
  const seCumplen = (estado: Estado) => motor.invariantes.map(({ seCumple }) => seCumple(estado));

  it('se cumplen en un estado corriente', () => {
    expect(seCumplen(sano)).toEqual([true, true, true, true]);
  });

  it('notan una lectura que no se ha contado', () => {
    expect(seCumplen({ ...sano, lecturas: sano.lecturas + 1 })).toEqual([false, true, true, true]);
  });

  it('notan una visita a la que le falta algo', () => {
    const visita = { pagina: 0, leidas: 2, fallos: 2 };
    expect(seCumplen({ ...sano, visitas: [visita] })).toEqual([true, true, true, true]);
    expect(seCumplen({ ...sano, visitas: [{ ...visita, leidas: 1 }] })).toEqual([true, false, true, true]);
    expect(seCumplen({ ...sano, visitas: [{ ...visita, fallos: 1 }] })).toEqual([true, false, true, true]);
  });

  it('notan una página repetida', () => {
    expect(seCumplen({ ...sano, entradas: sano.entradas.map(() => sano.entradas[0] ?? null) })).toEqual([
      true,
      true,
      false,
      true,
    ]);
  });

  it('notan una traducción que no es la de las tablas', () => {
    const entradas = sano.entradas.map((entrada) => entrada && { ...entrada, marco: entrada.marco + 1 });
    expect(seCumplen({ ...sano, entradas })).toEqual([true, true, true, false]);
  });
});

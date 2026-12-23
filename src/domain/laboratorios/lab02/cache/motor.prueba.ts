import { describe, expect, it } from 'vitest';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { NIVELES_ZEN4 } from '../comun/cache.ts';
import type { ConfiguracionDeCache, Nivel, NivelDeAbajo } from '../comun/cache.ts';
import { defectosDeMesa, direccionesDe, motorDeCache, turno } from './motor.ts';
import type { Programa } from './programas.ts';
import type { AccionDeMesa, ConfiguracionDeMesa, EstadoDeMesa } from './tipos.ts';

const NIVEL: Nivel = {
  nombre: 'L1d',
  bytes: 256,
  vias: 2,
  bytesPorLinea: 64,
  reemplazo: 'lru',
  escritura: 'diferida',
  reservaEnEscritura: true,
};

const FILAS: Programa = { tipo: 'sumar-matriz', orden: 'filas', filas: 2, columnas: 8 };
const ACUMULAR: Programa = { tipo: 'acumular', elementos: 8 };

function mesa(
  programa: Programa,
  {
    cache = { niveles: [NIVEL], semilla: 1 },
    ...resto
  }: Partial<ConfiguracionDeMesa> & { cache?: ConfiguracionDeCache } = {},
): ConfiguracionDeMesa {
  return {
    carriles: [{ nombre: 'Programa', cache, programa }],
    ritmo: 'movimiento',
    latencias: [4, 100],
    gemela: false,
    ...resto,
  };
}

const conCache = (cambios: Partial<Nivel>, ...debajo: NivelDeAbajo[]): { cache: ConfiguracionDeCache } => ({
  cache: { niveles: [{ ...NIVEL, ...cambios }, ...debajo], semilla: 1 },
});

/** Aplica acciones seguidas y devuelve el estado y lo que se ha contado en cada una. */
function hacer(estado: EstadoDeMesa, ...acciones: readonly AccionDeMesa[]) {
  let actual = estado;
  const textos = acciones.map((accion) => {
    const { estado: siguiente, sucesos } = motorDeCache.reducir(actual, accion);
    actual = siguiente;
    return sucesos.map((suceso) => motorDeCache.narrar(suceso).texto).join(' ');
  });
  return { estado: actual, textos };
}

const veces = (cuantas: number, tipo: 'movimiento' | 'acceso' | 'vuelta'): AccionDeMesa[] =>
  Array.from({ length: cuantas }, () => ({ tipo }));

/** Deja correr la simulación hasta el final. */
function hastaElFinal(configuracion: ConfiguracionDeMesa): EstadoDeMesa {
  let estado = motorDeCache.iniciar(configuracion);
  for (
    let accion = motorDeCache.siguiente(estado);
    accion !== null;
    accion = motorDeCache.siguiente(estado)
  ) {
    estado = motorDeCache.reducir(estado, accion).estado;
  }
  return estado;
}

const valorDe = (estado: EstadoDeMesa, id: IdPieza): string | undefined =>
  motorDeCache.examinar(estado, id)?.valor;

describe('un acceso, movimiento a movimiento', () => {
  const inicio = motorDeCache.iniciar(mesa(FILAS));

  it('cuenta un fallo en cinco movimientos: pedir, buscar, elegir vía, traer la línea y entregar el dato', () => {
    const { textos } = hacer(inicio, ...veces(5, 'movimiento'));
    expect(textos).toEqual([
      'El núcleo pide `a[0][0]`, en la dirección `0x000`. Es el byte 0 de la línea 0, y esa línea solo puede estar en el conjunto 0.',
      'En el conjunto 0 de la L1d no está la línea 0. Fallo obligatorio: esa línea no ha estado nunca aquí.',
      'En el conjunto 0 de la L1d está libre la vía 0, y ahí irá la línea.',
      'Llega de la memoria la línea 0 entera, 64 bytes, a la vía 0 de la L1d: de `a[0][0]` a `a[0][7]`.',
      'El núcleo recibe `a[0][0]`, que vale 0, y la suma llega a 0. Son 100 ciclos, porque el dato estaba en la memoria.',
    ]);
  });

  it('cuenta un acierto en tres, y dice en qué vía estaba', () => {
    const { estado, textos } = hacer(inicio, ...veces(8, 'movimiento'));
    expect(textos.slice(5)).toEqual([
      'El núcleo pide `a[0][1]`, en la dirección `0x008`. Es el byte 8 de la línea 0, y esa línea solo puede estar en el conjunto 0.',
      'Está: la vía 0 del conjunto 0 de la L1d guarda la línea 0. Acierto.',
      'El núcleo recibe `a[0][1]`, que vale 1, y la suma llega a 1. Son 4 ciclos, porque el dato estaba en la L1d.',
    ]);
    expect(motorDeCache.reloj?.momento(estado)).toBe(104);
  });

  it('dice lo mismo antes de hacerlo, sin adelantar si estará', () => {
    const descripciones: string[] = [];
    let estado = inicio;
    for (const accion of veces(5, 'movimiento')) {
      descripciones.push(motorDeCache.describir(accion, estado));
      estado = motorDeCache.reducir(estado, accion).estado;
    }
    expect(descripciones).toEqual([
      'El núcleo lee `a[0][0]`',
      'La L1d busca la línea 0',
      'La L1d elige una vía',
      'La línea 0 entra en la L1d',
      'El núcleo recibe el dato',
    ]);
  });

  it('termina de golpe el acceso que estaba a medias', () => {
    const aMedias = hacer(inicio, ...veces(2, 'movimiento')).estado;
    expect(motorDeCache.describir({ tipo: 'acceso' }, aMedias)).toBe(
      'La caché termina el acceso que tiene a medias',
    );
    const { estado } = hacer(aMedias, { tipo: 'acceso' });
    expect(estado.carriles[0]).toMatchObject({
      empezados: 1,
      enCurso: null,
      ciclos: 100,
      marcas: ['primera-vez'],
    });
  });

  it('no se mueve cuando el programa ha acabado, y lo dice', () => {
    const final = hastaElFinal(mesa(FILAS, { ritmo: 'vuelta' }));
    expect(motorDeCache.siguiente(final)).toBeNull();
    const { estado, textos } = hacer(final, { tipo: 'movimiento' });
    expect(estado).toBe(final);
    expect(textos).toEqual(['El programa ya ha hecho todos sus accesos.']);
    expect(motorDeCache.describir({ tipo: 'acceso' }, final)).toBe('No queda nada por hacer');
  });
});

describe('una vuelta entera del bucle', () => {
  it('dice qué tocaba hacer, cuánto ha costado y dónde ha fallado', () => {
    const inicio = motorDeCache.iniciar(mesa(FILAS, { ritmo: 'vuelta' }));
    expect(motorDeCache.describir({ tipo: 'vuelta' }, inicio)).toBe('Toca sumar la fila 0');
    const { estado, textos } = hacer(inicio, { tipo: 'vuelta' });
    expect(textos).toEqual([
      'Para sumar la fila 0 ha hecho 8 accesos en 128 ciclos, con 1 fallo, en `a[0][0]`.',
    ]);
    expect(estado.carriles[0]?.suma).toBe(28);
  });

  it('si solo tiene un acceso, lo cuenta como un acceso', () => {
    const inicio = motorDeCache.iniciar(
      mesa({ tipo: 'sumar-uno-de-cada', elementos: 32, cada: 16 }, { ritmo: 'vuelta' }),
    );
    expect(motorDeCache.describir({ tipo: 'vuelta' }, inicio)).toBe('El núcleo lee `a[0]`');
    expect(hacer(inicio, { tipo: 'vuelta' }).textos).toEqual([
      'El núcleo lee `a[0]`. No está en la L1d (fallo obligatorio). De la memoria llega la línea 0 entera. Son 100 ciclos.',
    ]);
  });

  it('dice cuándo no ha fallado ninguno', () => {
    const programa: Programa = { tipo: 'dar-vueltas', cuantas: 2, separacion: 64, vueltas: 2 };
    const { textos } = hacer(motorDeCache.iniciar(mesa(programa)), ...veces(2, 'vuelta'));
    expect(textos).toEqual([
      'Para dar la vuelta 1 ha hecho 2 accesos en 200 ciclos, con 2 fallos, en `a[0]` y `a[64]`.',
      'Para dar la vuelta 2 ha hecho 2 accesos en 8 ciclos, todos aciertos.',
    ]);
  });
});

describe('las escrituras', () => {
  it('con escritura diferida dejan vieja la memoria hasta que la línea sale', () => {
    const inicio = motorDeCache.iniciar(mesa(ACUMULAR));
    const { estado, textos } = hacer(inicio, ...veces(24, 'acceso'));
    expect(textos[2]).toBe(
      'El núcleo escribe 1 en `total`. Está en la L1d: 4 ciclos. En la memoria todavía vale 0.',
    );
    expect(valorDe(estado, 'nivel-1/copia-0/dato-0')).toBe('36');
    expect(valorDe(estado, 'memoria/linea-0/dato-0')).toBe('0 (viejo)');

    const { estado: alFinal, textos: ultimos } = hacer(estado, ...veces(2, 'acceso'));
    expect(ultimos).toEqual([
      'El núcleo lee `b`. No está en la L1d (fallo obligatorio). De la memoria llega la línea 2 entera. Son 100 ciclos.',
      'El núcleo lee `c`. No está en la L1d (fallo obligatorio). De la memoria llega la línea 4 entera, que ocupa el sitio de la 0. La 0 baja a la memoria con lo que se había escrito en ella. Son 100 ciclos.',
    ]);
    expect(valorDe(alFinal, 'memoria/linea-0/dato-0')).toBe('36');
    expect(valorDe(alFinal, 'nivel-1/copia-0')).toBeUndefined();
    expect(alFinal.carriles[0]?.cache.cuentas.escriturasEnMemoria).toBe(1);
  });

  it('si la línea sale limpia, la frase dice quién tiene lo mismo', () => {
    const olvidos = (configuracion: ConfiguracionDeMesa, ...acciones: readonly AccionDeMesa[]): string[] =>
      hacer(motorDeCache.iniciar(configuracion), ...acciones).textos.filter((texto) =>
        texto.includes('Basta con olvidarla'),
      );
    // La línea 0 baja escrita a la L2, vuelve limpia a la L1d y sale otra vez: la memoria sigue atrasada.
    const L2: NivelDeAbajo = { ...NIVEL, nombre: 'L2', bytes: 1024, vias: 4, inclusion: 'inclusiva' };
    const columnas: Programa = { tipo: 'sumar-matriz', orden: 'columnas', filas: 8, columnas: 8 };
    const conL2 = mesa(columnas, { ...conCache({}, L2), latencias: [4, 14, 100] });
    const escribir = { tipo: 'escribir', carril: 0, direccion: 0, valor: 77 } as const;
    const frases = olvidos(conL2, escribir, ...veces(1, 'acceso'), ...veces(120, 'movimiento'));
    expect(frases).toContain('La línea 0 sale de la L1d. Basta con olvidarla, porque la L2 tiene lo mismo.');
    expect(frases.join(' ')).not.toContain('la memoria');
    expect(new Set(olvidos(mesa(columnas), ...veces(60, 'movimiento')))).toContain(
      'La línea 0 sale de la L1d. Basta con olvidarla, porque la memoria tiene lo mismo.',
    );
  });

  it('con escritura directa llegan a la memoria en el acto', () => {
    const inicio = motorDeCache.iniciar(mesa(ACUMULAR, conCache({ escritura: 'inmediata' })));
    const { estado, textos } = hacer(inicio, ...veces(3, 'acceso'));
    expect(textos[2]).toBe(
      'El núcleo escribe 1 en `total`. Está en la L1d: 4 ciclos. Baja también a la memoria.',
    );
    expect(valorDe(estado, 'memoria/linea-0/dato-0')).toBe('1');
    expect(hastaElFinal(estado.configuracion).carriles[0]?.cache.cuentas.escriturasEnMemoria).toBe(8);
  });

  it('sin reserva pasan de largo si la línea no está', () => {
    const inicio = motorDeCache.iniciar(
      mesa(FILAS, { ...conCache({ reservaEnEscritura: false }), ritmo: 'acceso' }),
    );
    const { estado, textos } = hacer(inicio, { tipo: 'escribir', carril: 0, direccion: 8, valor: 70 });
    expect(textos).toEqual([
      'El núcleo escribe 70 en `a[0][1]`. No está en la L1d (fallo obligatorio). La escritura sigue de largo hasta la memoria. Son 100 ciclos.',
    ]);
    expect(valorDe(estado, 'memoria/linea-0/dato-1')).toBe('70');
    expect(valorDe(estado, 'nivel-1')).toBe('0 de 4 líneas');
  });
});

describe('por qué falla cada acceso', () => {
  /** Los porqués que se leen al pedir unas líneas, en una caché de cuatro líneas sin conjuntos. */
  const porques = (reemplazo: Nivel['reemplazo'], ...lineas: readonly number[]): readonly string[] => {
    const programa: Programa = {
      tipo: 'leer-estos',
      elementos: 5 * 16,
      indices: lineas.map((linea) => linea * 16),
    };
    const inicio = motorDeCache.iniciar(mesa(programa, conCache({ vias: 4, reemplazo })));
    return hacer(inicio, ...veces(6 * lineas.length, 'movimiento')).textos.flatMap(
      (texto) => /Fallo .*$/u.exec(texto) ?? [],
    );
  };

  it('sin LRU, un conflicto puede ser culpa de a quién se echa y no de los conjuntos', () => {
    expect(porques('fifo', 0, 1, 2, 3, 0, 4, 0).at(-1)).toBe(
      'Fallo de conflicto: estuvo aquí y salió antes de tiempo. En una caché sin conjuntos que echara siempre la que lleva más tiempo sin usarse, seguiría dentro.',
    );
    expect(porques('lru', 0, 1, 2, 3, 0, 4, 0)).toHaveLength(5);
  });

  it('la falta de sitio se explica con la caché que se usa para comparar', () => {
    const seguidas = [0, 1, 2, 3, 4, 0];
    expect(porques('lru', ...seguidas).at(-1)).toBe(
      'Fallo de capacidad: estuvo aquí, pero desde entonces han pasado más líneas de las que caben, y habría salido aunque pudiera ponerse en cualquier hueco.',
    );
    expect(porques('fifo', ...seguidas).at(-1)).toBe(
      'Fallo de capacidad: estuvo aquí, pero desde entonces han pasado más líneas de las que caben. También habría salido de una caché sin conjuntos que echara siempre la que lleva más tiempo sin usarse.',
    );
  });
});

describe('las cuentas de los programas salen bien', () => {
  const memoriaAlFinal = (programa: Programa): readonly number[] =>
    hastaElFinal(mesa(programa, { ritmo: 'vuelta' })).carriles[0]?.escrito ?? [];

  it.each([null, 2, 4])(
    'el producto de matrices con bloque %s da el doble de `a`, porque `b` es dos veces la identidad',
    (bloque) => {
      const escrito = memoriaAlFinal({ tipo: 'multiplicar', lado: 4, bloque });
      expect(escrito.slice(32)).toEqual([0, 2, 4, 6, 2, 4, 6, 8, 4, 6, 8, 10, 6, 8, 10, 12]);
    },
  );

  it.each([null, 2])('transponer con teselas de %s deja en `b` las filas de `a` puestas de pie', (bloque) => {
    const escrito = memoriaAlFinal({ tipo: 'transponer', lado: 4, bloque });
    expect(escrito.slice(16)).toEqual([0, 10, 20, 30, 1, 11, 21, 31, 2, 12, 22, 32, 3, 13, 23, 33]);
  });

  it('por filas y por columnas dan la misma suma', () => {
    const suma = (orden: 'filas' | 'columnas'): number | undefined =>
      hastaElFinal(mesa({ tipo: 'sumar-matriz', orden, filas: 8, columnas: 8 }, { ritmo: 'vuelta' }))
        .carriles[0]?.suma;
    // Diez veces cada fila más cada columna: 8 × 28 × 10 + 8 × 28.
    expect([suma('filas'), suma('columnas')]).toEqual([2464, 2464]);
  });
});

describe('las peticiones del lector', () => {
  const inicio = motorDeCache.iniciar(mesa(FILAS, { ritmo: 'acceso' }));
  const leer = (direccion: number, carril = 0): AccionDeMesa => ({ tipo: 'leer', carril, direccion });
  const escribir = (direccion: number, valor: number): AccionDeMesa => ({
    tipo: 'escribir',
    carril: 0,
    direccion,
    valor,
  });

  it('leen cualquier byte, con o sin dato, y no tocan la suma ni el programa', () => {
    const { estado, textos } = hacer(inicio, leer(72), leer(140));
    expect(textos).toEqual([
      'El núcleo lee `a[1][1]`. No está en la L1d (fallo obligatorio). De la memoria llega la línea 1 entera. Son 100 ciclos.',
      'El núcleo lee el byte `0x08c`. No está en la L1d (fallo obligatorio). De la memoria llega la línea 2 entera. Son 100 ciclos.',
    ]);
    expect(estado.carriles[0]).toMatchObject({ suma: 0, empezados: 0 });
  });

  it('escriben en el dato entero aunque se señale un byte de en medio, y el programa lee lo nuevo', () => {
    const { estado } = hacer(inicio, escribir(3, 1000), { tipo: 'vuelta' });
    expect(estado.carriles[0]?.suma).toBe(1028);
  });

  it.each([
    [leer(-1), 'Esa dirección no existe aquí: van de 0 a 255, sin decimales.'],
    [leer(256), 'Esa dirección no existe aquí: van de 0 a 255, sin decimales.'],
    [leer(1.5), 'Esa dirección no existe aquí: van de 0 a 255, sin decimales.'],
    [leer(0, 3), 'No hay ningún programa con el número 4.'],
    [escribir(200, 1), 'En esa dirección no hay ningún dato del programa en el que escribir.'],
    [escribir(0, 0.5), 'En ese dato solo cabe un número entero.'],
  ])('%j no se puede hacer, y explica por qué', (accion, texto) => {
    const { estado, textos } = hacer(inicio, accion);
    expect(estado).toBe(inicio);
    expect(textos).toEqual([texto]);
  });

  it('no guardan en un `int` un número que no cabe en sus 4 bytes', () => {
    const conInt = motorDeCache.iniciar(
      mesa({ tipo: 'sumar-uno-de-cada', elementos: 16, cada: 1 }, { ritmo: 'acceso' }),
    );
    const [menor, mayor] = [-(2 ** 31), 2 ** 31 - 1];
    for (const valor of [menor - 1, mayor + 1]) {
      const { estado, textos } = hacer(conInt, escribir(0, valor));
      expect(estado).toBe(conInt);
      expect(textos).toEqual([
        'En 4 bytes no cabe ese número: van de −2\u202F147\u202F483\u202F648 a 2\u202F147\u202F483\u202F647.',
      ]);
    }
    for (const valor of [menor, mayor]) {
      expect(hacer(conInt, escribir(0, valor)).estado.carriles[0]?.escrito[0]).toBe(valor);
    }
  });

  it('no cambian un puntero, que llevaría al programa donde no debe', () => {
    const cadena = motorDeCache.iniciar(
      mesa({ tipo: 'seguir-punteros', nodos: 4, bytesPorNodo: 64, semilla: 1 }),
    );
    expect(hacer(cadena, escribir(64, 0)).textos).toEqual([
      '`n[1].siguiente` guarda una dirección. Si la cambias, el programa se irá a leer donde no debe.',
    ]);
  });

  it('esperan a que acabe el acceso que está a medias', () => {
    const aMedias = hacer(motorDeCache.iniciar(mesa(FILAS)), { tipo: 'movimiento' }).estado;
    expect(hacer(aMedias, leer(0)).textos).toEqual([
      'La caché aún está con el acceso anterior. Déjala terminar y pide otro.',
    ]);
  });

  it('se anuncian como cosa del lector', () => {
    expect(motorDeCache.describir(leer(72), inicio)).toBe('Tú lees `a[1][1]`');
    expect(motorDeCache.describir(escribir(72, -5), inicio)).toBe('Tú escribes −5 en `a[1][1]`');
    expect(motorDeCache.describir(leer(-3), inicio)).toBe('Tú lees una dirección que no existe');
  });
});

describe('las direcciones que admite una mesa', () => {
  it('llegan hasta el final de los datos, redondeadas a potencia de dos', () => {
    const cache: ConfiguracionDeCache = { niveles: [NIVEL], semilla: 1 };
    const con = (programa: Programa, otra = cache): number =>
      direccionesDe({ nombre: '', cache: otra, programa });
    expect(con(FILAS)).toBe(256);
    expect(con({ tipo: 'sumar-matriz', orden: 'filas', filas: 5, columnas: 8 })).toBe(512);
    // Con la L1d de verdad, al menos dos líneas distintas para cada conjunto: 2 × 4096.
    expect(con(FILAS, { niveles: [NIVELES_ZEN4[0]], semilla: 1 })).toBe(8192);
  });
});

describe('varios programas a la vez', () => {
  const configuracion: ConfiguracionDeMesa = {
    carriles: [
      { nombre: 'Por filas', cache: { niveles: [NIVEL], semilla: 1 }, programa: { ...FILAS, filas: 8 } },
      {
        nombre: 'Por columnas',
        cache: { niveles: [NIVEL], semilla: 1 },
        programa: { ...FILAS, filas: 8, orden: 'columnas' },
      },
    ],
    ritmo: 'acceso',
    latencias: [4, 100],
    gemela: false,
  };

  it('avanza siempre el que va más atrasado en ciclos, y en un empate el primero', () => {
    let estado = motorDeCache.iniciar(configuracion);
    const orden: (number | null)[] = [];
    for (const accion of veces(11, 'acceso')) {
      orden.push(turno(estado));
      estado = motorDeCache.reducir(estado, accion).estado;
    }
    // Los dos fallan la primera vez y el segundo también la segunda, que le deja en el ciclo 200. Mientras,
    // el primero hace siete aciertos (hasta el 128) y falla al empezar la línea siguiente: 228.
    expect(orden).toEqual([0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(estado.carriles.map(({ ciclos }) => ciclos)).toEqual([228, 200]);
    expect(motorDeCache.reloj?.momento(estado)).toBe(200);
  });

  it('dice de quién habla, y sus piezas llevan el nombre del carril', () => {
    const { estado, textos } = hacer(motorDeCache.iniciar(configuracion), ...veces(2, 'acceso'));
    expect(textos).toEqual([
      'Por filas: el núcleo lee `a[0][0]`. No está en la L1d (fallo obligatorio). De la memoria llega la línea 0 entera. Son 100 ciclos.',
      'Por columnas: el núcleo lee `a[0][0]`. No está en la L1d (fallo obligatorio). De la memoria llega la línea 0 entera. Son 100 ciclos.',
    ]);
    expect(motorDeCache.piezas(estado)).toEqual(['carril-1', 'carril-2']);
    expect(valorDe(estado, 'carril-2')).toBe('1 de 64 accesos, 1 fallo, 100 ciclos');
    expect(motorDeCache.examinar(estado, 'carril-2/nivel-1/copia-0')?.padre).toBe(
      'carril-2/nivel-1/conjunto-0/via-0',
    );
  });

  it('el tiempo es el del más atrasado hasta que acaban todos, y entonces el del último', () => {
    const final = hastaElFinal({ ...configuracion, ritmo: 'vuelta' });
    // Por filas, 8 × 100 + 56 × 4 = 1024; por columnas, 64 × 100.
    expect(final.carriles.map(({ ciclos }) => ciclos)).toEqual([1024, 6400]);
    expect(motorDeCache.reloj?.momento(final)).toBe(6400);
    expect(motorDeCache.reloj?.describir(6400)).toBe('ciclo 6400');
  });
});

describe('una configuración que no vale', () => {
  it('dice todo lo que le pasa', () => {
    const mala = mesa(FILAS, {
      ...conCache({ bytes: 16, vias: 1, bytesPorLinea: 4 }),
      latencias: [4, 14, 100],
    });
    expect(defectosDeMesa(mala)).toEqual([
      'Las líneas tienen que medir 8 bytes o más, para que quepa un dato entero.',
      'Hace falta una latencia por cada nivel y otra para la memoria.',
    ]);
    expect(() => motorDeCache.iniciar(mala)).toThrow(RangeError);
    expect(defectosDeMesa(mesa(FILAS))).toEqual([]);
  });
});

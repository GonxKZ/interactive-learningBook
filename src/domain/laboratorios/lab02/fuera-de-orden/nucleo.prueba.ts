import { describe, expect, it } from 'vitest';
import { avanzar, configurar, correr, cuadro } from './_pruebas/cuadro.ts';
import { CACHE_PEQUENA, NUCLEO_PEQUENO, NUCLEO_ZEN4 } from './configuraciones.ts';
import { motorDeNucleo } from './motor.ts';
import { valoresRetirados } from './nucleo.ts';
import type { ConfiguracionDeNucleo, EstadoDeNucleo, Salida } from './tipos.ts';

/** El núcleo de los ejemplos de Mutlu: de una en una, una suma y un producto a la vez. */
const DE_MUTLU: Partial<ConfiguracionDeNucleo> = {
  anchura: 1,
  retiro: 1,
  puertos: [
    { nombre: 'Suma', clases: ['entera', 'desplazamiento', 'bifurcacion', 'salto'] },
    { nombre: 'Producto', clases: ['multiplicacion', 'division'] },
    { nombre: 'Memoria', clases: ['carga', 'almacenamiento'] },
  ],
  latencias: { ...NUCLEO_PEQUENO.latencias, multiplicacion: 4 },
};
const DE_LA_CLASE_15B = [
  'mul x3, x1, x2',
  'add x3, x3, x1',
  'add x1, x6, x7',
  'mul x5, x6, x8',
  'add x7, x3, x5',
];
const x = (estado: EstadoDeNucleo, numero: number): number => valoresRetirados(estado, 'x')[numero] ?? 0;
const quienes = (estado: EstadoDeNucleo, como: Salida['como']): readonly number[] =>
  estado.salidas.filter((una) => una.como === como).map(({ id }) => id);

describe('los cuadros de los libros', () => {
  it('Mutlu, primavera de 2021, clase 15b, pág. 13: fuera de orden, 12 ciclos', () => {
    const estado = correr(DE_LA_CLASE_15B, DE_MUTLU);
    expect(cuadro(estado)).toEqual([
      'F D E E E E R W',
      '. F D - - - E R W',
      '. . F D E R - - - W',
      '. . . F D E E E E R W',
      '. . . . F D - - - E R W',
    ]);
    expect(estado.ciclo).toBe(12);
  });

  it('el mismo programa en orden tarda tres más', () => {
    const estado = correr(DE_LA_CLASE_15B, { ...DE_MUTLU, enOrden: true });
    expect(cuadro(estado)).toEqual([
      'F D E E E E R W',
      '. F D - - - E R W',
      '. . F D - - - E R W',
      '. . . F D - - - E E E E R W',
      '. . . . F D - - - - - - E R W',
    ]);
    expect(estado.ciclo).toBe(15);
    expect(estado.cuentas.adelantos).toBe(0);
  });
});

describe('el renombrado', () => {
  const DOS_VECES = ['div t0, a0, a1', 'add t1, t0, t0', 'li t0, 5', 'add t2, t0, t0'];
  const registros = [
    { banco: 'x', numero: 10, valor: 60 },
    { banco: 'x', numero: 11, valor: 2 },
  ] as const;

  it('deja que un nombre tenga dos valores a la vez', () => {
    const estado = avanzar(configurar(DOS_VECES, { registros }), 6);
    const [division, , otra] = estado.enVuelo;
    expect(division?.destino).toMatchObject({ registro: { numero: 5 }, fisico: 32, anterior: 5 });
    expect(otra?.destino).toMatchObject({ registro: { numero: 5 }, fisico: 34, anterior: 32 });
    expect(estado.fisicos.x[34]).toEqual({ valor: 5, listo: true });
    expect(estado.fisicos.x[32]?.listo).toBe(false);
    // Para el programa, `t0` aún no vale ni una cosa ni la otra.
    expect(x(estado, 5)).toBe(0);
    expect(estado.enVuelo[3]?.resultado).toBe(10);
  });

  it('sin él, quien reutiliza el nombre espera a que dejen de necesitar el valor viejo', () => {
    const con = correr(DOS_VECES, { registros });
    const sin = correr(DOS_VECES, { registros, renombrado: false });
    const final = [5, 60, 10];
    expect([x(con, 5), x(con, 6), x(con, 7)]).toEqual(final);
    expect([x(sin, 5), x(sin, 6), x(sin, 7)]).toEqual(final);
    expect(sin.ciclo).toBeGreaterThan(con.ciclo);
    expect(sin.cuentas.atascos['nombre-ocupado']).toBeGreaterThan(0);
    expect(con.cuentas.atascos['nombre-ocupado']).toBe(0);
  });

  it('un registro físico se libera cuando se retira quien le quitó el nombre', () => {
    const antes = avanzar(configurar(['li t0, 1', 'li t0, 2']), 3);
    expect(antes.libres.x).not.toContain(5);
    const despues = correr(['li t0, 1', 'li t0, 2']);
    expect(despues.libres.x).toContain(5);
    expect(despues.libres.x).toContain(32);
    expect(despues.libres.x).not.toContain(33);
  });

  it('si se acaban los registros físicos, no entra nadie más', () => {
    const muchos = ['div t0, a0, a1', ...Array.from({ length: 6 }, (_, n) => `li s${String(n)}, 1`)];
    const estado = correr(muchos, { registros, fisicos: { x: 36, f: 33 } });
    expect(estado.cuentas.atascos.fisicos).toBeGreaterThan(0);
    expect(estado.parada?.causa).toBe('fin');
  });
});

const S0 = [{ banco: 'x', numero: 8, valor: 0x2000 }] as const;
const DIVIDENDO = [
  { banco: 'x', numero: 10, valor: 60 },
  { banco: 'x', numero: 11, valor: 2 },
] as const;
/** Los ciclos en que empezó y acabó cada una, en el orden del programa. */
const ejecuciones = ({ salidas }: EstadoDeNucleo): readonly (readonly [number | null, number | null])[] =>
  salidas.toSorted((a, b) => a.id - b.id).map(({ empieza, acaba }) => [empieza, acaba]);

describe('los puertos', () => {
  it('por cada uno empieza una por ciclo, y primero la más vieja', () => {
    const cuatro = correr(['fadd.s fa0, ft0, ft0', 'fadd.s fa1, ft0, ft0', 'fadd.s fa2, ft0, ft0']);
    expect(ejecuciones(cuatro)).toEqual([
      [3, 5],
      [4, 6],
      [5, 7],
    ]);
  });

  it('una división ocupa el divisor, pero deja libre el puerto', () => {
    const estado = correr(['div t0, a0, a1', 'div t1, a0, a1', 'beq zero, zero, fin', 'fin:'], {
      registros: DIVIDENDO,
    });
    expect(ejecuciones(estado)).toEqual([
      [3, 14],
      [15, 26],
      [4, 4],
    ]);
  });

  it('usa el que sirve para menos cosas y deja el otro libre', () => {
    const estado = avanzar(configurar(['addi t0, a0, 1', 'nop']), 3);
    // «Entero B» hace dos clases y «Entero A», cuatro.
    expect(estado.enVuelo.map(({ puerto }) => puerto)).toEqual([1, 0]);
  });
});

describe('la cola de cargas y almacenamientos', () => {
  it('una carga recibe el valor de un almacenamiento que aún no se ha retirado', () => {
    const programa = ['div t0, a0, a1', 'sw a0, 0(s0)', 'lw t1, 0(s0)', 'lb t2, 1(s0)', 'lhu t3, 0(s0)'];
    const registros = [
      { banco: 'x', numero: 10, valor: -200 },
      { banco: 'x', numero: 11, valor: 2 },
      ...S0,
    ] as const;
    const antes = avanzar(configurar(programa, { registros, datos: [21] }), 10);
    expect(antes.memoria.paginas[0]?.[0]).toBe(21);
    expect(antes.enVuelo.slice(2).map(({ resultado }) => resultado)).toEqual([-200, -1, 0xff38]);
    expect(antes.enVuelo[2]?.traida).toEqual({
      desde: 'cola',
      almacenamiento: 2,
      linea: null,
      enCamino: false,
    });
    const fin = correr(programa, { registros, datos: [21] });
    expect(fin.memoria.paginas[0]?.[0]).toBe(-200);
    expect(fin.cuentas.reenvios).toBe(3);
  });

  it('gana el almacenamiento más joven de los anteriores', () => {
    const estado = correr(
      ['div t0, a0, a1', 'sw a0, 0(s0)', 'sw a1, 0(s0)', 'lw t1, 0(s0)', 'sw t0, 0(s0)'],
      { registros: [...DIVIDENDO, ...S0] },
    );
    expect(x(estado, 6)).toBe(2);
    expect(estado.memoria.paginas[0]?.[0]).toBe(30);
  });

  it('espera a que todos los almacenamientos anteriores tengan dirección', () => {
    // El segundo `sw` no sabe dónde escribe hasta que acaba la división.
    const estado = correr(['div t0, a0, a1', 'add t0, t0, s0', 'sw a0, 2(t0)', 'lw t1, 0(s0)'], {
      registros: [...DIVIDENDO, ...S0],
    });
    const [division, , almacenamiento, carga] = ejecuciones(estado);
    expect(division).toEqual([3, 14]);
    expect(almacenamiento).toEqual([16, 16]);
    expect(carga).toEqual([17, 18]);
    expect(estado.cuentas.reenvios).toBe(0);
  });

  it('un almacenamiento no calcula su dirección hasta que tiene el dato, y la carga lo espera', () => {
    const empieza = (dato: string) => {
      const estado = correr(['div t0, a0, a1', `sw ${dato}, 0(s0)`, 'lw t1, 8(s0)'], {
        registros: [...DIVIDENDO, ...S0],
      });
      return ejecuciones(estado).map(([desde]) => desde);
    };
    expect(empieza('a0')).toEqual([3, 3, 4]);
    // El dato es el de la división, que acaba en el 14.
    expect(empieza('t0')).toEqual([3, 15, 16]);
  });

  it('si el almacenamiento solo tiene un trozo, espera a que se retire', () => {
    const estado = correr(['sb a1, 0(s0)', 'lw t1, 0(s0)'], {
      registros: [...DIVIDENDO, ...S0],
      datos: [0x01010101],
    });
    expect(x(estado, 6)).toBe(0x01010102);
    expect(ejecuciones(estado)).toEqual([
      [3, 3],
      [5, 6],
    ]);
  });

  it('un almacenamiento que ha fallado no entrega nada', () => {
    const estado = correr(['sw a1, 1(s0)', 'lw t1, 0(s0)'], { registros: [...DIVIDENDO, ...S0] });
    expect(estado.parada?.causa).toBe('almacenamiento-desalineado');
    expect(estado.cuentas.reenvios).toBe(0);
    expect(estado.cuentas.retiradas).toBe(0);
  });
});

describe('la caché', () => {
  const conCache = { cache: CACHE_PEQUENA, esperas: [2, 20], registros: S0, datos: [7, 8] };

  it('la primera carga va a la memoria y la segunda aprovecha la línea que ya viene', () => {
    const estado = correr(['lw t0, 0(s0)', 'lw t1, 4(s0)', 'lw t2, 256(s0)'], conCache);
    // Empiezan en ciclos seguidos, porque hay un solo puerto. La segunda llega a la vez que la primera.
    expect(ejecuciones(estado)).toEqual([
      [3, 22],
      [4, 22],
      [5, 24],
    ]);
    expect(estado.cuentas.fallosDeCache).toBe(2);
    expect([x(estado, 5), x(estado, 6)]).toEqual([7, 8]);
  });

  it('con la línea ya en su sitio tarda lo que el primer nivel', () => {
    const estado = correr(['lw t0, 0(s0)', 'add t3, t0, s0', 'lw t1, -7(t3)'], conCache);
    expect(ejecuciones(estado).at(-1)).toEqual([24, 25]);
    expect(estado.pedidas).toEqual([]);
  });

  it('un almacenamiento trae su línea al retirarse, y sus vecinas la esperan', () => {
    const estado = correr(['sw a0, 0(s0)', 'nop', 'nop', 'nop', 'nop', 'nop', 'lw t1, 4(s0)'], conCache);
    const carga = estado.salidas.at(-1);
    expect(estado.salidas[0]?.sale).toBe(5);
    expect(carga?.empieza).toBe(6);
    expect(carga?.acaba).toBe(24);
  });

  it('una carga de coma flotante tarda lo suyo de más', () => {
    const estado = correr(['flw ft0, 0(s0)', 'lw t0, 0(s0)'], { registros: S0, extraDeFlotante: 3 });
    expect(ejecuciones(estado)).toEqual([
      [3, 7],
      [4, 5],
    ]);
  });
});

describe('la previsión de los saltos', () => {
  const BUCLE = ['li t0, 3', 'bucle:', 'addi t0, t0, -1', 'bnez t0, bucle', 'li t1, 9'];

  it('sin fallos, la vuelta siguiente entra en el ciclo de después', () => {
    const estado = correr(BUCLE);
    expect(estado.cuentas).toMatchObject({ fallos: 0, tiradas: 0, retiradas: 8 });
  });

  it('apostando por que no se salta, falla en cada vuelta menos la última', () => {
    const estado = correr(BUCLE, { prevision: 'no-se-toma' });
    expect(estado.cuentas).toMatchObject({ fallos: 2, retiradas: 8 });
    expect(estado.cuentas.tiradas).toBeGreaterThan(0);
    expect(x(estado, 6)).toBe(9);
  });

  it('apostando por los saltos hacia atrás, falla solo en la última', () => {
    expect(correr(BUCLE, { prevision: 'hacia-atras' }).cuentas.fallos).toBe(1);
  });

  it('con dos bits aprende al retirar los saltos', () => {
    const largo = ['li t0, 40', ...BUCLE.slice(1)];
    const estado = correr(largo, { prevision: 'dos-bits' });
    expect(estado.cuentas.fallos).toBeGreaterThan(1);
    expect(estado.cuentas.fallos).toBeLessThan(6);
    expect(estado.costumbres).toEqual([{ pc: 0x1008, contador: 2 }]);
  });

  it('un fallo cuesta volver a llenar la entrada', () => {
    const programa = ['beq zero, zero, fin', 'li t1, 1', 'li t2, 1', 'li t3, 1', 'fin:', 'li t4, 1'];
    for (const demora of [0, 3]) {
      const bien = correr(programa, { demora });
      const mal = correr(programa, { demora, prevision: 'no-se-toma' });
      // Con todo previsto, `li t4` empieza un ciclo después que el salto; si no, hay que ir a buscarla.
      expect(bien.salidas.at(-1)?.empieza).toBe(5 + demora - 1);
      const salto = mal.salidas.find(({ id }) => id === 1);
      const buena = mal.salidas.at(-1);
      expect(buena?.buscada).toBe((salto?.acaba ?? 0) + 1);
      expect(buena?.empieza).toBe((salto?.acaba ?? 0) + 3 + demora);
    }
  });

  it('al tirar instrucciones, el mapa y los registros libres quedan como antes de que entraran', () => {
    const programa = ['div t0, a0, a1', 'bnez t0, fin', 'li t1, 1', 'li t0, 4', 'li t1, 2', 'fin:', 'nop'];
    const cambios = { registros: DIVIDENDO, prevision: 'no-se-toma' } as const;
    const antes = avanzar(configurar(programa, cambios), 15);
    expect(antes.mapa.x[6]).not.toBe(6);
    const { estado, sucesos } = motorDeNucleo.reducir(antes, { tipo: 'ciclo' });
    expect(estado.mapa.x[6]).toBe(6);
    expect(estado.mapa.x[5]).toBe(32);
    expect(estado.libres.x.slice(0, 3)).toEqual([33, 34, 35]);
    const prevision = sucesos.find(({ tipo }) => tipo === 'prevision');
    expect(prevision).toMatchObject({ toma: true, destino: 0x1014, esperaba: false, huellas: 0 });
    expect(quienes(estado, 'tirada-por-salto')).toEqual([3, 4, 5, 6]);
  });

  it('un salto a lo que diga un registro para la búsqueda, y no cuenta como fallo', () => {
    const programa = ['li t0, 0x1010', 'jr t0', 'li t1, 1', 'fin:', 'li t2, 1'];
    const parado = avanzar(configurar(programa, { prevision: 'no-se-toma' }), 3);
    expect(parado.pc).toBeNull();
    const estado = correr(programa, { prevision: 'no-se-toma' });
    expect(estado.cuentas).toMatchObject({ fallos: 0, tiradas: 0 });
    expect([x(estado, 6), x(estado, 7)]).toEqual([0, 1]);
    const llamar = ['li a0, 1', 'jal f', 'jal f', 'jal f', 'j fin', 'f:', 'addi a0, a0, 1', 'ret', 'fin:'];
    const [sinPila, conTodo] = [correr(llamar, { prevision: 'dos-bits' }), correr(llamar)];
    expect([x(sinPila, 10), sinPila.cuentas.fallos]).toEqual([4, 0]);
    // Cada una de las tres vueltas deja la búsqueda parada dos ciclos.
    expect([conTodo.ciclo, sinPila.ciclo]).toEqual([11, 17]);
    // Quien acierta siempre también sabe adónde va este.
    expect(correr(programa).ciclo).toBeLessThan(estado.ciclo);
  });

  it('lo que trae una carga tirada se queda en la caché', () => {
    const estado = correr(['div t0, a0, a1', 'bnez t0, fin', 'lw t1, 512(s0)', 'fin:', 'nop'], {
      registros: [...DIVIDENDO, ...S0],
      prevision: 'no-se-toma',
      cache: CACHE_PEQUENA,
      esperas: [2, 20],
    });
    expect(estado.huellas).toEqual([0x2200 / 64]);
    expect(x(estado, 6)).toBe(0);
  });
});

describe('los fallos y el final', () => {
  it('se atienden al retirar, y nada de lo de detrás se nota', () => {
    const programa = ['div t0, a0, a1', 'lw t1, 0(zero)', 'li t2, 7', 'sw t2, 0(s0)'];
    const estado = correr(programa, { registros: [...DIVIDENDO, ...S0] });
    expect(estado.parada).toEqual({ causa: 'carga-fuera-de-memoria', pc: 0x1004, direccion: 0 });
    expect([x(estado, 5), x(estado, 6), x(estado, 7)]).toEqual([30, 0, 0]);
    expect(estado.memoria.paginas[0]?.[0]).toBe(0);
    expect(quienes(estado, 'retirada')).toEqual([1]);
    expect(quienes(estado, 'detenida')).toEqual([2]);
    expect(quienes(estado, 'tirada-por-fallo')).toEqual([3, 4]);
    expect(estado.cuentas).toMatchObject({ retiradas: 1, tiradas: 2 });
    expect(estado.pc).toBeNull();
  });

  it('un salto a una dirección torcida también se para', () => {
    const estado = correr(['li t0, 2', 'jr t0', 'nop']);
    expect(estado.parada).toMatchObject({ causa: 'salto-desalineado', direccion: 2 });
  });

  it('un salto adonde no hay código se nota cuando ya no queda nada dentro', () => {
    const estado = correr(['li t0, 1', 'jr zero']);
    expect(estado.parada).toEqual({ causa: 'fuera-del-codigo', pc: 0, direccion: 0 });
    expect(estado.cuentas.retiradas).toBe(2);
  });

  it('un programa vacío ya ha terminado', () => {
    expect(motorDeNucleo.iniciar(configurar('')).parada?.causa).toBe('fin');
  });
});

describe('los atascos', () => {
  const larga = ['div t0, a0, a1', 'add t1, t0, t0'];
  const con = (cuerpo: readonly string[], cambios: Partial<ConfiguracionDeNucleo>): EstadoDeNucleo =>
    correr([...larga, ...cuerpo], { registros: [...DIVIDENDO, ...S0], ...cambios });
  const repetir = (cuantas: number, instruccion: string): readonly string[] =>
    Array.from({ length: cuantas }, () => instruccion);

  it('cada cosa que se llena se cuenta por su nombre', () => {
    expect(con(repetir(6, 'nop'), { bufer: 4 }).cuentas).toMatchObject({ masEnVuelo: 4 });
    expect(con(repetir(6, 'nop'), { bufer: 4 }).cuentas.atascos.bufer).toBeGreaterThan(5);
    const esperan = con(repetir(4, 'add t2, t0, t0'), { estaciones: { x: 2, f: 1 } });
    expect(esperan.cuentas.atascos.estaciones).toBeGreaterThan(5);
    expect(con(repetir(3, 'lw t2, 0(s0)'), { cargas: 2 }).cuentas.atascos.cargas).toBeGreaterThan(5);
    const guardan = con(repetir(3, 'sw t2, 0(s0)'), { almacenamientos: 2 });
    expect(guardan.cuentas.atascos.almacenamientos).toBeGreaterThan(5);
    const flotantes = con(repetir(3, 'fadd.s fa0, fa0, ft0'), { fisicos: { x: 44, f: 34 } });
    expect(flotantes.cuentas.atascos.fisicos).toBeGreaterThan(5);
  });

  it('las estaciones de coma flotante son otras', () => {
    const soloEnteras = con(repetir(3, 'add t2, t0, t0'), { estaciones: { x: 6, f: 1 } });
    expect(soloEnteras.cuentas.atascos.estaciones).toBe(0);
    const cadena = correr(repetir(6, 'fadd.s fa0, fa0, ft0'), { estaciones: { x: 6, f: 2 } });
    expect(cadena.cuentas.atascos.estaciones).toBeGreaterThan(0);
  });
});

describe('la búsqueda', () => {
  it('se para detrás de un salto que se toma y no pasa de lo que cabe en la entrada', () => {
    const salta = avanzar(configurar(['j fin', 'nop', 'fin:', 'nop', 'nop']), 1);
    expect(salta.enVuelo.map(({ indice }) => indice)).toEqual([0]);
    const nops = Array.from({ length: 80 }, () => 'nop');
    const zen4 = configurar(nops, NUCLEO_ZEN4);
    expect(avanzar(zen4, 1).enVuelo).toHaveLength(9);
    expect(avanzar(zen4, 9).enVuelo).toHaveLength(72);
    expect(avanzar(zen4, 12).enVuelo.every(({ fase }) => fase === 'buscada')).toBe(true);
    expect(avanzar(zen4, 13).enVuelo.filter(({ fase }) => fase === 'esperando')).toHaveLength(6);
  });

  it('guarda las últimas 64 que han salido', () => {
    const nops = correr(Array.from({ length: 80 }, () => 'nop'));
    expect(nops.salidas).toHaveLength(64);
    expect(nops.salidas.at(-1)?.id).toBe(80);
  });
});

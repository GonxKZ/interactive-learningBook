import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { avanzar, configurar, correr } from './_pruebas/cuadro.ts';
import { CACHE_PEQUENA, NUCLEO_ZEN4 } from './configuraciones.ts';
import { motorDeNucleo } from './motor.ts';
import { examinar, raices } from './piezas.ts';
import type { ConfiguracionDeNucleo, EstadoDeNucleo, SucesoDeNucleo } from './tipos.ts';

const { iniciar, reducir, narrar, siguiente, describir } = motorDeNucleo;
const REGISTROS = [
  { banco: 'x', numero: 8, valor: 0x2000 },
  { banco: 'x', numero: 10, valor: 60 },
  { banco: 'x', numero: 11, valor: 2 },
] as const;
const DIVIDIR = configurar(['div t0, a0, a1', 'add t1, t0, a1', 'addi t2, a0, 1', 'sw t2, 0(s0)'], {
  registros: REGISTROS,
  datos: [21],
});

const pasoDe = (configuracion: ConfiguracionDeNucleo, ciclo: number): readonly SucesoDeNucleo[] =>
  reducir(avanzar(configuracion, ciclo - 1), { tipo: 'ciclo' }).sucesos;
const cuenta = (configuracion: ConfiguracionDeNucleo, ciclo: number): readonly string[] =>
  pasoDe(configuracion, ciclo).map((suceso) => narrar(suceso).texto);
const senala = (
  configuracion: ConfiguracionDeNucleo,
  ciclo: number,
): readonly (readonly [string, readonly string[]])[] =>
  pasoDe(configuracion, ciclo).map(({ tipo, piezas }) => [tipo, piezas]);

function ver(estado: EstadoDeNucleo, id: string): PiezaViva {
  const pieza = examinar(estado, id);
  if (pieza === null) throw new Error(`No existe la pieza ${id}`);
  return pieza;
}
const lazos = ({ relaciones }: PiezaViva): readonly string[] =>
  relaciones.map(({ tipo, hacia, explicacion }) => `${tipo} ${hacia}: ${explicacion}`);

describe('lo que se cuenta de cada ciclo', () => {
  it('entrar, renombrarse, empezar, terminar y retirarse', () => {
    expect(cuenta(DIVIDIR, 1)).toEqual([
      'Ciclo 1. Entran `div t0, a0, a1` y `add t1, t0, a1` y hay 2 instrucciones dentro.',
    ]);
    expect(cuenta(DIVIDIR, 2)).toEqual([
      'Ciclo 2. Entran `addi t2, a0, 1` y `sw t2, 0(s0)` y hay 4 instrucciones dentro.',
      '`div t0, a0, a1` leerá `a0` de p10 y `a1` de p11 y escribirá en p32, que desde ahora es `t0`.',
      '`add t1, t0, a1` leerá `t0` de p32 y `a1` de p11 y escribirá en p33, que desde ahora es `t1`.',
    ]);
    expect(cuenta(DIVIDIR, 3)).toEqual([
      'Ciclo 3. Hay 4 instrucciones dentro.',
      '`div t0, a0, a1` tiene todos sus datos y empieza en «Entero A».',
      '`addi t2, a0, 1` leerá `a0` de p10 y escribirá en p34, que desde ahora es `t2`.',
      '`sw t2, 0(s0)` leerá `s0` de p8 y `t2` de p34.',
    ]);
    expect(cuenta(DIVIDIR, 4)).toEqual([
      'Ciclo 4. Hay 4 instrucciones dentro.',
      '`addi t2, a0, 1` tiene todos sus datos y empieza en «Entero B». Adelanta a `add t1, t0, a1`, que es más vieja y sigue esperando.',
    ]);
    expect(cuenta(DIVIDIR, 5)).toEqual([
      'Ciclo 5. Hay 4 instrucciones dentro.',
      '`addi t2, a0, 1` termina y deja su resultado en p34. Era lo único que le faltaba a `sw t2, 0(s0)`. No se puede retirar hasta que termine `div t0, a0, a1`.',
      '`sw t2, 0(s0)` tiene todos sus datos y empieza en «Memoria». Adelanta a `add t1, t0, a1`, que es más vieja y sigue esperando.',
    ]);
    expect(cuenta(DIVIDIR, 6)[1]).toBe(
      '`sw t2, 0(s0)` termina. No se puede retirar hasta que termine `div t0, a0, a1`.',
    );
    expect(cuenta(DIVIDIR, 16)).toEqual([
      'Ciclo 16. Hay 3 instrucciones dentro.',
      '`div t0, a0, a1` se retira. Lo que ha hecho ya es definitivo.',
      '`add t1, t0, a1` termina y deja su resultado en p33.',
    ]);
    expect(cuenta(DIVIDIR, 18)).toEqual([
      'Ciclo 18. Ya no queda ninguna dentro.',
      '`sw t2, 0(s0)` se retira. Lo que ha hecho ya es definitivo.',
      '`sw t2, 0(s0)` escribe por fin 61 en la dirección 0x2000. Hasta retirarse lo guardaba en la cola.',
      'El programa ha terminado. Ha tardado 18 ciclos.',
    ]);
  });

  it('cada suceso señala las piezas que cambia, y ninguna más', () => {
    expect(senala(DIVIDIR, 1)).toEqual([['ciclo', ['frente', 'cuentas']]]);
    expect(senala(DIVIDIR, 2)).toEqual([
      ['ciclo', ['frente', 'cuentas']],
      ['renombra', ['inst-1', 'mapa-x-5', 'fis-x-32']],
      ['renombra', ['inst-2', 'mapa-x-6', 'fis-x-33']],
    ]);
    expect(senala(DIVIDIR, 5)).toEqual([
      ['ciclo', ['cuentas']],
      ['termina', ['inst-3', 'fis-x-34', 'inst-4']],
      ['empieza', ['estaciones', 'puerto-2', 'inst-4']],
    ]);
    expect(senala(DIVIDIR, 16).slice(0, 2)).toEqual([
      ['ciclo', ['cuentas']],
      ['retirada', ['bufer', 'inst-1', 'fis-x-5']],
    ]);
    expect(senala(DIVIDIR, 18).slice(1)).toEqual([
      ['retirada', ['bufer', 'inst-4']],
      ['escritura', ['cola', 'mem-2000']],
      ['parada', ['bufer']],
    ]);
  });

  it('un mismo registro para las dos entradas se dice una vez, y sin registros también se dice algo', () => {
    expect(cuenta(configurar(['add t0, a0, a0', 'j fin', 'fin:']), 2).slice(1)).toEqual([
      '`add t0, a0, a0` leerá `a0` de p10 y escribirá en p32, que desde ahora es `t0`.',
      '`j fin` no usa ningún registro.',
    ]);
    expect(cuenta(configurar('fadd.s fa0, ft1, ft2'), 2)[1]).toBe(
      '`fadd.s fa0, ft1, ft2` leerá `ft1` de pf1 y `ft2` de pf2 y escribirá en pf32, que desde ahora es `fa0`.',
    );
  });

  it('muchas a la vez se cuentan juntas', () => {
    const cuerpo = ['li t0, 1', 'li t1, 1', 'li t2, 1', 'li t3, 1', 'add t4, t0, t0', 'nop'];
    const zen4 = configurar(cuerpo, NUCLEO_ZEN4);
    expect(cuenta(zen4, 13)[1]).toBe('Se renombran 6 instrucciones, y todas encuentran sitio.');
    expect(cuenta(zen4, 14)[1]).toBe('Empiezan `li t0, 1`, `li t1, 1` y 2 más, cada una en su puerto.');
    expect(cuenta(zen4, 15).slice(1)).toEqual([
      'Terminan 4 instrucciones y a 1 de las que esperaban ya no les falta ningún dato.',
      '`add t4, t0, t0` tiene todos sus datos y empieza en «ALU3».',
      '`nop` tiene todos sus datos y empieza en «ALU2».',
    ]);
    expect(cuenta(zen4, 16)[1]).toBe('Se retiran `li t0, 1`, `li t1, 1` y 2 más, en el orden del programa.');
    const adelantan = configurar(['div t0, a0, a1', 'nop', 'add t1, t0, t0', 'nop', 'nop'], NUCLEO_ZEN4);
    expect(cuenta(adelantan, 14)[1]).toBe(
      'Empiezan `div t0, a0, a1`, `nop` y 2 más, cada una en su puerto. 2 adelantan a alguna más vieja.',
    );
  });

  it('un fallo de previsión cuenta lo que se tira, lo que vuelve y lo que queda', () => {
    const mal = configurar(['div t0, a0, a1', 'bnez t0, fin', 'lw t1, 256(s0)', 'li t2, 4', 'fin:', 'nop'], {
      registros: REGISTROS,
      prevision: 'no-se-toma',
      cache: CACHE_PEQUENA,
      esperas: [2, 40],
    });
    const contado = cuenta(mal, 16);
    expect(contado).toContain(
      '`bnez t0, fin` salta a 0x1010, y se había apostado por lo contrario. 3 instrucciones que entraron detrás se tiran. `t2` y `t1` vuelven a sus registros de antes. En la caché se queda la línea que habían traído.',
    );
    const suceso = pasoDe(mal, 16).find(({ tipo }) => tipo === 'prevision');
    expect(suceso?.piezas).toEqual(['frente', 'inst-2', 'mapa-x-7', 'mapa-x-6']);
    const sigue = configurar(['li t0, 1', 'beqz t0, -4', 'nop'], { prevision: 'hacia-atras' });
    const todo = Array.from({ length: 8 }, (_, ciclo) => cuenta(sigue, ciclo + 1)).flat();
    expect(todo).toContain(
      '`beqz t0, -4` no salta, y se había apostado por lo contrario. 6 instrucciones que entraron detrás se tiran. `t0` vuelve a su registro de antes.',
    );
  });

  it('un salto que nadie sabía adónde iba', () => {
    const indirecto = configurar(['li t0, 0x1010', 'jr t0', 'nop', 'nop'], { prevision: 'no-se-toma' });
    expect(Array.from({ length: 9 }, (_, ciclo) => cuenta(indirecto, ciclo + 1)).flat()).toContain(
      '`jr t0` ya sabe que va a 0x1010. La búsqueda estaba parada esperándolo.',
    );
  });

  it('de dónde sale el dato de una carga', () => {
    const cargas = configurar(['sw a0, 0(s0)', 'lw t0, 0(s0)', 'lw t1, 64(s0)', 'lw t2, 68(s0)'], {
      registros: REGISTROS,
      cache: CACHE_PEQUENA,
      esperas: [2, 40],
    });
    const todo = Array.from({ length: 8 }, (_, ciclo) => cuenta(cargas, ciclo + 1)).flat();
    expect(todo).toContain(
      '`lw t0, 0(s0)` encuentra su dato en la cola: lo ha dejado `sw a0, 0(s0)`, que aún no ha escrito en la memoria.',
    );
    expect(todo).toContain(
      '`lw t1, 64(s0)` no tiene el dato de 0x2040 cerca. Lo trae de la memoria y tarda 40 ciclos.',
    );
    expect(todo).toContain(
      'La línea de 0x2044 ya venía de camino. `lw t2, 68(s0)` no la pide otra vez y espera 39 ciclos.',
    );
  });

  it('de qué nivel sale, si hay varios', () => {
    // Nueve líneas del mismo conjunto en una L1 de ocho vías: la primera se tiene que ir a la L2.
    const nueve = Array.from({ length: 9 }, () => ['lw t1, 0(t0)', 'add t0, t0, a1']).flat();
    const zen4 = configurar(['add t0, s0, zero', ...nueve, 'add t2, t1, s0', 'lw t3, 4(t2)'], {
      ...NUCLEO_ZEN4,
      registros: [
        { banco: 'x', numero: 8, valor: 0x2000 },
        { banco: 'x', numero: 11, valor: 4096 },
      ],
      bytesDeDatos: 65536,
    });
    const fin = reducir(iniciar(zen4), { tipo: 'ejecutar-todo' }).estado;
    const final = reducir(fin, { tipo: 'ejecutar-todo' }).estado;
    expect(final.cuentas.fallosDeCache).toBe(10);
    const empieza = [...final.enVuelo, ...final.salidas].find(
      ({ texto }) => texto === 'lw t3, 4(t2)',
    )?.empieza;
    expect(cuenta(zen4, empieza ?? 0)).toContain(
      '`lw t3, 4(t2)` no tiene el dato de 0x2004 cerca. Lo trae de L2 y tarda 14 ciclos.',
    );
  });

  it('una que falla lo dice, y nadie hace nada hasta que le toca retirarse', () => {
    const rota = configurar(['div t0, a0, a1', 'lw t1, 0(zero)', 'nop'], { registros: REGISTROS });
    expect(cuenta(rota, 5)[1]).toBe(
      '`lw t1, 0(zero)` ha hecho algo que no se puede hacer. El núcleo lo apunta y no lo atiende hasta que le toque retirarse.',
    );
    expect(cuenta(rota, 16).slice(1)).toEqual([
      '`div t0, a0, a1` se retira. Lo que ha hecho ya es definitivo.',
      'La instrucción de 0x1004 lee fuera de la memoria de datos, 0x0, y el programa se detiene. Ha tardado 16 ciclos. 1 instrucción posterior se tira, como si no hubieran entrado.',
    ]);
  });
});

describe('por qué no entra la siguiente', () => {
  const con = (cuerpo: string, cambios: Partial<ConfiguracionDeNucleo>): readonly string[] => {
    const nucleo = configurar(
      ['div t0, a0, a1', 'add t1, t0, t0', ...Array.from({ length: 6 }, () => cuerpo)],
      {
        registros: REGISTROS,
        ...cambios,
      },
    );
    return Array.from({ length: 14 }, (_, ciclo) => cuenta(nucleo, ciclo + 1))
      .flat()
      .filter((texto) => texto.includes('no entra'));
  };

  it('se dice una vez por cada instrucción que se queda fuera, con lo que está lleno', () => {
    expect(con('nop', { bufer: 4 })).toEqual([
      '`nop` no entra: el búfer de reordenación tiene ocupados sus 4 sitios, y la más vieja, `div t0, a0, a1`, no se ha podido retirar.',
    ]);
    expect(con('add t2, t0, t0', { estaciones: { x: 3, f: 1 } })).toEqual([
      '`add t2, t0, t0` no entra: las 3 estaciones de reserva de enteros y memoria están llenas de instrucciones que esperan sus datos.',
    ]);
    expect(con('lw t2, 0(s0)', { cargas: 1 })).toEqual([
      '`lw t2, 0(s0)` no entra: en la cola no caben más de 1 carga.',
    ]);
    expect(con('sw t2, 0(s0)', { almacenamientos: 2 })).toEqual([
      '`sw t2, 0(s0)` no entra: en la cola no caben más de 2 almacenamientos.',
    ]);
    expect(con('fadd.s fa0, ft0, ft0', { fisicos: { x: 44, f: 34 } })).toEqual([
      '`fadd.s fa0, ft0, ft0` no entra: de los 34 registros físicos de coma flotante no queda ninguno libre.',
    ]);
    expect(con('li t0, 5', { renombrado: false })).toContain(
      '`li t0, 5` no entra: sin renombrado un registro no puede tener dos valores a la vez, y una más vieja todavía tiene que escribirlo o leerlo.',
    );
  });
});

describe('las acciones', () => {
  it('se describen antes de hacerlas', () => {
    const estado = avanzar(DIVIDIR, 3);
    const acciones = ['ciclo', 'hasta-que-pase-algo', 'retirar-una', 'ejecutar-todo'] as const;
    expect(acciones.map((tipo) => describir({ tipo }, estado))).toEqual([
      'Pasa el ciclo 4',
      'Sigue hasta el próximo ciclo en el que ocurra algo',
      'Sigue hasta que se retire una instrucción',
      'Sigue hasta el final del programa',
    ]);
  });

  it('seguir hasta que pase algo salta los ciclos en que solo se espera', () => {
    const { estado, sucesos } = reducir(avanzar(DIVIDIR, 6), { tipo: 'hasta-que-pase-algo' });
    expect(estado.ciclo).toBe(15);
    expect(sucesos.map((suceso) => narrar(suceso).texto)[0]).toBe(
      'Han pasado 8 ciclos sin que cambiara nada. Ciclo 15. Hay 4 instrucciones dentro.',
    );
    const casi = reducir(avanzar(DIVIDIR, 13), { tipo: 'hasta-que-pase-algo' });
    expect(casi.sucesos[0]).toMatchObject({ esperados: 1, ciclo: 15 });
    expect(narrar(casi.sucesos[0] ?? { tipo: 'ya-termino', ciclo: 0, piezas: [] }).texto).toMatch(
      /^Ha pasado un ciclo sin que cambiara nada\./u,
    );
  });

  it('retirar una y ejecutar todo cuentan lo suyo de una vez', () => {
    const una = reducir(avanzar(DIVIDIR, 3), { tipo: 'retirar-una' });
    expect(una.sucesos).toEqual([
      {
        tipo: 'lote',
        ciclos: 13,
        ciclo: 16,
        retiradas: 1,
        parada: null,
        piezas: ['bufer', 'cuentas', 'salida'],
      },
    ]);
    expect(una.sucesos.map((suceso) => narrar(suceso).texto)).toEqual([
      'Pasan 13 ciclos, hasta el 16, y se retira 1 instrucción.',
    ]);
    const todo = reducir(una.estado, { tipo: 'ejecutar-todo' });
    expect(todo.estado.parada?.causa).toBe('fin');
    expect(todo.sucesos.map((suceso) => narrar(suceso).texto)).toEqual([
      'Pasan 2 ciclos, hasta el 18, y se retiran 3 instrucciones. El programa ha terminado.',
    ]);
  });

  it('un bucle que no acaba no deja colgado el lote', () => {
    const vueltas = configurar(['bucle:', 'j bucle']);
    expect(reducir(iniciar(vueltas), { tipo: 'ejecutar-todo' }).estado.ciclo).toBe(400);
  });

  it('con el programa terminado o mal escrito no pasa nada y se dice por qué', () => {
    const fin = correr(DIVIDIR.programa, DIVIDIR);
    expect(siguiente(fin)).toBeNull();
    const otra = reducir(fin, { tipo: 'ciclo' });
    expect(otra.estado).toBe(fin);
    expect(otra.sucesos.map((suceso) => narrar(suceso))).toEqual([
      {
        texto: 'El programa ya se había detenido en el ciclo 18. Cambia algo o vuelve al principio.',
        piezas: [],
      },
    ]);
    const mal = iniciar(configurar('suma t0, t1'));
    expect(siguiente(mal)).toBeNull();
    const [suceso] = reducir(mal, { tipo: 'ciclo' }).sucesos;
    expect(suceso).toMatchObject({ tipo: 'con-errores', linea: 1, piezas: [] });
    expect(suceso === undefined ? '' : narrar(suceso).texto).toMatch(
      /^No se puede ejecutar\. En la línea 1: /u,
    );
    expect(siguiente({ ...iniciar(configurar('nop')), errores: mal.errores })).toBeNull();
  });

  it('la siguiente es un ciclo, o los que hagan falta si así se pide', () => {
    expect(siguiente(iniciar({ ...DIVIDIR, saltarEsperas: false }))).toEqual({ tipo: 'ciclo' });
    expect(siguiente(iniciar({ ...DIVIDIR, saltarEsperas: true }))).toEqual({ tipo: 'hasta-que-pase-algo' });
  });
});

describe('las piezas', () => {
  const ENTERO = configurar(DIVIDIR.programa, { ...DIVIDIR, cache: CACHE_PEQUENA, esperas: [2, 40] });

  it('las de primer nivel siguen el camino de una instrucción, y la caché solo está si la hay', () => {
    expect(raices(iniciar(ENTERO))).toEqual([
      'frente',
      'mapa',
      'fisicos',
      'estaciones',
      'puertos',
      'bufer',
      'cola',
      'cache',
      'memoria',
      'cuentas',
      'salida',
    ]);
    expect(raices(iniciar(DIVIDIR))).not.toContain('cache');
    expect(examinar(iniciar(DIVIDIR), 'cache')).toBeNull();
  });

  it('una instrucción cambia de sitio y conserva el nombre', () => {
    const donde = [2, 4, 5, 17].map((ciclo) => {
      const { padre, valor } = ver(avanzar(DIVIDIR, ciclo), 'inst-3');
      return [ciclo, padre, valor];
    });
    expect(donde).toEqual([
      [2, 'frente', 'Buscada en el ciclo 2'],
      [4, 'puerto-1', 'En marcha hasta el ciclo 4'],
      [5, 'rob-3', 'Terminada, sin retirar'],
      [17, 'salida', 'Retirada en el ciclo 17'],
    ]);
  });

  it('la entrada dice por dónde va la búsqueda y qué la detiene', () => {
    expect(ver(iniciar(DIVIDIR), 'frente')).toMatchObject({
      valor: '0 de 2 instrucciones',
      explicacion:
        'Aquí las instrucciones llegan en el orden del programa, hasta 2 por ciclo. La siguiente que se busca está en 0x1000.',
      partes: [],
      relaciones: [],
    });
    const parado = configurar(['jr a0', 'nop'], { prevision: 'no-se-toma', registros: REGISTROS });
    expect(ver(avanzar(parado, 1), 'frente').explicacion).toContain(
      'La búsqueda está parada hasta que un salto diga adónde va.',
    );
    expect(ver(avanzar(parado, 50), 'frente').explicacion).toContain('Ya no busca nada.');
    const lleno = configurar(['div t0, a0, a1', 'nop', 'nop', 'nop'], { bufer: 2, registros: REGISTROS });
    expect(lazos(ver(avanzar(lleno, 3), 'frente'))).toEqual([
      'espera bufer: La primera no puede pasar: el búfer de reordenación tiene ocupados sus 2 sitios, y la más vieja, `div t0, a0, a1`, no se ha podido retirar.',
    ]);
    const sinEstacion = configurar(['div t0, a0, a1', 'add t1, t0, t0', 'add t1, t0, t0', 'add t1, t0, t0'], {
      estaciones: { x: 2, f: 1 },
      registros: REGISTROS,
    });
    expect(ver(avanzar(sinEstacion, 4), 'frente').relaciones[0]?.hacia).toBe('estaciones');
    const llena = (cuerpo: string, cambios: Partial<ConfiguracionDeNucleo>): string | undefined => {
      const nucleo = configurar(['div t0, a0, a1', cuerpo, cuerpo, cuerpo, cuerpo], {
        registros: REGISTROS,
        ...cambios,
      });
      return ver(avanzar(nucleo, 5), 'frente').relaciones[0]?.hacia;
    };
    expect(llena('lw t1, 0(s0)', { cargas: 1 })).toBe('cola');
    expect(llena('sw t0, 0(s0)', { almacenamientos: 1 })).toBe('cola');
    expect(llena('li t1, 1', { fisicos: { x: 34, f: 34 } })).toBe('fisicos');
    expect(llena('li t0, 1', { renombrado: false })).toBe('fisicos');
  });

  it('un nombre apunta a su registro, y recuerda el que vería el programa', () => {
    const estado = avanzar(DIVIDIR, 4);
    expect(ver(estado, 'mapa')).toMatchObject({ valor: '6 nombres', termino: 'renombrado-de-registros' });
    expect(ver(estado, 'mapa-x-5')).toMatchObject({
      padre: 'mapa',
      nombre: 'Nombre t0',
      valor: 'p32',
      explicacion:
        'Quien lea `t0` a partir de ahora leerá p32. Para el programa, contando solo lo retirado, `t0` sigue siendo p5.',
    });
    expect(lazos(ver(estado, 'mapa-x-5'))).toEqual(['apunta fis-x-32: `t0` es ahora p32.']);
    expect(ver(estado, 'mapa-x-10').explicacion).toBe(
      'Quien lea `a0` a partir de ahora leerá p10. Ninguna de las que ya se han renombrado lo cambia.',
    );
    expect(ver(avanzar(configurar('nop', { renombrado: false }), 1), 'mapa').explicacion).toContain(
      'un nombre solo puede tener un valor pendiente',
    );
  });

  it('un registro físico dice de quién es, quién lo escribirá y cuántas lo esperan', () => {
    const estado = avanzar(DIVIDIR, 4);
    expect(ver(estado, 'fis-x-32')).toMatchObject({
      padre: 'fisicos',
      nombre: 'Registro p32',
      valor: 'Sin calcular',
      explicacion:
        'Es `t0` para las instrucciones que entren a partir de ahora. 1 instrucción lo tiene que leer.',
    });
    expect(lazos(ver(estado, 'fis-x-32'))).toEqual([
      'espera inst-1: `div t0, a0, a1` lo escribirá si llega a terminar.',
    ]);
    expect(ver(estado, 'fis-x-5')).toMatchObject({
      valor: '0',
      explicacion: 'Fue `t0` y ya no lo es, pero se conserva: todavía puede hacer falta para volver atrás.',
      relaciones: [],
    });
    expect(ver(avanzar(DIVIDIR, 15), 'fis-x-32')).toMatchObject({ valor: '30', relaciones: [] });
    expect(ver(estado, 'libres-x')).toMatchObject({
      nombre: 'Los enteros libres',
      valor: '9 registros',
    });
    expect(ver(estado, 'libres-x').explicacion).toContain('El próximo que se dará es p35.');
    expect(examinar(estado, 'libres-f')).toBeNull();
    expect(examinar(estado, 'fis-x-40')).toBeNull();
    expect(ver(estado, 'fisicos').partes).toEqual([
      'fis-x-5',
      'fis-x-6',
      'fis-x-7',
      'fis-x-8',
      'fis-x-10',
      'fis-x-11',
      'fis-x-32',
      'fis-x-33',
      'fis-x-34',
      'libres-x',
    ]);
    const flotante = avanzar(
      configurar('fadd.s fa0, ft1, ft1', { registros: [{ banco: 'f', numero: 1, valor: 0x3f800000 }] }),
      6,
    );
    expect(ver(flotante, 'fis-f-32').valor).toBe('2 (0x40000000)');
    expect(ver(flotante, 'libres-f').nombre).toBe('Los de coma flotante libres');
    const sinLibres = avanzar(configurar(['li t0, 1', 'li t1, 1'], { fisicos: { x: 33, f: 33 } }), 2);
    expect(ver(sinLibres, 'libres-x').explicacion).toMatch(/^No queda ninguno\./u);
  });

  it('sus operandos y su destino', () => {
    const estado = avanzar(DIVIDIR, 4);
    expect(ver(estado, 'inst-2').partes).toEqual(['inst-2/a', 'inst-2/b', 'inst-2/destino']);
    expect(ver(estado, 'inst-2/a')).toMatchObject({
      nombre: 'Operando t0 de la instrucción 2',
      valor: 'p32, sin calcular',
      explicacion:
        'Cuando se renombró, `t0` era p32. Aunque después el nombre pase a otro registro, esta instrucción leerá p32.',
    });
    expect(ver(estado, 'inst-2/b').valor).toBe('p11 = 2');
    expect(lazos(ver(estado, 'inst-2/b'))).toEqual(['necesita fis-x-11: De ahí saca el valor de `a1`.']);
    expect(ver(estado, 'inst-2/destino')).toMatchObject({
      valor: 'p33 para `t1`',
      explicacion:
        '`add t1, t0, a1` escribe en p33. Antes de ella `t1` era p6, que se guarda por si hay que volver atrás y se libera cuando se retire.',
    });
    expect(lazos(ver(estado, 'inst-2/destino'))).toEqual([
      'controla fis-x-33: Es la única que escribe en él.',
    ]);
    expect(examinar(estado, 'inst-4/destino')).toBeNull();
    expect(examinar(estado, 'inst-9/a')).toBeNull();
  });

  it('una que espera dice a qué', () => {
    expect(ver(avanzar(DIVIDIR, 4), 'inst-2')).toMatchObject({ padre: 'estaciones', valor: 'Le falta `t0`' });
    expect(lazos(ver(avanzar(DIVIDIR, 4), 'inst-2'))).toEqual([
      'espera inst-1: Necesita `t0`, que `div t0, a0, a1` dejará en p32.',
    ]);
    expect(ver(avanzar(DIVIDIR, 3), 'inst-4').valor).toBe('Le falta `t2`');
    const dos = configurar(['div t0, a0, a1', 'mul t1, a0, a1', 'add t2, t0, t1'], { registros: REGISTROS });
    expect(ver(avanzar(dos, 3), 'inst-3').valor).toBe('Le faltan `t0` y `t1`');
    expect(ver(avanzar(dos, 3), 'inst-3').relaciones).toHaveLength(2);
    const recien = avanzar(configurar(['nop', 'nop']), 2);
    expect(ver(recien, 'inst-1')).toMatchObject({ valor: 'Acaba de llegar', relaciones: [] });
    const cola = configurar(['fadd.s fa0, ft0, ft0', 'fadd.s fa1, ft0, ft0']);
    expect(ver(avanzar(cola, 3), 'inst-2').valor).toBe('Tiene sus datos y espera un puerto');
    const enFila = configurar(['div t0, a0, a1', 'add t1, t0, t0', 'li t2, 1'], {
      enOrden: true,
      registros: REGISTROS,
    });
    expect(ver(avanzar(enFila, 5), 'inst-3').valor).toBe('Tiene sus datos y espera su turno');
    expect(lazos(ver(avanzar(enFila, 5), 'inst-3'))).toEqual([
      'espera inst-2: En este núcleo nadie empieza antes que una más vieja, y `add t1, t0, t0` no ha empezado.',
    ]);
  });

  it('una carga que espera a un almacenamiento dice por qué', () => {
    const sinSaber = configurar(['div t0, a0, a1', 'sw a0, 0(t0)', 'lw t1, 0(s0)'], { registros: REGISTROS });
    const [lazo] = lazos(ver(avanzar(sinSaber, 5), 'inst-3'));
    expect(ver(avanzar(sinSaber, 5), 'inst-3').valor).toBe('Espera a un almacenamiento');
    expect(lazo).toBe(
      'espera inst-2: `sw a0, 0(t0)` aún no ha calculado dónde va a escribir, y podría ser justo aquí.',
    );
    const unTrozo = configurar(['sb a0, 0(s0)', 'lw t1, 0(s0)'], { registros: REGISTROS });
    expect(lazos(ver(avanzar(unTrozo, 4), 'inst-2'))).toEqual([
      'espera inst-1: `sb a0, 0(s0)` va a escribir solo una parte de lo que se quiere leer. Hay que esperar a que esté en la memoria.',
    ]);
  });

  it('las estaciones, los puertos y el búfer dicen cuánto tienen dentro', () => {
    const estado = avanzar(DIVIDIR, 5);
    expect(ver(estado, 'estaciones')).toMatchObject({ valor: '1 de 10', partes: ['inst-2'] });
    expect(ver(estado, 'estaciones').cifras?.map(({ valor }) => valor)).toEqual(['6', '4']);
    expect(ver(avanzar({ ...DIVIDIR, enOrden: true }, 5), 'estaciones').explicacion).toContain(
      'solo puede empezar la más vieja',
    );
    expect(ver(estado, 'puertos')).toMatchObject({
      valor: '2 en marcha',
      partes: ['puerto-0', 'puerto-1', 'puerto-2', 'puerto-3'],
    });
    expect(ver(estado, 'puerto-0')).toMatchObject({
      nombre: 'Puerto Entero A',
      valor: '1 instrucción en marcha',
      explicacion:
        'Hace sumas y comparaciones (1 ciclo), desplazamientos (1 ciclo), divisiones (12 ciclos), saltos condicionales (1 ciclo), saltos (1 ciclo). No admite más divisiones hasta el ciclo 15.',
      partes: ['inst-1'],
    });
    expect(ver(estado, 'puerto-1')).toMatchObject({ valor: 'Libre', partes: [] });
    expect(ver(estado, 'puerto-2').explicacion).toBe('Hace cargas (2 ciclos), almacenamientos (1 ciclo).');
    expect(examinar(estado, 'puerto-4')).toBeNull();
    expect(ver(estado, 'bufer')).toMatchObject({
      valor: '4 de 12',
      partes: ['rob-1', 'rob-2', 'rob-3', 'rob-4'],
    });
    expect(ver(estado, 'bufer').explicacion).toContain('La primera en salir será `div t0, a0, a1`');
    expect(ver(iniciar(DIVIDIR), 'bufer').explicacion).toContain('Ahora está vacío.');
  });

  it('un sitio del búfer dice cuántas tiene delante y a quién espera para salir', () => {
    const estado = avanzar(DIVIDIR, 5);
    expect(ver(estado, 'rob-1')).toMatchObject({
      valor: 'En marcha',
      explicacion: '`div t0, a0, a1` es la más vieja. Hasta que termine no se retira nadie.',
      partes: [],
    });
    expect(lazos(ver(estado, 'rob-1'))).toEqual(['describe inst-1: Le guarda el turno.']);
    expect(ver(estado, 'rob-2').valor).toBe('Esperando');
    expect(ver(estado, 'rob-3')).toMatchObject({
      valor: 'Terminada',
      explicacion: '`addi t2, a0, 1` tiene 2 instrucciones delante.',
      partes: ['inst-3'],
    });
    expect(lazos(ver(estado, 'rob-3'))).toEqual([
      'espera rob-1: No se puede retirar antes que `div t0, a0, a1`.',
    ]);
    expect(ver(avanzar(DIVIDIR, 15), 'rob-1')).toMatchObject({
      explicacion: '`div t0, a0, a1` es la más vieja. Se retirará en el próximo ciclo.',
      relaciones: [],
    });
    expect(examinar(avanzar(DIVIDIR, 1), 'rob-1')).toBeNull();
    expect(examinar(estado, 'rob-1/a')).toBeNull();
  });

  it('la cola guarda direcciones y valores, y dice de dónde ha salido un dato', () => {
    expect(ver(avanzar(DIVIDIR, 4), 'cola-4')).toMatchObject({
      padre: 'cola',
      nombre: 'Almacenamiento de la instrucción 4',
      valor: 'Sin dirección',
      explicacion:
        '`sw t2, 0(s0)` aún no ha calculado su dirección. Las cargas que vienen detrás tienen que esperar a que lo haga.',
    });
    expect(ver(avanzar(DIVIDIR, 6), 'cola-4')).toMatchObject({ valor: 'Escribirá 61 en 0x2000' });
    expect(ver(avanzar(DIVIDIR, 6), 'cola')).toMatchObject({
      valor: '0 cargas y 1 almacenamiento',
      partes: ['cola-4'],
    });
    expect(ver(avanzar(DIVIDIR, 6), 'cola').cifras?.map(({ valor }) => valor)).toEqual(['4', '4']);
    const dado = avanzar(
      configurar(['div t0, a0, a1', 'sw a0, 0(s0)', 'lw t1, 0(s0)', 'lw t2, 0(t0)'], {
        registros: REGISTROS,
      }),
      8,
    );
    expect(ver(dado, 'cola-3')).toMatchObject({
      nombre: 'Carga de la instrucción 3',
      valor: 'Lee 0x2000',
      explicacion: '`lw t1, 0(s0)` ya ha pedido su dato.',
    });
    expect(lazos(ver(dado, 'cola-3'))).toEqual([
      'describe inst-3: Guarda su dirección y su dato.',
      'copia cola-2: Su dato ha salido de este almacenamiento, sin pasar por la memoria.',
    ]);
    expect(ver(dado, 'cola-4').explicacion).toBe('`lw t2, 0(t0)` aún no ha calculado su dirección.');
    expect(examinar(dado, 'cola-1')).toBeNull();
  });

  it('una línea de la caché cuenta si está de camino y si la trajo una instrucción tirada', () => {
    const tira = configurar(['div t0, a0, a1', 'bnez t0, fin', 'lw t1, 256(s0)', 'fin:', 'nop'], {
      registros: REGISTROS,
      prevision: 'no-se-toma',
      cache: CACHE_PEQUENA,
      esperas: [2, 40],
    });
    const vacia = ver(iniciar(tira), 'cache');
    expect(vacia).toMatchObject({ valor: '0 líneas en L1', partes: [] });
    const deCamino = avanzar(tira, 6);
    expect(ver(deCamino, 'cache')).toMatchObject({ valor: '1 línea en L1', partes: ['linea-84'] });
    expect(ver(deCamino, 'linea-84')).toMatchObject({
      padre: 'cache',
      nombre: 'Línea de 0x2100',
      valor: 'De camino, llega en el ciclo 43',
      explicacion: 'Tiene los bytes de 0x2100 a 0x213f.',
    });
    const fin = { ...correr(tira.programa, tira), ciclo: 60 };
    expect(ver(fin, 'linea-84').valor).toBe('La trajo una instrucción tirada');
    expect(ver(fin, 'linea-84').explicacion).toContain('En los registros no queda nada de ella, y aquí sí');
    expect(ver({ ...fin, huellas: [] }, 'linea-84').valor).toBe('Guardada');
    expect(examinar(fin, 'linea-80')).toBeNull();
  });

  it('la memoria enseña las palabras que se tocan', () => {
    expect(ver(avanzar(DIVIDIR, 4), 'memoria')).toMatchObject({
      valor: '4096 bytes desde 0x2000',
      partes: ['mem-2000'],
    });
    const fin = correr(['sw a0, 4(s0)', 'lw t1, 8(s0)'], { registros: REGISTROS });
    expect(ver(fin, 'memoria').partes).toEqual(['mem-2004', 'mem-2008']);
    expect(ver(fin, 'mem-2004')).toMatchObject({
      nombre: 'Palabra 0x2004',
      valor: '60',
      explicacion: 'Cuatro bytes desde la dirección 0x2004. En hexadecimal, 0x3c.',
    });
    expect(examinar(fin, 'mem-2000')).toBeNull();
  });

  it('las cuentas dicen cuántas por ciclo', () => {
    expect(ver(iniciar(DIVIDIR), 'cuentas').valor).toBe('Sin empezar');
    const fin = correr(DIVIDIR.programa, DIVIDIR);
    expect(ver(fin, 'cuentas')).toMatchObject({
      valor: '4 instrucciones en 18 ciclos: 0,22 por ciclo',
      explicacion:
        'Este núcleo puede renombrar hasta 2 por ciclo. Lo que falta para llegar se ha perdido esperando.',
    });
    expect(ver(fin, 'cuentas').cifras?.map(({ nombre, valor }) => [nombre, valor])).toEqual([
      ['Instrucciones retiradas', '4'],
      ['Las que han empezado antes que otra más vieja', '2'],
      ['El búfer de reordenación más lleno', '4'],
      ['Saltos mal previstos', '0'],
      ['Instrucciones tiradas', '0'],
      ['Cargas servidas desde la cola', '0'],
      ['Cargas que no estaban en la caché', '0'],
    ]);
  });

  it('las que han salido cuentan su vida entera', () => {
    const fin = correr(['div t0, a0, a1', 'lw t1, 0(zero)', 'nop'], { registros: REGISTROS });
    expect(ver(fin, 'salida')).toMatchObject({
      valor: '3 instrucciones',
      partes: ['inst-1', 'inst-2', 'inst-3'],
    });
    expect(ver(fin, 'inst-1')).toMatchObject({
      padre: 'salida',
      valor: 'Retirada en el ciclo 16',
      explicacion:
        'Se buscó en el ciclo 1, se renombró en el 2, se ejecutó del 3 al 14 y se retiró en el 16.',
    });
    expect(ver(fin, 'inst-2')).toMatchObject({
      valor: 'Detenida en el ciclo 16',
      explicacion:
        'Se buscó en el ciclo 1, se renombró en el 2, se ejecutó del 3 al 4 y en el 16, al ir a retirarse, detuvo el programa.',
    });
    expect(ver(fin, 'inst-3').explicacion).toBe(
      'Se buscó en el ciclo 2, se renombró en el 3, se ejecutó en el 4 y se tiró en el 16. Iba detrás de la instrucción que detuvo el programa, y los nombres de los registros han vuelto a estar como antes de ella.',
    );
    expect(ver(avanzar(DIVIDIR, 5), 'inst-1').explicacion).toBe(
      'Está en la dirección 0x1000 y fue la número 1 en entrar. Se buscó en el ciclo 1, se renombró en el 2, se ejecuta del 3 al 14.',
    );
  });

  it('una que ha fallado y espera su turno lo dice', () => {
    const rota = configurar(['div t0, a0, a1', 'lw t1, 0(zero)'], { registros: REGISTROS });
    const espera = avanzar(rota, 8);
    expect(ver(espera, 'inst-2').valor).toBe('Ha fallado, y no se sabrá hasta que se retire');
    expect(ver(espera, 'cola-2').explicacion).toBe(
      '`lw t1, 0(zero)` ha fallado. El programa se detendrá si le llega el turno de retirarse.',
    );
    const sola = configurar('lw t1, 0(zero)', { registros: REGISTROS });
    const terminada = avanzar(sola, 5);
    expect(ver(terminada, 'rob-1').valor).toBe('Terminada');
    expect(ver(terminada, 'rob-1').explicacion).toBe(
      '`lw t1, 0(zero)` es la más vieja. En el próximo ciclo, al ir a retirarse, detendrá el programa.',
    );
    expect(avanzar(sola, 6).parada?.causa).toBe('carga-fuera-de-memoria');
  });

  it('las que tira un salto dicen por qué, y si llegaron a cambiar algún nombre', () => {
    const salta = configurar(['div t0, a0, a1', 'bnez t0, fin', 'li t1, 1', 'fin:', 'nop'], {
      registros: REGISTROS,
      prevision: 'no-se-toma',
    });
    const fin = correr(salta.programa, salta);
    expect(ver(fin, 'inst-3').explicacion).toMatch(
      /se tiró en el \d+\. Iba por un camino que el programa no siguió, y los nombres de los registros han vuelto a estar como antes de ella\.$/u,
    );
    const { salidas } = fin;
    const sinNombre = { ...fin, salidas: salidas.map((una) => ({ ...una, renombrada: null })) };
    expect(ver(sinNombre, 'inst-3').explicacion).toMatch(/Iba por un camino que el programa no siguió\.$/u);
    expect(ver(fin, 'cuentas').explicacion).toBe(
      'Este núcleo puede renombrar hasta 2 por ciclo. Lo que falta para llegar se ha perdido esperando o en instrucciones que se han tirado.',
    );
  });

  it('las cuentas dan lo que se renombra por ciclo aunque se busque más', () => {
    const ancho = configurar('nop', { anchura: 6, busca: 9 });
    expect(ver(iniciar(ancho), 'cuentas').explicacion).toContain('puede renombrar hasta 6 por ciclo');
  });

  it('los registros físicos no prometen varios valores por nombre si no hay renombrado', () => {
    expect(ver(iniciar(DIVIDIR), 'fisicos').explicacion).toContain('varios valores a la vez');
    expect(ver(iniciar(configurar('nop', { renombrado: false })), 'fisicos').explicacion).toBe(
      'Aquí están los valores de verdad. En este núcleo un nombre solo tiene un valor en uso. El que tenía antes se guarda por si hay que volver atrás.',
    );
  });

  it('un nombre inventado no es una pieza', () => {
    const estado = avanzar(DIVIDIR, 5);
    for (const id of ['x-inst-1', 'inst-1x', 'inst-01', 'inst-1/c', 'mapa-x-0', 'mapa-f-5', 'nada'])
      expect(examinar(estado, id)).toBeNull();
  });
});

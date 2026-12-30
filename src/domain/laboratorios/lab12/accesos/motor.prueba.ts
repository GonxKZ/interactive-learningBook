import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Lectura } from './lecturas.ts';
import { mesaDeAccesos } from './mesa.ts';
import { motorDeAccesos } from './motor.ts';
import type { AccionDeAccesos, EstadoDeAccesos } from './motor.ts';

const iniciar = (lectura: Lectura, warps = 1): EstadoDeAccesos =>
  motorDeAccesos.iniciar({ lectura, warps, semilla: 1 });
const conPaso = (paso: number, desplazamiento = 0, bytes: 4 | 8 | 16 = 4): Lectura => ({
  tipo: 'paso',
  paso,
  bytes,
  desplazamiento,
});
const particulas = (disposicion: 'structs' | 'vectores', campos: number): Lectura => ({
  tipo: 'particulas',
  disposicion,
  campos,
});
const aplicar = (estado: EstadoDeAccesos, ...acciones: AccionDeAccesos[]): EstadoDeAccesos =>
  acciones.reduce((actual, accion) => motorDeAccesos.reducir(actual, accion).estado, estado);
const narrar = (estado: EstadoDeAccesos, accion: AccionDeAccesos): string[] =>
  motorDeAccesos.reducir(estado, accion).sucesos.map((suceso) => motorDeAccesos.narrar(suceso).texto);
const piezas = (estado: EstadoDeAccesos, accion: AccionDeAccesos) =>
  motorDeAccesos.reducir(estado, accion).sucesos.map((suceso) => motorDeAccesos.narrar(suceso).piezas);
const examinar = (estado: EstadoDeAccesos, id: string) => motorDeAccesos.examinar(estado, id);
const describirAccion = (accion: AccionDeAccesos, estado: EstadoDeAccesos): string =>
  motorDeAccesos.describir(accion, estado);
const cifras = (estado: EstadoDeAccesos) =>
  Object.fromEntries((examinar(estado, 'carga')?.cifras ?? []).map(({ nombre, valor }) => [nombre, valor]));

const mirar: AccionDeAccesos = { tipo: 'mirar-linea' };
const traer: AccionDeAccesos = { tipo: 'traer-sector' };
const lanzar: AccionDeAccesos = { tipo: 'lanzar' };
const terminar: AccionDeAccesos = { tipo: 'terminar' };
const repetir: AccionDeAccesos = { tipo: 'repetir' };

describe('una carga de un warp', () => {
  it('mira la línea y después trae sus sectores de uno en uno', () => {
    const estado = iniciar(conPaso(1));
    expect(motorDeAccesos.siguiente(estado)).toEqual(mirar);
    expect(narrar(estado, mirar)).toEqual(['Los 32 carriles caen en la línea 0: hay que traer 4 sectores.']);
    const mirada = aplicar(estado, mirar);
    expect(motorDeAccesos.siguiente(mirada)).toEqual(traer);
    expect(narrar(mirada, traer)).toEqual([
      'Viaje 1: llegan los 32 bytes del sector 0 de la línea 0. Los carriles 0 a 7 los usan todos.',
    ]);
    const casi = aplicar(mirada, traer, traer, traer);
    expect(narrar(casi, traer)).toEqual([
      'Viaje 4: llegan los 32 bytes del sector 3 de la línea 0. Los carriles 24 a 31 los usan todos.',
      'La lectura termina con 4 viajes: 128 bytes traídos y 128 usados.',
    ]);
    expect(motorDeAccesos.siguiente(aplicar(casi, traer))).toBeNull();
  });

  it('cuenta lo que sobra de cada sector cuando los datos están separados', () => {
    const cuatro = aplicar(iniciar(conPaso(4)), mirar);
    expect(narrar(cuatro, traer)).toEqual([
      'Viaje 1: llegan los 32 bytes del sector 0 de la línea 0. Los carriles 0 y 1 usan 8 y sobran 24.',
    ]);
    const lejos = iniciar(conPaso(32));
    expect(narrar(lejos, mirar)).toEqual(['El carril 0 cae en la línea 0: hay que traer 1 sector.']);
    expect(narrar(aplicar(lejos, mirar), traer)).toEqual([
      'Viaje 1: llegan los 32 bytes del sector 0 de la línea 0. El carril 0 usa 4 y sobran 28.',
    ]);
    expect(narrar(aplicar(iniciar(conPaso(2, 0, 16)), mirar), traer)).toEqual([
      'Viaje 1: llegan los 32 bytes del sector 0 de la línea 0. El carril 0 usa 16 y sobran 16.',
    ]);
  });

  it('los carriles que piden lo mismo cuentan sus bytes una sola vez', () => {
    const mismo = aplicar(iniciar(conPaso(0)), terminar);
    expect(cifras(mismo)).toEqual({
      'Sectores pedidos': '1',
      'Viajes a la memoria': '1',
      'Bytes traídos': '32',
      'Bytes usados': '4',
      Aprovechado: '12,5 %',
      'Lo que ocupa el bus, contando sectores': '1,0 ciclos',
    });
  });

  it('no enseña el aprovechamiento antes del primer viaje ni el bus antes del final', () => {
    const estado = iniciar(conPaso(4));
    expect(Object.keys(cifras(estado))).toEqual([
      'Sectores pedidos',
      'Viajes a la memoria',
      'Bytes traídos',
      'Bytes usados',
    ]);
    const amedias = cifras(aplicar(estado, mirar, traer));
    expect(amedias).toMatchObject({ 'Sectores pedidos': '4', Aprovechado: '25,0 %', 'Bytes usados': '8' });
    expect(Object.keys(amedias)).not.toContain('Lo que ocupa el bus, contando sectores');
    expect(cifras(aplicar(estado, terminar))).toMatchObject({
      'Viajes a la memoria': '16',
      'Bytes traídos': '512',
      'Bytes usados': '128',
      'Lo que ocupa el bus, contando sectores': '16,6 ciclos',
    });
  });

  it('cada acción que no toca explica qué hay que hacer antes', () => {
    const estado = iniciar(conPaso(1), 2);
    const mirada = aplicar(estado, mirar);
    const primero = aplicar(mirada, traer, traer, traer, traer);
    const final = aplicar(estado, terminar);
    const casos: [EstadoDeAccesos, AccionDeAccesos, string][] = [
      [mirada, mirar, 'Antes tienen que llegar los sectores que faltan de la última línea.'],
      [mirada, lanzar, 'Antes tienen que llegar los sectores que faltan de la última línea.'],
      [estado, traer, 'Antes hay que mirar las líneas que quedan de esta petición.'],
      [estado, lanzar, 'Antes hay que mirar las líneas que quedan de esta petición.'],
      [estado, repetir, 'La lectura tiene que acabar antes de repetirla.'],
      [primero, mirar, 'Esta petición ya está servida. El siguiente warp tiene que lanzar la suya.'],
      [primero, traer, 'Esta petición ya está servida. El siguiente warp tiene que lanzar la suya.'],
      [final, mirar, 'Todos los carriles tienen ya su dato y no queda nada que traer.'],
      [final, traer, 'Todos los carriles tienen ya su dato y no queda nada que traer.'],
      [final, lanzar, 'Todos los carriles tienen ya su dato y no queda nada que traer.'],
      [final, terminar, 'Todos los carriles tienen ya su dato y no queda nada que traer.'],
    ];
    for (const [antes, accion, texto] of casos) {
      const { estado: igual, sucesos } = motorDeAccesos.reducir(antes, accion);
      expect(igual).toBe(antes);
      expect(sucesos.map((suceso) => motorDeAccesos.narrar(suceso).texto)).toEqual([texto]);
    }
  });
});

describe('varias cargas y la L2', () => {
  it('el sector que trae un warp le sirve al siguiente', () => {
    const corrido = aplicar(iniciar(conPaso(1, 4), 2), mirar, traer, traer, traer, traer);
    expect(narrar(corrido, mirar)).toEqual(['El carril 31 cae en la línea 1: hay que traer 1 sector.']);
    const primero = aplicar(corrido, mirar, traer);
    expect(motorDeAccesos.siguiente(primero)).toEqual(lanzar);
    expect(narrar(primero, lanzar)).toEqual(['Lanza su carga el warp 1: el carril 0 pide el byte 132.']);
    const segundo = aplicar(primero, lanzar);
    expect(narrar(segundo, mirar)).toEqual([
      'Los carriles 0 a 30 caen en la línea 1: hay que traer 3 sectores, porque el otro está ya en la L2.',
    ]);
    const final = aplicar(segundo, terminar);
    expect([final.traidos.length, final.pedidos]).toEqual([9, 10]);
    expect(narrar(segundo, terminar).at(-1)).toBe(
      'La lectura termina con 9 viajes: 288 bytes traídos y 256 usados. Otro sector pedido estaba ya en la L2.',
    );
  });

  it('con structs, el segundo campo ya está en la L2; con vectores, hay que traerlo', () => {
    const structs = iniciar(particulas('structs', 2));
    const trasX = aplicar(
      structs,
      ...Array.from({ length: 8 }, () => [mirar, traer, traer, traer, traer]).flat(),
    );
    expect(narrar(trasX, lanzar)).toEqual([
      'Lanza su carga el warp 0, que lee «y»: el carril 0 pide el byte 4.',
    ]);
    expect(narrar(aplicar(trasX, lanzar), mirar)).toEqual([
      'Los carriles 0 a 3 caen en la línea 0, y lo que piden está ya en la L2: 4 sectores y ningún viaje.',
    ]);
    const viajes = (lectura: Lectura) => aplicar(iniciar(lectura), terminar).traidos.length;
    expect([viajes(particulas('structs', 1)), viajes(particulas('structs', 8))]).toEqual([32, 32]);
    expect([viajes(particulas('vectores', 1)), viajes(particulas('vectores', 8))]).toEqual([4, 32]);
  });

  it('repetir la lectura no hace ni un viaje, y sus bytes no cuentan dos veces', () => {
    const final = aplicar(iniciar(conPaso(8), 2), terminar);
    expect(narrar(final, repetir)).toEqual([
      'La misma lectura empieza otra vez, y en la L2 siguen los 64 sectores que trajo la anterior.',
    ]);
    const otra = aplicar(final, repetir);
    expect([otra.actual, otra.miradas, otra.lanzadas]).toEqual([0, 0, 2]);
    const acabada = aplicar(otra, terminar);
    expect([acabada.traidos.length, acabada.pedidos]).toEqual([64, 128]);
    expect(cifras(acabada)['Bytes usados']).toBe('256');
    expect(motorDeAccesos.reloj?.momento(acabada)).toBe(64);
  });

  it('otra lectura empieza con la L2 vacía, y el reloj no retrocede', () => {
    const final = aplicar(iniciar(conPaso(1)), terminar);
    const leer: AccionDeAccesos = { tipo: 'leer', lectura: conPaso(2), warps: 3 };
    expect(narrar(final, leer)).toEqual([
      '3 warps seguidos leen datos de 4 bytes: el hilo i, el elemento 2·i.',
    ]);
    const nueva = aplicar(final, leer);
    expect([nueva.traidos.length, nueva.pedidos, nueva.lanzadas, nueva.viajesAnteriores]).toEqual([
      0, 0, 1, 4,
    ]);
    expect(motorDeAccesos.piezas(nueva)).toEqual([
      'carga',
      'warp-0',
      'warp-1',
      'warp-2',
      'memoria-global',
      'l2',
      'viajes',
    ]);
    expect(motorDeAccesos.reloj?.momento(aplicar(nueva, mirar, traer))).toBe(5);
    expect([1, 5].map((momento) => motorDeAccesos.reloj?.describir(momento))).toEqual([
      '1 viaje',
      '5 viajes',
    ]);
    const otraVez = aplicar(aplicar(nueva, terminar), leer);
    expect(otraVez.viajesAnteriores).toBe(28);
  });
});

describe('lo que cambia el lector', () => {
  it('cuenta cada lectura con sus palabras', () => {
    const textos = (lectura: Lectura, warps = 1) => {
      const accion: AccionDeAccesos = { tipo: 'leer', lectura, warps };
      const [texto = ''] = narrar(iniciar(conPaso(1)), accion);
      expect(describirAccion(accion, iniciar(conPaso(1)))).toBe(texto.slice(0, -1));
      return texto;
    };
    expect(textos(conPaso(1))).toBe('Un warp lee datos de 4 bytes: el hilo i, el elemento i.');
    expect(textos(conPaso(0, 8, 8))).toBe(
      'Un warp lee siempre el mismo elemento de 8 bytes, en un vector corrido 8 bytes.',
    );
    expect(textos(conPaso(5, 16, 16), 2)).toBe(
      '2 warps seguidos leen datos de 16 bytes: el hilo i, el elemento 5·i, en un vector corrido 16 bytes.',
    );
    expect(textos(particulas('structs', 1))).toBe(
      'Un warp lee «x» de su partícula, guardada como un array de structs.',
    );
    expect(textos(particulas('vectores', 3))).toBe(
      'Un warp lee «x», «y» y «z» de su partícula, guardada como un vector por campo.',
    );
    expect(textos(particulas('vectores', 8))).toBe(
      'Un warp lee los ocho campos de su partícula, guardada como un vector por campo.',
    );
    expect(textos({ tipo: 'azar', kibibytes: 2 })).toBe(
      'Un warp lee un `float` al azar por carril, de una tabla de 2 KiB.',
    );
  });

  it('una lectura imposible no cambia nada', () => {
    const estado = iniciar(conPaso(1));
    for (const [accion, texto] of [
      [{ tipo: 'leer', lectura: conPaso(65), warps: 1 }, 'El paso va de 0 a 64 elementos.'],
      [{ tipo: 'leer', lectura: conPaso(1), warps: 5 }, 'El modelo lee con 1 a 4 warps.'],
    ] satisfies [AccionDeAccesos, string][]) {
      expect(motorDeAccesos.reducir(estado, accion).estado).toBe(estado);
      expect(narrar(estado, accion)).toEqual([texto]);
      expect(describirAccion(accion, estado)).toBe('Una lectura que el modelo no puede hacer');
    }
  });

  it('mueve la dirección de un carril y empieza otra lectura de un solo warp', () => {
    const estado = aplicar(iniciar(conPaso(1), 2), terminar);
    const pintar: AccionDeAccesos = { tipo: 'pintar', carril: 3, direccion: 300 };
    expect(narrar(estado, pintar)).toEqual([
      'El carril 3 pide ahora el byte 300, que está en el sector 1 de la línea 2. De la lectura queda solo esta carga. Se empieza de nuevo, con la L2 vacía.',
    ]);
    const pintado = aplicar(estado, pintar);
    expect(pintado.origen).toEqual({ tipo: 'a-mano' });
    expect(pintado.peticiones).toHaveLength(1);
    expect(pintado.peticiones[0].direcciones[3]).toBe(300);
    // El warp que pedía cuando se movió el carril era el 1, y de él son los demás.
    expect(pintado.peticiones[0].direcciones[4]).toBe(144);
    expect(aplicar(pintado, terminar).traidos).toHaveLength(5);
    expect(describirAccion(pintar, estado)).toBe('El carril 3 pasa a pedir el byte 300');
  });

  it('rechaza direcciones que no existen o que no encajan con el tamaño', () => {
    const estado = iniciar(conPaso(1, 0, 8));
    const texto = (carril: number, direccion: number): string => {
      const accion: AccionDeAccesos = { tipo: 'pintar', carril, direccion };
      expect(motorDeAccesos.reducir(estado, accion).estado).toBe(estado);
      return narrar(estado, accion)[0] ?? '';
    };
    expect(texto(32, 0)).toBe('Los carriles van del 0 al 31.');
    expect(texto(-1, 0)).toBe('Los carriles van del 0 al 31.');
    expect(texto(0, -8)).toBe('La memoria del modelo tiene los bytes 0 a 131071.');
    expect(texto(0, 131_072)).toBe('La memoria del modelo tiene los bytes 0 a 131071.');
    expect(texto(0, 8.5)).toBe('La memoria del modelo tiene los bytes 0 a 131071.');
    expect(texto(0, 12)).toBe('Una carga de 8 bytes tiene que empezar en un múltiplo de 8.');
    expect(texto(2, 16)).toBe('El carril 2 ya pide el byte 16.');
    expect(aplicar(estado, { tipo: 'pintar', carril: 0, direccion: 131_064 }).origen).toEqual({
      tipo: 'a-mano',
    });
  });

  it('describe cada paso antes de darlo', () => {
    const estado = iniciar(conPaso(8), 2);
    const mirada = aplicar(estado, mirar);
    const primero = aplicar(iniciar(particulas('vectores', 2)), mirar, traer, traer, traer, traer);
    expect(describirAccion(mirar, estado)).toBe('El warp junta a los carriles que caen en la línea 0');
    expect(describirAccion(mirar, mirada)).toBe('No queda ninguna línea que mirar');
    expect(describirAccion(traer, estado)).toBe('No falta ningún sector');
    expect(describirAccion(traer, aplicar(mirada, traer))).toBe('Viaja el sector 1 de la línea 0');
    expect(describirAccion(lanzar, primero)).toBe('Lanza su carga el warp 0, que lee «y»');
    expect(describirAccion(lanzar, aplicar(estado, terminar))).toBe('No queda ninguna carga que lanzar');
    expect(describirAccion(terminar, estado)).toBe('La lectura sigue hasta el final');
    expect(describirAccion(repetir, estado)).toBe('Los mismos warps vuelven a leer lo mismo');
  });
});

describe('las piezas de los accesos', () => {
  it('cada narración señala lo que cambia', () => {
    const estado = iniciar(conPaso(16), 1);
    expect(piezas(estado, mirar)).toEqual([['carga', 'linea-0/sector-0', 'linea-0/sector-2']]);
    expect(piezas(aplicar(estado, mirar), traer)).toEqual([
      ['carga', 'viaje-1', 'linea-0/sector-0', 'l2', 'warp-0/carril-0'],
    ]);
    const dos = aplicar(iniciar(conPaso(0), 2), mirar, traer);
    expect(piezas(dos, lanzar)[0]?.slice(0, 3)).toEqual(['warp-1', 'warp-1/carril-0', 'warp-1/carril-1']);
    expect(piezas(aplicar(dos, lanzar), mirar)[0]).toHaveLength(33);
    expect(piezas(aplicar(dos, lanzar), mirar)[1]).toEqual(['carga']);
    expect(piezas(estado, { tipo: 'leer', lectura: conPaso(8), warps: 1 })[0]).toHaveLength(31);
  });

  it('al mover un carril señala la lectura, que ya es otra, y solo los sectores que cambian', () => {
    const mover = (carril: number, direccion: number): AccionDeAccesos => ({
      tipo: 'pintar',
      carril,
      direccion,
    });
    const estado = iniciar(conPaso(16), 1);
    expect(piezas(estado, mover(2, 4))).toEqual([
      ['warp-0/carril-2', 'carga', 'linea-1/sector-0', 'linea-0/sector-0'],
    ]);
    // Los bytes 896 y 900 están en el mismo sector, y el carril 28 sigue siendo el único que lo usa.
    const paso8 = iniciar(conPaso(8), 1);
    expect(piezas(paso8, mover(28, 900))).toEqual([['warp-0/carril-28', 'carga']]);
    const movido = aplicar(paso8, mover(28, 900));
    expect(piezas(movido, mover(28, 904))).toEqual([['warp-0/carril-28']]);
    // Con el sector ya traído, sí cambia: vuelve a estar solo en la memoria.
    expect(piezas(aplicar(movido, terminar), mover(28, 904))).toEqual([
      ['warp-0/carril-28', 'carga', 'linea-7/sector-0'],
    ]);
  });

  it('al mover un carril cuenta lo que se pierde, y solo si se pierde algo', () => {
    const accion: AccionDeAccesos = { tipo: 'pintar', carril: 0, direccion: 4 };
    const mueve = 'El carril 0 pide ahora el byte 4, que está en el sector 0 de la línea 0.';
    const [sola, otraVez] = [
      ' De la lectura queda solo esta carga.',
      ' Se empieza de nuevo, con la L2 vacía.',
    ];
    const uno = iniciar(conPaso(8), 1);
    expect(narrar(uno, accion)).toEqual([mueve]);
    expect(narrar(iniciar(conPaso(8), 2), accion)).toEqual([mueve + sola]);
    expect(narrar(aplicar(uno, mirar), accion)).toEqual([mueve + otraVez]);
    // Al repetirla, todavía no se ha mirado ninguna línea, pero en la L2 hay sectores.
    expect(narrar(aplicar(uno, terminar, repetir), accion)).toEqual([mueve + otraVez]);
  });

  it('un warp dice cuántos carriles tienen su dato, y uno que no ha lanzado, que no', () => {
    const estado = iniciar(conPaso(2), 2);
    expect(examinar(estado, 'warp-0')).toMatchObject({
      padre: null,
      nombre: 'Warp 0',
      valor: '0 de 32 carriles con su dato',
    });
    expect(examinar(estado, 'warp-0')?.partes).toHaveLength(32);
    expect(examinar(estado, 'warp-1')?.valor).toBe('No ha lanzado su carga');
    expect(examinar(estado, 'warp-2')).toBeNull();
    const algo = aplicar(estado, mirar, traer);
    expect(examinar(algo, 'warp-0')?.valor).toBe('4 de 32 carriles con su dato');
    const lanzado = aplicar(algo, traer, traer, traer, mirar, traer, traer, traer, traer, lanzar);
    expect(examinar(lanzado, 'warp-0')?.valor).toBe('32 de 32 carriles con su dato');
    expect(examinar(lanzado, 'warp-1')?.valor).toBe('0 de 32 carriles con su dato');
  });

  it('si el warp lee varios campos, dice de cuál son los datos', () => {
    const uno = aplicar(iniciar(particulas('vectores', 2)), mirar, traer, traer, traer, traer);
    const datosDe = (estado: EstadoDeAccesos) => examinar(estado, 'warp-0')?.valor;
    expect(datosDe(uno)).toBe('Lee «x»: 32 de 32 carriles con su dato');
    expect(datosDe(aplicar(uno, lanzar))).toBe('Lee «y»: 0 de 32 carriles con su dato');
    expect(datosDe(aplicar(uno, terminar))).toBe('Lee «y»: 32 de 32 carriles con su dato');
  });

  it('un carril dice qué espera, dónde está y con quién lo comparte', () => {
    const estado = iniciar(conPaso(4), 2);
    expect(examinar(estado, 'warp-0/carril-9')).toEqual({
      id: 'warp-0/carril-9',
      padre: 'warp-0',
      nombre: 'Carril 9 del warp 0',
      valor: 'Espera 4 bytes desde 0x00090',
      explicacion:
        'Su dato empieza en el byte 144, dentro del sector 0 de la línea 1. Otro carril de su warp usa el mismo sector.',
      partes: [],
      relaciones: [
        { tipo: 'necesita', hacia: 'linea-1/sector-0', explicacion: 'Su dato está en ese sector.' },
      ],
    });
    expect(examinar(estado, 'warp-1/carril-0')).toMatchObject({
      valor: 'Todavía no pide nada',
      explicacion: 'El warp 1 lanza su carga cuando el anterior tiene la suya.',
      relaciones: [],
    });
    expect(examinar(aplicar(estado, mirar, traer), 'warp-0/carril-1')?.valor).toBe(
      'Tiene 4 bytes desde 0x00010',
    );
    expect(examinar(aplicar(estado, mirar, traer), 'warp-0/carril-2')?.valor).toBe(
      'Espera 4 bytes desde 0x00020',
    );
    expect(examinar(iniciar(conPaso(8)), 'warp-0/carril-1')?.explicacion).toContain(
      'Ningún otro carril de su warp usa ese sector.',
    );
    expect(examinar(iniciar(conPaso(1)), 'warp-0/carril-1')?.explicacion).toContain(
      'Otros 7 carriles de su warp usan el mismo sector.',
    );
    for (const id of [
      'warp-0/carril-32',
      'warp-2/carril-0',
      'warp-0/sector-0',
      'warp-0/carril-01',
      'carril-0',
    ])
      expect(examinar(estado, id)).toBeNull();
  });

  it('una línea y sus sectores dicen qué ha llegado, qué falta y cuánto se usa', () => {
    const estado = iniciar(conPaso(2));
    expect(examinar(estado, 'memoria-global')).toMatchObject({
      valor: '2 líneas tocadas',
      partes: ['linea-0', 'linea-1'],
    });
    expect(examinar(iniciar(conPaso(1)), 'memoria-global')?.valor).toBe('1 línea tocada');
    const mirada = aplicar(estado, mirar, traer);
    expect(examinar(mirada, 'linea-0')).toMatchObject({
      padre: 'memoria-global',
      valor: '1 de 4 sectores traídos',
      explicacion: 'Son los bytes 0 a 127. Quedan 3 sectores por llegar.',
      partes: ['linea-0/sector-0', 'linea-0/sector-1', 'linea-0/sector-2', 'linea-0/sector-3'],
    });
    expect(examinar(aplicar(mirada, traer, traer), 'linea-0')?.explicacion).toBe(
      'Son los bytes 0 a 127. Queda 1 sector por llegar.',
    );
    expect(examinar(mirada, 'linea-1')?.explicacion).toBe(
      'Son los bytes 128 a 255. Puede viajar un sector sin que viajen los otros tres.',
    );
    expect(examinar(mirada, 'linea-0/sector-0')).toMatchObject({
      padre: 'linea-0',
      nombre: 'Sector 0 de la línea 0',
      valor: 'Traído en el viaje 1',
      explicacion: 'De sus 32 bytes, los warps han pedido 16.',
      cifras: [{ nombre: 'Bytes pedidos', valor: '16 de 32' }],
      relaciones: [
        ...[0, 1, 2, 3].map((carril) => ({ tipo: 'alimenta', hacia: `warp-0/carril-${carril}` })),
        { tipo: 'copia', hacia: 'l2' },
      ],
    });
    expect(examinar(mirada, 'linea-0/sector-1')?.valor).toBe('Pedido, sin llegar');
    expect(examinar(mirada, 'linea-1/sector-1')?.valor).toBe('En la memoria');
    expect(examinar(iniciar(conPaso(16)), 'linea-0/sector-1')).toMatchObject({
      explicacion: 'Hasta ahora ningún carril pide nada de este sector.',
      relaciones: [],
    });
    for (const id of [
      'linea-2',
      'linea-2/sector-0',
      'linea-0/sector-4',
      'linea-0/carril-1',
      'linea-x',
      'otra-0',
    ])
      expect(examinar(estado, id)).toBeNull();
  });

  it('los viajes aparecen cuando se hacen, y la L2 cuenta lo que tiene', () => {
    const estado = iniciar(conPaso(4));
    expect(examinar(estado, 'viajes')).toMatchObject({ valor: '0 hechos', partes: [] });
    expect(examinar(estado, 'viaje-1')).toBeNull();
    expect(examinar(estado, 'l2')?.valor).toBe('0 sectores de esta lectura');
    const dos = aplicar(estado, mirar, traer, traer);
    expect(examinar(dos, 'viajes')?.partes).toEqual(['viaje-1', 'viaje-2']);
    expect(examinar(dos, 'viaje-2')).toMatchObject({
      padre: 'viajes',
      valor: '8 de 32 bytes usados',
      explicacion: 'Trajo el sector 1 de la línea 0, entero, para que los warps usaran 8 de sus 32 bytes.',
      relaciones: [{ tipo: 'copia', hacia: 'linea-0/sector-1' }],
    });
    expect(examinar(dos, 'viaje-3')).toBeNull();
    expect(examinar(dos, 'viaje-0')).toBeNull();
    expect(examinar(aplicar(estado, mirar, traer), 'l2')?.valor).toBe('1 sector de esta lectura');
  });

  it('la lectura dice qué se está leyendo y a quién atiende', () => {
    const carga = (estado: EstadoDeAccesos) => examinar(estado, 'carga');
    expect(carga(iniciar(conPaso(4, 0, 8)))?.valor).toBe('Paso 4, 8 bytes por carril');
    expect(carga(iniciar(particulas('structs', 1)))?.valor).toBe('1 campo de una partícula, en structs');
    expect(carga(iniciar(particulas('vectores', 3)))?.valor).toBe('3 campos de una partícula, en vectores');
    expect(carga(iniciar(particulas('vectores', 3)))?.explicacion).toMatch(
      /^Está atendiendo a el warp 0, que lee «x»\.|^Atiende al warp 0, que lee «x»\./u,
    );
    expect(carga(iniciar({ tipo: 'azar', kibibytes: 3 }))?.valor).toBe('Al azar en 3 KiB');
    expect(carga(aplicar(iniciar(conPaso(1)), { tipo: 'pintar', carril: 0, direccion: 64 }))?.valor).toBe(
      'Direcciones puestas a mano',
    );
    expect(carga(iniciar(conPaso(1)))?.relaciones).toEqual([
      { tipo: 'describe', hacia: 'warp-0', explicacion: 'Dice qué byte pide cada carril.' },
    ]);
    const segundo = aplicar(iniciar(conPaso(0), 2), mirar, traer, lanzar);
    expect(carga(segundo)?.relaciones[0]?.hacia).toBe('warp-1');
  });
});

describe('los invariantes de los accesos', () => {
  const roto = (estado: EstadoDeAccesos): string[] =>
    motorDeAccesos.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

  it('se cumplen de principio a fin, también al repetir', () => {
    let estado = iniciar(conPaso(3, 4), 3);
    for (let vuelta = 0; vuelta < 2; vuelta += 1) {
      for (let accion = motorDeAccesos.siguiente(estado); accion !== null;) {
        expect(roto(estado)).toEqual([]);
        estado = aplicar(estado, accion);
        accion = motorDeAccesos.siguiente(estado);
      }
      estado = aplicar(estado, repetir);
    }
    expect(roto(estado)).toEqual([]);
  });

  it('cada uno nota el estado que lo incumple', () => {
    const estado = aplicar(iniciar(conPaso(1)), mirar, traer);
    expect(roto({ ...estado, traidos: [0, 0] })).toContain(
      'un sector que ya está en la L2 no vuelve a viajar',
    );
    expect(roto({ ...estado, pendientes: [0] })).toContain(
      'un sector que ya está en la L2 no vuelve a viajar',
    );
    expect(roto({ ...estado, traidos: [0, 99] })).toEqual([
      'solo viajan sectores que ha pedido algún carril',
    ]);
    expect(roto({ ...estado, pendientes: [] })).toEqual([
      'un carril tiene su dato solo si su sector ha llegado',
    ]);
    expect(roto({ ...estado, traidos: Array.from({ length: 33 }, (_, k) => k) })).toContain(
      'una petición nunca hace más viajes que carriles tiene el warp',
    );
  });
});

describe('las escenas de los accesos', () => {
  const respuesta = (id: string) => {
    const escena = mesaDeAccesos.escenarios.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`no hay escena ${id}`);
    const resultado = responderEscena(mesaDeAccesos.motor, escena);
    if (resultado?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    return [escena.prediccion?.opciones[resultado.opcion], resultado.explicacion];
  };

  it('tiene las escenas del encargo y acaba en la libre', () => {
    expect(mesaDeAccesos.escenarios.map(({ id }) => id)).toEqual([
      'todos-en-una-linea',
      'de-cuatro-en-cuatro',
      'ocho-y-sesenta-y-cuatro',
      'la-struct-que-sale-cara',
      'la-struct-entera',
      'desalineado-por-cuatro-bytes',
      'una-tabla-pequena',
      'libre',
    ]);
  });

  it('responde cada pregunta con lo que hace el modelo', () => {
    expect(respuesta('todos-en-una-linea')[0]).toBe('Cuatro');
    expect(respuesta('de-cuatro-en-cuatro')[0]).toBe('25');
    expect(respuesta('ocho-y-sesenta-y-cuatro')[0]).toBe('Las dos los mismos');
    expect(respuesta('la-struct-que-sale-cara')[0]).toBe('Ocho veces más');
    expect(respuesta('la-struct-entera')[0]).toBe('Las dos los mismos');
    expect(respuesta('desalineado-por-cuatro-bytes')[0]).toBe('Uno en total');
    expect(respuesta('una-tabla-pequena')[0]).toBe('Más o menos un tercio');
  });

  it('las explicaciones llevan las cifras de las historias', () => {
    expect(respuesta('de-cuatro-en-cuatro')[1]).toContain(
      'necesita 16 viajes para traer 512 bytes, y usa 128',
    );
    expect(respuesta('desalineado-por-cuatro-bytes')[1]).toContain('piden 20 frente a 16');
    expect(respuesta('desalineado-por-cuatro-bytes')[1]).toContain('Viajan 17 frente a 16');
  });
});

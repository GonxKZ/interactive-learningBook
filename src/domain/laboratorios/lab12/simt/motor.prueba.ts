import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { KERNELS } from './kernels.ts';
import { mesaDeSimt } from './mesa.ts';
import { motorDeSimt } from './motor.ts';
import type { AccionDeSimt, ConfiguracionDeSimt, Encargo, EstadoDeSimt } from './motor.ts';

const ENCARGO: Encargo = {
  fuente: KERNELS.pares,
  hilosPorBloque: 32,
  bloques: 1,
  sms: 1,
  planificacion: 'por-hilo',
  latencia: 0,
  datos: 'azar',
};

const iniciar = (cambios: Partial<ConfiguracionDeSimt> = {}): EstadoDeSimt =>
  motorDeSimt.iniciar({ ...ENCARGO, semilla: 1, ...cambios });
const conCuerpo = (cuerpo: string): string => `__global__ void f(int *a, int n) {\n${cuerpo}\n}`;
const reducir = (estado: EstadoDeSimt, accion: AccionDeSimt) => {
  const paso = motorDeSimt.reducir(estado, accion);
  return { estado: paso.estado, textos: paso.sucesos.map((suceso) => motorDeSimt.narrar(suceso).texto) };
};

/** Da tantos pasos con el piloto y devuelve cómo queda y lo que se ha contado en el último. */
function avanzar(inicio: EstadoDeSimt, pasos: number): { estado: EstadoDeSimt; textos: string[] } {
  let actual: { estado: EstadoDeSimt; textos: string[] } = { estado: inicio, textos: [] };
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = motorDeSimt.siguiente(actual.estado);
    if (accion === null) break;
    actual = reducir(actual.estado, accion);
  }
  return actual;
}

const examinar = (estado: EstadoDeSimt, id: string) => motorDeSimt.examinar(estado, id);
const cifrasDe = (estado: EstadoDeSimt, id: string) =>
  Object.fromEntries((examinar(estado, id)?.cifras ?? []).map(({ nombre, valor }) => [nombre, valor]));

const terminar: AccionDeSimt = { tipo: 'terminar' };
const repetir: AccionDeSimt = { tipo: 'repetir' };
const ejecutar = (cambios: Partial<Encargo>): AccionDeSimt => ({
  tipo: 'ejecutar',
  encargo: { ...ENCARGO, ...cambios },
});

describe('lo que se cuenta de cada instrucción', () => {
  it('dice quién la lanza, qué línea es y para cuántos carriles', () => {
    expect(avanzar(iniciar(), 1).textos).toEqual([
      'El warp 0 lanza la línea 2, `int i = blockIdx.x * blockDim.x + threadIdx.x`, para sus 32 carriles.',
    ]);
    expect(avanzar(iniciar(), 3).textos).toEqual([
      'El warp 0 lanza la línea 4, `i % 2 == 0`, para sus 32 carriles.',
      'No todos van por el mismo sitio: los carriles pares cumplen la condición y los carriles impares, no. Se juntarán en la línea 13.',
    ]);
    expect(avanzar(iniciar(), 4).textos).toEqual([
      'El warp 0 lanza la línea 5, `x = x * 3`, para 16 de sus 32 carriles.',
    ]);
    expect(avanzar(iniciar(), 9).textos).toEqual([
      'El warp 0 lanza la línea 11, `x = x * 7`, para 16 de sus 32 carriles.',
      'El warp 0 vuelve a ir entero desde la línea 13.',
    ]);
    expect(avanzar(iniciar(), 10).textos).toEqual([
      'El warp 0 lanza la línea 13, `b[i] = x`, para sus 32 carriles.',
      'Los 32 carriles del warp 0 acaban el kernel.',
      'Acaba el bloque 0.',
      'El kernel acaba en 10 ciclos, con 10 instrucciones lanzadas y 224 de 320 ranuras ocupadas.',
    ]);
  });

  it('un warp a medio llenar habla de hilos, y la espera a la memoria se dice', () => {
    const estado = iniciar({ hilosPorBloque: 8, latencia: 5 });
    expect(avanzar(estado, 2).textos).toEqual([
      'El warp 0 lanza la línea 3, `int x = a[i]`, para sus 8 hilos. El dato tarda 5 ciclos en llegar.',
    ]);
    expect(avanzar(estado, 3).textos[0]).toBe(
      'El SM 0 pasa 5 ciclos sin nadie que pueda lanzar nada. El warp 0 lanza la línea 4, `i % 2 == 0`, para sus 8 hilos.',
    );
    expect(avanzar(iniciar({ hilosPorBloque: 8, latencia: 1 }), 3).textos[0]).toMatch(
      /^El SM 0 pasa 1 ciclo sin nadie/u,
    );
    expect(avanzar(estado, 4).textos[0]).toBe(
      'El warp 0 lanza la línea 5, `x = x * 3`, para 4 de sus 8 hilos.',
    );
  });

  it('un solo carril se nombra en singular, y se dice dónde se juntan los demás', () => {
    const solo = conCuerpo('int i = threadIdx.x;\nif (i == 3) {\nif (n) return;\n}\nif (i > 9) a[i] = 1;');
    expect(avanzar(iniciar({ fuente: solo }), 2).textos[1]).toBe(
      'No todos van por el mismo sitio: el carril 3 cumple la condición y 31 carriles, no. Se juntarán en la línea 6.',
    );
    expect(avanzar(iniciar({ fuente: solo }), 4).textos).toEqual([
      'El warp 0 lanza la línea 4, `return;`, para 1 de sus 32 carriles.',
      'El carril 3 del warp 0 acaba el kernel.',
      '31 carriles del warp 0 siguen juntos desde la línea 6.',
    ]);
    expect(avanzar(iniciar({ fuente: solo }), 5).textos[1]).toBe(
      'No todos van por el mismo sitio: los carriles 10 a 31 cumplen la condición y 9 carriles, no. Se juntarán al final del kernel.',
    );
    const nunca = conCuerpo('if (threadIdx.x) return; else return;');
    expect(avanzar(iniciar({ fuente: nunca }), 1).textos[1]).toMatch(/No se volverán a juntar\.$/u);
  });

  it('el código se enseña limpio de comentarios, y un `for` vacío, como tal', () => {
    const fuente = conCuerpo(
      'int x = 1, /* `dos` */ y = /* tres */ 2;\nfor (;;) { a[0] = x // nada\n + y; return; }',
    );
    const estado = iniciar({ fuente });
    expect(avanzar(estado, 2).textos[0]).toContain('`y = 2`');
    expect(avanzar(estado, 3).textos[0]).toContain('`for (;;)`');
    expect(avanzar(estado, 4).textos[0]).toContain('`a[0] = x + y`');
  });

  it('cuenta la barrera, los turnos, el relevo de bloques, los bloqueos y las averías', () => {
    expect(avanzar(iniciar({ fuente: KERNELS.sumar }), 3).textos.slice(1)).toEqual([
      'Los 32 carriles del warp 0 esperan en la barrera.',
      'Han llegado todos los hilos del bloque 0, y la barrera los deja seguir.',
    ]);
    const seEsperan = { fuente: KERNELS.relevo, datos: 'ceros' } as const;
    expect(avanzar(iniciar(seEsperan), 3).textos[1]).toBe(
      'El carril 0 del warp 0 deja pasar a los demás antes de dar otra vuelta.',
    );
    expect(avanzar(iniciar({ ...seEsperan, planificacion: 'pila' }), 9).textos.at(-1)).toBe(
      'El kernel no va a acabar nunca. El warp 0 se queda en las líneas 4 y 8. Mientras un grupo da vueltas, los que podrían sacarlo de ahí no reciben su turno.',
    );
    expect(avanzar(iniciar({ fuente: conCuerpo('for (;;) { }') }), 9).textos.at(-1)).toBe(
      'El kernel no va a acabar nunca. El warp 0 se queda en la línea 2.',
    );
    const deImpares = conCuerpo('int i = threadIdx.x;\nif (i & 1) {\n__syncthreads();\n}');
    expect(avanzar(iniciar({ fuente: deImpares }), 9).textos.at(-1)).toBe(
      'El kernel se para: a la barrera de la línea 4 solo llegan 16 de los 32 carriles que quedan en el warp 0. CUDA pide que a cada barrera lleguen todos los hilos del bloque que no han acabado, y si no, no dice qué pasa.',
    );
    const deUno = conCuerpo('if (threadIdx.x > 30) __syncthreads();');
    expect(avanzar(iniciar({ fuente: deUno }), 9).textos.at(-1)).toContain('solo llega 1 de los 32 carriles');
    const cadaUnoLaSuya = conCuerpo('if (threadIdx.x / 32)\n__syncthreads();\nelse\n__syncthreads();');
    expect(avanzar(iniciar({ fuente: cadaUnoLaSuya, hilosPorBloque: 64 }), 9).textos.at(-1)).toMatch(
      /^El kernel se para: los hilos del bloque 0 esperan en barreras distintas, en las líneas 3 y 5\. CUDA pide/u,
    );
    const relevo = iniciar({ fuente: KERNELS.numerar, bloques: 3, hilosPorBloque: 1 });
    expect(avanzar(relevo, 3).textos.slice(1)).toEqual([
      'El carril 0 del warp 0 acaba el kernel.',
      'Acaba el bloque 0. En su sitio entra el bloque 2.',
    ]);
    const fuera = iniciar({ fuente: conCuerpo('a[threadIdx.x + 30] = 1;'), hilosPorBloque: 40, bloques: 3 });
    const roto = reducir(fuera, { tipo: 'lanzar', warp: 3 });
    expect(roto.textos).toEqual([
      'El warp 3 lanza la línea 2, `a[threadIdx.x + 30] = 1`, para sus 8 hilos.',
      ...roto.textos.slice(1),
    ]);
    const division = iniciar({
      fuente: conCuerpo('a[0] = n / (threadIdx.x - 35);'),
      hilosPorBloque: 40,
      bloques: 3,
    });
    expect(reducir(division, { tipo: 'lanzar', warp: 3 }).textos).toEqual([
      'El kernel se para: el hilo 35 del bloque 1 divide entre cero.',
    ]);
  });
});

describe('lo que puede hacer el lector', () => {
  it('elegir qué warp lanza, si puede', () => {
    const estado = iniciar({ hilosPorBloque: 40, bloques: 3 });
    expect(reducir(estado, { tipo: 'lanzar', warp: 1 }).textos[0]).toContain('El warp 1 lanza la línea 2');
    const negados: [number, string][] = [
      [4, 'El bloque 2 todavía no tiene sitio en ningún SM.'],
      [6, 'Aquí no hay ningún warp 6.'],
      [-1, 'Aquí no hay ningún warp -1.'],
    ];
    for (const [warp, texto] of negados) {
      const paso = reducir(estado, { tipo: 'lanzar', warp });
      expect(paso).toEqual({ estado, textos: [texto] });
      expect(paso.estado).toBe(estado);
    }
    const enBarrera = avanzar(
      iniciar({ fuente: conCuerpo('__syncthreads(); a[0] = 1;'), hilosPorBloque: 64 }),
      1,
    );
    expect(reducir(enBarrera.estado, { tipo: 'lanzar', warp: 0 }).textos).toEqual([
      'El warp 0 espera en la barrera a los demás hilos de su bloque.',
    ]);
    const mitad = avanzar(iniciar({ fuente: conCuerpo('a[0] = 1;'), hilosPorBloque: 64 }), 1);
    expect(reducir(mitad.estado, { tipo: 'lanzar', warp: 0 }).textos).toEqual([
      'Los hilos del warp 0 ya han acabado.',
    ]);
  });

  it('ir hasta el final de un tirón, y repetir sin que el reloj vuelva atrás', () => {
    const final = reducir(iniciar(), terminar);
    expect(final.textos).toEqual([
      'Se lanzan seguidas 10 instrucciones.',
      'El kernel acaba en 10 ciclos, con 10 instrucciones lanzadas y 224 de 320 ranuras ocupadas.',
    ]);
    expect(motorDeSimt.siguiente(final.estado)).toBeNull();
    for (const accion of [terminar, { tipo: 'lanzar', warp: 0 } as const]) {
      expect(reducir(final.estado, accion)).toEqual({
        estado: final.estado,
        textos: ['El kernel ya no tiene nada que lanzar. Puedes repetirlo o cambiar algo.'],
      });
    }
    const otra = reducir(final.estado, repetir);
    expect(otra.textos).toEqual(['Todo listo para ejecutar `pares` con 1 bloque de 32 hilos.']);
    expect(motorDeSimt.reloj?.momento(otra.estado)).toBe(10);
    expect(motorDeSimt.reloj?.momento(avanzar(otra.estado, 2).estado)).toBe(12);
    expect(motorDeSimt.reloj?.describir(12)).toBe('ciclo 12');
  });

  it('un kernel que no acaba se corta, y se puede seguir', () => {
    const paso = reducir(iniciar({ fuente: conCuerpo('for (;;) { a[0]++; }') }), terminar);
    expect(paso.textos).toEqual([
      'Se lanzan seguidas 5000 instrucciones.',
      'Al kernel le queda trabajo después de 5000 instrucciones. Puedes seguir desde aquí.',
    ]);
    expect(motorDeSimt.siguiente(paso.estado)).toEqual({ tipo: 'lanzar', warp: 0 });
    const atascado = reducir(iniciar({ fuente: conCuerpo('for (;;) { }') }), terminar);
    expect(atascado.textos[1]).toContain('El kernel no va a acabar nunca.');
    expect(atascado.textos).toHaveLength(2);
  });

  it('cambiar de kernel a medias dice que el otro se queda sin acabar', () => {
    const narrada = (estado: EstadoDeSimt) =>
      motorDeSimt.reducir(estado, repetir).sucesos.map((suceso) => motorDeSimt.narrar(suceso));
    const texto = 'Todo listo para ejecutar `pares` con 1 bloque de 32 hilos.';
    expect(narrada(iniciar())).toEqual([{ texto }]);
    expect(narrada(avanzar(iniciar(), 3).estado)).toEqual([
      { texto: `${texto} El que estaba en marcha se queda sin acabar.`, piezas: ['contadores'] },
    ]);
    expect(narrada(reducir(iniciar(), terminar).estado)).toEqual([{ texto, piezas: ['contadores'] }]);
  });

  it('escribir otro kernel, y si no se entiende, saber por qué', () => {
    const estado = iniciar();
    expect(reducir(estado, ejecutar({ fuente: KERNELS.sumar, bloques: 2 })).textos).toEqual([
      'Todo listo para ejecutar `sumar` con 2 bloques de 32 hilos.',
    ]);
    const mal = reducir(estado, ejecutar({ fuente: conCuerpo('int x = y;') }));
    expect(mal).toEqual({ estado, textos: ['Línea 2: No hay nada declarado que se llame `y`.'] });
    const vacio = reducir(estado, ejecutar({ fuente: conCuerpo('') })).estado;
    expect(motorDeSimt.siguiente(vacio)).toBeNull();
    expect(cifrasDe(vacio, 'contadores')).toEqual({ 'Ranuras ocupadas': '0 de 0', 'Ranuras perdidas': '0' });
  });

  it.each([
    [{ hilosPorBloque: 0 }, 'Un bloque lleva de 1 a 64 hilos.'],
    [{ hilosPorBloque: 65 }, 'Un bloque lleva de 1 a 64 hilos.'],
    [{ hilosPorBloque: 1.5 }, 'Un bloque lleva de 1 a 64 hilos.'],
    [{ bloques: 0 }, 'La rejilla tiene de 1 a 4 bloques.'],
    [{ bloques: 5, hilosPorBloque: 1 }, 'La rejilla tiene de 1 a 4 bloques.'],
    [{ bloques: 3, hilosPorBloque: 64 }, 'Aquí caben 128 hilos en total, y 3 bloques de 64 son 192.'],
    [{ sms: 0 }, 'La mesa tiene 1 o 2 SM.'],
    [{ sms: 3 }, 'La mesa tiene 1 o 2 SM.'],
    [{ latencia: -1 }, 'Un dato de la memoria global tarda de 0 a 100 ciclos.'],
    [{ latencia: 101 }, 'Un dato de la memoria global tarda de 0 a 100 ciclos.'],
  ])('no ejecuta %o', (cambios, motivo) => {
    const estado = iniciar();
    expect(reducir(estado, ejecutar(cambios))).toEqual({ estado, textos: [motivo] });
    expect(() => iniciar(cambios)).toThrow(motivo);
  });

  it('acepta los extremos', () => {
    for (const cambios of [
      { hilosPorBloque: 64, bloques: 2 },
      { hilosPorBloque: 1, bloques: 4 },
      { sms: 2, latencia: 100 },
    ]) {
      expect(reducir(iniciar(), ejecutar(cambios)).textos[0]).toMatch(/^Todo listo/u);
    }
  });

  it('elegir los datos del primer vector', () => {
    const primero = (datos: Encargo['datos'], hilosPorBloque = 32) =>
      iniciar({ datos, hilosPorBloque }).ejecucion.global[0] ?? [];
    expect(new Set(primero('ceros'))).toEqual(new Set([0]));
    expect(primero('uno-largo').filter((valor) => valor === 2)).toHaveLength(31);
    expect(primero('uno-largo')[5]).toBe(12);
    expect(primero('cadena').slice(0, 3)).toEqual([5, 12, 19]);
    expect(new Set(primero('cadena')).size).toBe(32);
    const azar = primero('azar', 64);
    expect(azar.every((valor) => valor >= 0 && valor <= 15)).toBe(true);
    expect(primero('ordenados', 64)).toEqual([...azar].sort((uno, otro) => uno - otro));
    expect(primero('azar', 3)).toHaveLength(32);
    expect(iniciar().ejecucion.global[1]).toEqual(Array.from({ length: 32 }, () => 0));
  });

  it('describe cada acción antes de hacerla', () => {
    const estado = iniciar();
    const describirla = (accion: AccionDeSimt): string => motorDeSimt.describir(accion, estado);
    expect(describirla({ tipo: 'lanzar', warp: 0 })).toBe(
      'El warp 0 lanza la línea 2, `int i = blockIdx.x * blockDim.x + threadIdx.x`',
    );
    expect(describirla({ tipo: 'lanzar', warp: 3 })).toBe('El warp 3 no tiene nada que lanzar');
    expect(describirla(terminar)).toBe('El kernel sigue hasta el final');
    expect(describirla(repetir)).toBe('El mismo kernel empieza otra vez');
    expect(describirla(ejecutar({ fuente: KERNELS.vueltas, bloques: 2 }))).toBe(
      'Empieza `vueltas` con 2 bloques de 32 hilos',
    );
    expect(describirla(ejecutar({ fuente: 'x' }))).toBe('Un kernel que la mesa no entiende');
  });
});

describe('las piezas', () => {
  const tres = iniciar({ hilosPorBloque: 40, bloques: 3, latencia: 5 });

  it('las de primer nivel', () => {
    expect(motorDeSimt.piezas(tres)).toEqual(['kernel', 'rejilla', 'sm-0', 'memoria-global', 'contadores']);
    expect(motorDeSimt.piezas(iniciar({ sms: 2 }))).toContain('sm-1');
  });

  it('la rejilla, sus bloques y los SM que los ejecutan', () => {
    expect(examinar(tres, 'rejilla')).toMatchObject({
      valor: '3 bloques de 40 hilos',
      partes: ['bloque-0', 'bloque-1', 'bloque-2'],
    });
    expect(examinar(tres, 'bloque-0')).toMatchObject({
      padre: 'rejilla',
      valor: 'En el SM 0',
      partes: ['warp-0', 'warp-1'],
    });
    expect(examinar(tres, 'bloque-2')).toMatchObject({
      valor: 'Espera sitio en un SM',
      partes: ['warp-4', 'warp-5'],
    });
    expect(examinar(tres, 'sm-0')?.relaciones.map(({ tipo, hacia }) => [tipo, hacia])).toEqual([
      ['posee', 'bloque-0'],
      ['posee', 'bloque-1'],
    ]);
    const medio = avanzar(tres, 9).estado;
    expect(examinar(medio, 'sm-0')?.valor).toBe('Ciclo 11');
    expect(cifrasDe(medio, 'sm-0')).toEqual({ 'Ciclos sin lanzar nada': '2' });
    expect(examinar(reducir(tres, terminar).estado, 'bloque-0')?.valor).toBe('Ha acabado');
  });

  it('un warp dice en qué línea va, partido o entero, y qué espera', () => {
    expect(examinar(tres, 'warp-1')).toMatchObject({
      padre: 'bloque-0',
      valor: 'Línea 2, 8 carriles activos',
    });
    expect(examinar(tres, 'warp-4')?.valor).toBe('Espera a que su bloque tenga sitio');
    const leyendo = avanzar(tres, 5).estado;
    expect(cifrasDe(leyendo, 'warp-0')).toEqual({
      'Instrucciones lanzadas': '2',
      'Ranuras ocupadas': '64 de 64',
      'Espera a la memoria': '5 ciclos',
    });
    const partido = avanzar(iniciar(), 4).estado;
    expect(examinar(partido, 'warp-0')).toMatchObject({ valor: 'Línea 6, 16 carriles activos' });
    expect(examinar(partido, 'warp-0')?.explicacion).toContain(
      'partido en 2 grupos, y puede cambiar de uno a otro.',
    );
    const conPila = avanzar(iniciar({ planificacion: 'pila' }), 4).estado;
    expect(examinar(conPila, 'warp-0')?.explicacion).toContain('y uno no empieza hasta que acaba el otro.');
    const final = reducir(tres, terminar).estado;
    expect(examinar(final, 'warp-0')?.valor).toBe('Ha acabado');
    const barrera = avanzar(iniciar({ fuente: conCuerpo('__syncthreads();'), hilosPorBloque: 64 }), 1).estado;
    expect(examinar(barrera, 'warp-0')?.valor).toBe('Espera en la barrera');
    expect(examinar(barrera, 'warp-0/carril-1')?.valor).toBe('Espera en la barrera, en la línea 2');
    const vano = reducir(iniciar({ fuente: conCuerpo('for (;;) { }') }), terminar).estado;
    expect(examinar(vano, 'warp-0')?.valor).toBe(
      'Línea 2, 32 carriles activos, dando vueltas sin que cambie nada',
    );
  });

  it('un carril dice qué hace y cuánto valen sus variables', () => {
    expect(examinar(tres, 'warp-3/carril-7')).toEqual({
      id: 'warp-3/carril-7',
      padre: 'warp-3',
      nombre: 'Carril 7 del warp 3',
      valor: 'Le toca, en la línea 2',
      explicacion:
        'Lleva el hilo 39 del bloque 1. Tiene sus propias variables, pero no puede lanzar nada por su cuenta.',
      cifras: ['`i`', '`x`'].map((nombre) => ({ nombre, valor: 'sin valor', categoria: 'implementacion' })),
      partes: [],
      relaciones: [],
    });
    expect(examinar(tres, 'warp-3/carril-8')).toMatchObject({ valor: 'Sin hilo', cifras: [] });
    const partido = avanzar(iniciar(), 4).estado;
    expect(examinar(partido, 'warp-0/carril-1')?.valor).toBe('Espera su turno, en la línea 9');
    expect(cifrasDe(partido, 'warp-0/carril-1')['`i`']).toBe('1');
    const casi = avanzar(iniciar(), 7).estado;
    expect(examinar(casi, 'warp-0/carril-0')?.valor).toBe('Espera a los demás en la línea 13');
    const alFinal = avanzar(iniciar({ fuente: conCuerpo('if (threadIdx.x) a[threadIdx.x] = 1;') }), 1).estado;
    expect(examinar(alFinal, 'warp-0/carril-0')?.valor).toBe('Espera a los demás al final del kernel');
    expect(examinar(reducir(tres, terminar).estado, 'warp-0/carril-0')?.valor).toBe('Ha acabado');
  });

  it('una instrucción dice cuántas veces se ha lanzado y dónde se juntan sus carriles', () => {
    expect(examinar(tres, 'kernel')).toMatchObject({
      nombre: 'El kernel `pares`',
      valor: '10 instrucciones',
    });
    expect(examinar(tres, 'kernel')?.partes).toHaveLength(10);
    expect(examinar(tres, 'kernel/instruccion-2')).toMatchObject({
      nombre: 'Línea 4: `i % 2 == 0`',
      valor: 'Sin lanzar',
      explicacion: 'Es una condición: aquí se pueden separar los carriles de un warp.',
      relaciones: [{ tipo: 'precede', hacia: 'kernel/instruccion-9' }],
    });
    expect(examinar(tres, 'kernel/instruccion-1')?.explicacion).toBe(
      'La ejecutan a la vez los carriles activos del warp que la lanza. Lee de la memoria global, así que el warp tiene que esperar el dato.',
    );
    const una = avanzar(iniciar(), 4).estado;
    expect(examinar(una, 'kernel/instruccion-3')?.valor).toBe('Lanzada 1 vez');
    expect(cifrasDe(una, 'kernel/instruccion-3')).toEqual({ 'Ranuras ocupadas': '16 de 32' });
    const alFinal = iniciar({ fuente: conCuerpo('if (threadIdx.x) a[threadIdx.x] = 1;') });
    expect(examinar(alFinal, 'kernel/instruccion-0')?.relaciones).toEqual([]);
  });

  it('la memoria, vector a vector y elemento a elemento', () => {
    expect(examinar(tres, 'memoria-global')).toMatchObject({
      valor: '2 vectores',
      partes: ['global-0', 'global-1'],
    });
    expect(examinar(tres, 'global-1')).toMatchObject({ nombre: 'El vector `b`', valor: '120 elementos' });
    expect(examinar(tres, 'global-1/elemento-119')).toMatchObject({ nombre: '`b[119]`', valor: '0' });
    const suma = avanzar(iniciar({ fuente: KERNELS.sumar }), 2).estado;
    expect(examinar(suma, 'bloque-0')?.partes).toEqual(['warp-0', 'bloque-0/compartida-0']);
    expect(examinar(suma, 'bloque-0/compartida-0')).toMatchObject({
      nombre: 'El vector `m` del bloque 0',
      valor: (suma.ejecucion.global[0] ?? []).join(', '),
    });
    // Un `int` suelto es el número de elementos.
    const conNumero = reducir(iniciar({ fuente: conCuerpo('a[threadIdx.x] = n;') }), terminar).estado;
    expect(examinar(conNumero, 'global-0/elemento-3')?.valor).toBe('32');
  });

  it('los contadores suman lo de todos los warps', () => {
    const final = reducir(iniciar({ hilosPorBloque: 40 }), terminar).estado;
    expect(examinar(final, 'contadores')?.valor).toBe('20 instrucciones lanzadas');
    expect(cifrasDe(final, 'contadores')).toEqual({
      'Ranuras ocupadas': '280 de 640',
      'Ranuras perdidas': '360',
      Aprovechado: '43,8 %',
    });
  });

  it('los números largos se escriben como en el resto del libro', () => {
    const fuente = conCuerpo('int x = -20001;\nfor (;;) { a[threadIdx.x] = x; x--; }');
    const { estado, textos } = reducir(iniciar({ fuente, datos: 'ceros' }), terminar);
    const otra = reducir(reducir(estado, terminar).estado, terminar).estado;
    expect(textos[0]).toBe('Se lanzan seguidas 5000 instrucciones.');
    expect(examinar(otra, 'contadores')?.valor).toBe('15\u202F000 instrucciones lanzadas');
    expect(cifrasDe(otra, 'warp-0')['Ranuras ocupadas']).toBe('480\u202F000 de 480\u202F000');
    expect(cifrasDe(estado, 'warp-0/carril-0')['`x`']).toMatch(/^−21\u202F\d{3}$/u);
    expect(examinar(estado, 'global-0/elemento-0')?.valor).toMatch(/^−21\u202F\d{3}$/u);
    expect(motorDeSimt.reloj?.describir(15_000)).toBe('ciclo 15\u202F000');
  });

  it('lo que no existe no se puede examinar', () => {
    for (const id of [
      'nada',
      'sm-1',
      'sm-0/carril-1',
      'bloque-3',
      'bloque-0/compartida-0',
      'bloque-0/carril-0',
      'warp-6',
      'warp-0/carril-32',
      'warp-0/elemento-1',
      'warp-00',
      'warp',
      'global-2',
      'global-2/elemento-0',
      'global-0/elemento-120',
      'global-0/carril-0',
      'kernel-0',
      'kernel/instruccion-10',
      'kernel/linea-1',
      'rejilla/instruccion-1',
    ]) {
      expect(examinar(tres, id), id).toBeNull();
    }
  });
});

describe('los invariantes', () => {
  const roto = (estado: EstadoDeSimt): string[] =>
    motorDeSimt.invariantes
      .filter(({ seCumple, exigible = () => true }) => exigible(estado) && !seCumple(estado))
      .map(({ nombre }) => nombre);
  const conWarp = (estado: EstadoDeSimt, cambios: Partial<EstadoDeSimt['ejecucion']['warps'][number]>) => ({
    ...estado,
    ejecucion: {
      ...estado.ejecucion,
      warps: estado.ejecucion.warps.map((warp) => ({ ...warp, ...cambios })),
    },
  });

  it('cada uno nota el estado que lo incumple', () => {
    const sano = avanzar(iniciar(), 4).estado;
    expect(roto(sano)).toEqual([]);
    const [uno] = sano.ejecucion.warps[0]?.grupos ?? [];
    const [enUnSitio, enCita, porCiclo, turno] = motorDeSimt.invariantes.map(({ nombre }) => nombre);
    expect(roto(conWarp(sano, { grupos: uno === undefined ? [] : [uno] }))).toEqual([enUnSitio]);
    expect(roto(conWarp(sano, { acabados: 1 }))).toContain(enUnSitio);
    expect(roto(conWarp(sano, { acabados: 0xffff_ffff, grupos: [] }))).toEqual([enCita]);
    expect(roto(conWarp(sano, { lanzadas: 3 }))).toEqual([porCiclo]);
    const parado = {
      ...sano,
      ejecucion: { ...sano.ejecucion, parada: { tipo: 'bloqueo', warp: 0 } as const },
    };
    expect(roto(parado)).toEqual([turno]);
    expect(roto({ ...parado, encargo: { ...parado.encargo, planificacion: 'pila' } })).toEqual([]);
  });

  it('un hilo se queda sin turno con la pila, y nunca con planificación por hilo', () => {
    const turno = motorDeSimt.invariantes[3];
    const acabar = (planificacion: Encargo['planificacion']): EstadoDeSimt =>
      reducir(iniciar({ fuente: KERNELS.relevo, datos: 'ceros', planificacion }), terminar).estado;
    expect(turno?.seCumple(acabar('pila'))).toBe(false);
    expect(turno?.seCumple(acabar('por-hilo'))).toBe(true);
  });

  it('dos ramas que se esperan se paran con la pila, se empiece por la que se empiece', () => {
    const alReves = conCuerpo(`int i = threadIdx.x;
if (i != 0) {
  a[0] = 1;
  while (a[1] == 0) {}
} else {
  while (a[0] == 0) {}
  a[1] = 1;
}`);
    for (const fuente of [KERNELS.relevo, alReves]) {
      const acabar = (planificacion: Encargo['planificacion']) =>
        reducir(iniciar({ fuente, datos: 'ceros', planificacion }), terminar).estado.ejecucion.parada;
      expect(acabar('pila')).toEqual({ tipo: 'bloqueo', warp: 0 });
      expect(acabar('por-hilo')).toBeNull();
    }
  });
});

describe('las escenas de simt', () => {
  const respuesta = (id: string) => {
    const escena = mesaDeSimt.escenarios.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`no hay escena ${id}`);
    const resultado = responderEscena(mesaDeSimt.motor, escena);
    if (resultado?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    return [escena.prediccion?.opciones[resultado.opcion], resultado.explicacion];
  };

  it.each([
    ['de-la-rejilla-al-hilo', 'Seis', 'le quedan 8 hilos para otro, así que son 6 warps'],
    ['una-orden-para-treinta-y-dos', 'Tres', 'El warp lanza 3'],
    ['pares-e-impares', 'El de pares e impares', '20 instrucciones, con el 70 % de las ranuras ocupadas'],
    ['el-bucle-del-mas-lento', 'Doce, las del más lento', '12 vueltas'],
    ['juntar-a-los-iguales', 'Sí, menos', '96 instrucciones y el 51 %'],
    ['esperarse-unos-a-otros', 'Solo en la que planifica por hilo', 'después de 4 instrucciones'],
    ['latencia-oculta', 'Lo mismo, o casi', '417 ciclos para 17 instrucciones'],
    ['latencia-oculta', 'Lo mismo, o casi', '456 ciclos para 68'],
    ['arbol-de-reduccion', 'Uno', 'En las 5 vueltas suman 16, 8, 4, 2 y 1 carriles: 31 sumas'],
  ])('«%s» se contesta «%s»', (id, opcion, dicho) => {
    const [elegida, explicacion] = respuesta(id);
    expect(elegida).toBe(opcion);
    expect(explicacion).toContain(dicho);
  });

  it('acaban en la libre, y todas caben en su horizonte', () => {
    expect(mesaDeSimt.escenarios.at(-1)?.id).toBe('libre');
    for (const { id, configuracion, comparar, horizonte } of mesaDeSimt.escenarios) {
      for (const una of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])]) {
        const { estado } = avanzar(motorDeSimt.iniciar(una), horizonte);
        expect(motorDeSimt.siguiente(estado), id).toBeNull();
      }
    }
  });
});

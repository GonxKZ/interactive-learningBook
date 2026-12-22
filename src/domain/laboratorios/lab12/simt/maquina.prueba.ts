import { describe, expect, it } from 'vitest';
import { analizar } from './lenguaje/analizar.ts';
import { cicloDe, lanzadasDe, lanzar, haAcabado, ocupadasDe, preparar, warpQueToca } from './maquina.ts';
import type { Ejecucion, Ocurrido, Preparacion } from './maquina.ts';

const TODOS = 0xffff_ffff;

function lista(cuerpo: string, cambios: Partial<Preparacion> = {}): Ejecucion {
  const analisis = analizar(`__global__ void f(int *a, int *b) { int i = threadIdx.x; ${cuerpo} }`);
  if (!analisis.ok) throw new Error(analisis.error.mensaje);
  const vector = Array.from({ length: 128 }, (_, posicion) => posicion);
  return preparar({
    kernel: analisis.kernel,
    planificacion: 'por-hilo',
    latencia: 0,
    hilosPorBloque: 32,
    bloques: 1,
    sms: 1,
    global: [vector, vector.map(() => 0)],
    parametros: [],
    ...cambios,
  });
}

/** Ejecuta hasta el final y devuelve cómo queda y todo lo que ha pasado. */
function hastaElFinal(inicio: Ejecucion): { final: Ejecucion; ocurrido: readonly Ocurrido[] } {
  let final = inicio;
  const ocurrido: Ocurrido[] = [];
  for (let paso = 0; !haAcabado(final); paso += 1) {
    const warp = warpQueToca(final);
    const avance = warp === null ? null : lanzar(final, warp);
    if (avance === null || paso > 5000) throw new Error('se queda parado sin decir por qué');
    final = avance.ejecucion;
    ocurrido.push(...avance.ocurrido);
  }
  return { final, ocurrido };
}

/** Instrucción y máscara de todo lo lanzado, en orden: «2:0000ffff». */
const lanzado = (ocurrido: readonly Ocurrido[]): string[] =>
  ocurrido.flatMap((suceso) =>
    suceso.tipo === 'lanzada'
      ? [`${suceso.instruccion}:${suceso.mascara.toString(16).padStart(8, '0')}`]
      : [],
  );

const b = ({ final }: { final: Ejecucion }, cuantos = 4): readonly number[] =>
  (final.global[1] ?? []).slice(0, cuantos);

describe('una condición', () => {
  it('parte el warp, ejecuta primero a los que la cumplen y los junta después', () => {
    const historia = hastaElFinal(lista('if (i < 16) b[i] = 1; else b[i] = 2; b[i] += 5;'));
    expect(lanzado(historia.ocurrido)).toEqual([
      '0:ffffffff',
      '1:ffffffff',
      '2:0000ffff',
      '3:ffff0000',
      '4:ffffffff',
    ]);
    expect(historia.ocurrido.filter(({ tipo }) => tipo !== 'lanzada')).toEqual([
      { tipo: 'separados', warp: 0, instruccion: 1, si: 0xffff, no: 0xffff_0000, cita: 4 },
      { tipo: 'juntos', warp: 0, instruccion: 4, mascara: TODOS },
      { tipo: 'hilos-acabados', warp: 0, mascara: TODOS },
      { tipo: 'bloque-acabado', bloque: 0, entra: null },
    ]);
    expect((historia.final.global[1] ?? []).slice(14, 18)).toEqual([6, 6, 7, 7]);
    expect([lanzadasDe(historia.final), ocupadasDe(historia.final), cicloDe(historia.final)]).toEqual([
      5, 128, 5,
    ]);
    expect(historia.final.cuentas).toEqual(
      [32, 32, 16, 16, 32].map((ocupadas) => ({ lanzadas: 1, ocupadas })),
    );
  });

  it('no parte nada si todos van por el mismo sitio', () => {
    const si = hastaElFinal(lista('if (i >= 0) b[i] = 1; else b[i] = 2;'));
    expect(lanzado(si.ocurrido)).toEqual(['0:ffffffff', '1:ffffffff', '2:ffffffff']);
    const no = hastaElFinal(lista('if (i < 0) b[i] = 1; else b[i] = 2;'));
    expect(lanzado(no.ocurrido)).toEqual(['0:ffffffff', '1:ffffffff', '3:ffffffff']);
    expect([...si.ocurrido, ...no.ocurrido].some(({ tipo }) => tipo === 'separados')).toBe(false);
  });

  it('dentro de otra, junta primero a los de dentro', () => {
    const { ocurrido } = hastaElFinal(lista('if (i < 16) { if (i < 8) b[i] = 1; b[i] += 1; } b[i] += 2;'));
    expect(lanzado(ocurrido).slice(1)).toEqual([
      '1:ffffffff',
      '2:0000ffff',
      '3:000000ff',
      '4:0000ffff',
      '5:ffffffff',
    ]);
  });

  it('quien vuelve antes no hace esperar a nadie', () => {
    const { ocurrido, final } = hastaElFinal(
      lista('if (i < 16) { if (i < 8) return; b[i] = 1; } b[i] += 2;'),
    );
    expect(lanzado(ocurrido).slice(1)).toEqual([
      '1:ffffffff',
      '2:0000ffff',
      '3:000000ff',
      '4:0000ff00',
      '5:ffffff00',
    ]);
    expect(final.warps[0]?.acabados).toBe(TODOS);
    const todosFuera = hastaElFinal(lista('if (i < 16) { if (i < 8) return; else return; } b[i] = 2;'));
    expect(lanzado(todosFuera.ocurrido).at(-1)).toBe('5:ffff0000');
  });
});

describe('un bucle', () => {
  it('sigue mientras quede alguien dentro, y todos salen juntos', () => {
    const historia = hastaElFinal(lista('int k = 0; while (k < i % 4) k++; b[i] = k;'));
    expect(lanzado(historia.ocurrido).slice(2)).toEqual([
      '2:ffffffff',
      '3:eeeeeeee',
      '2:eeeeeeee',
      '3:cccccccc',
      '2:cccccccc',
      '3:88888888',
      '2:88888888',
      '4:ffffffff',
    ]);
    expect(b(historia, 6)).toEqual([0, 1, 2, 3, 0, 1]);
    // Todas las vueltas comparten la cita de la salida.
    expect(historia.final.warps[0]?.citas).toHaveLength(1);
  });

  it('usa otra vez el hueco de una cita que ya se cerró', () => {
    const { final } = hastaElFinal(
      lista('for (int k = 0; k < 5; k++) { if (i % 2) b[i] += 1; else b[i] += 2; }'),
    );
    expect(final.warps[0]?.citas).toHaveLength(1);
    expect((final.global[1] ?? []).slice(0, 2)).toEqual([10, 5]);
  });

  it('quien sale con `break` espera a la salida', () => {
    const { ocurrido } = hastaElFinal(lista('for (;;) { if (i < 8) break; b[i]++; break; } b[i] += 3;'));
    expect(lanzado(ocurrido).slice(2)).toEqual([
      '2:ffffffff',
      '3:000000ff',
      '4:ffffff00',
      '5:ffffff00',
      '6:ffffffff',
    ]);
  });
});

describe('las instrucciones', () => {
  it('leen todos antes de que escriba nadie', () => {
    const historia = hastaElFinal(lista('a[i] = a[(i + 1) % 32]; a[i] += a[(i + 1) % 32]; b[i] = a[i];'));
    expect(b(historia, 3)).toEqual([1 + 2, 2 + 3, 3 + 4]);
  });

  it('un atómico atiende a los carriles de uno en uno', () => {
    const historia = hastaElFinal(lista('b[i] = atomicAdd(&a[0], 2); atomicAdd(&a[1], 1);'));
    expect(b(historia)).toEqual([0, 2, 4, 6]);
    expect((historia.final.global[0] ?? []).slice(0, 2)).toEqual([64, 33]);
  });

  it('si varios escriben en el mismo sitio, queda el del número más bajo', () => {
    expect(b(hastaElFinal(lista('b[0] = i;')), 1)).toEqual([0]);
    expect(b(hastaElFinal(lista('if (i > 4) b[i % 4] = i;')))).toEqual([8, 5, 6, 7]);
  });

  it('conocen el hilo, el bloque y sus tamaños', () => {
    const historia = hastaElFinal(
      lista('b[blockIdx.x * blockDim.x + i] = blockIdx.x * 1000 + i * 10 + gridDim.x;', {
        hilosPorBloque: 40,
        bloques: 3,
      }),
    );
    expect(historia.final.global[1]?.[39]).toBe(393);
    expect(historia.final.global[1]?.[40]).toBe(1003);
    expect(historia.final.global[1]?.[119]).toBe(2393);
  });

  it.each([
    ['b[i + 100] = 1;', 28, 'usa el elemento 128, que no existe en ese vector'],
    ['b[i] = 10 / (i - 3);', 3, 'divide entre cero'],
    ['if (a[i - 1]) b[i] = 1;', 0, 'usa el elemento -1, que no existe en ese vector'],
    ['atomicAdd(&b[i * 100], 1);', 2, 'usa el elemento 200, que no existe en ese vector'],
    ['i <<= i + 1;', 31, 'desplaza un `int` 32 bits'],
    ['b[i * 5] += 1;', 26, 'usa el elemento 130, que no existe en ese vector'],
  ])('«%s» para el kernel en el carril %i', (cuerpo, carril, que) => {
    const { final } = hastaElFinal(lista(cuerpo));
    expect(final.parada).toEqual({ tipo: 'averia', warp: 0, carril, que });
    expect(warpQueToca(final)).toBeNull();
    expect(lanzar(final, 0)).toBeNull();
  });
});

describe('la barrera', () => {
  it('se abre cuando han llegado todos los hilos del bloque, y solo de ese bloque', () => {
    const { ocurrido } = hastaElFinal(
      lista('__syncthreads(); b[i] = 1;', { hilosPorBloque: 64, bloques: 2 }),
    );
    const orden = ocurrido.flatMap((suceso) => {
      if (suceso.tipo === 'barrera-abierta') return [`abre ${suceso.bloque}`];
      return suceso.tipo === 'en-barrera' ? [`llega ${suceso.warp}`] : [];
    });
    expect(orden).toEqual(['llega 0', 'llega 1', 'abre 0', 'llega 2', 'llega 3', 'abre 1']);
  });

  it('no espera a los hilos que ya han acabado', () => {
    const { final } = hastaElFinal(lista('if (i < 5) return; __syncthreads(); b[i] = 1;'));
    expect(final.parada).toBeNull();
    expect((final.global[1] ?? []).slice(3, 7)).toEqual([0, 0, 1, 1]);
  });

  it('espera a los que van a salir por un `return`, y sigue cuando se han ido', () => {
    const alReves = hastaElFinal(lista('if (i >= 5) { __syncthreads(); return; } return;'));
    expect(alReves.final.parada).toBeNull();
    const conBucle =
      'if (i < 12) { for (int k = 0; k < 3; k++) b[i] += k; return; } __syncthreads(); b[i] = 9;';
    const { final } = hastaElFinal(lista(conBucle));
    expect(final.parada).toBeNull();
    expect((final.global[1] ?? []).slice(10, 14)).toEqual([3, 3, 9, 9]);
  });

  it('con pila, el primer grupo se para antes de la barrera para que los demás puedan irse', () => {
    for (const cuerpo of ['if (i >= 5) b[i] = 3; else return;', 'if (i < 5) return;']) {
      const { final } = hastaElFinal(
        lista(`${cuerpo} __syncthreads(); b[i] = 9;`, { planificacion: 'pila' }),
      );
      expect(final.parada).toBeNull();
      expect((final.global[1] ?? []).slice(3, 7)).toEqual([0, 0, 9, 9]);
    }
  });

  it('no espera a los warps que ya han acabado', () => {
    const { final } = hastaElFinal(
      lista('if (i / 32 == 0) __syncthreads(); b[i] = 1;', { hilosPorBloque: 64 }),
    );
    expect(final.parada).toBeNull();
    expect(final.cuentas.map(({ lanzadas }) => lanzadas).slice(1)).toEqual([2, 1, 2]);
  });

  it('dentro de un `if` que no todos toman, para el kernel sin decir qué pasaría', () => {
    for (const planificacion of ['pila', 'por-hilo'] as const) {
      const { final, ocurrido } = hastaElFinal(
        lista('if (i < 5) __syncthreads(); b[i] = 1;', { planificacion }),
      );
      const parada = {
        tipo: 'barrera-a-medias',
        warp: 0,
        instruccion: 2,
        llegan: 0b11111,
        vivos: 0xffff_ffff,
      };
      expect(final.parada).toEqual(parada);
      expect(ocurrido.at(-1)).toEqual({ tipo: 'parada', parada });
    }
  });

  it('para el kernel si unos esperan en una barrera y otros en otra, sean o no del mismo warp', () => {
    for (const condicion of ['i / 32 == 0', 'i & 1']) {
      const { final } = hastaElFinal(
        lista(`if (${condicion}) __syncthreads(); else __syncthreads();`, { hilosPorBloque: 64 }),
      );
      expect(final.parada).toMatchObject({ tipo: 'barreras-distintas', bloque: 0 });
      expect(final.parada).toHaveProperty('instrucciones', expect.arrayContaining([2, 3]));
    }
  });

  it('si un warp entero espera en la barrera a otro que da vueltas, el que no acaba es el que da vueltas', () => {
    const { final } = hastaElFinal(
      lista('if (i / 32 == 0) __syncthreads(); else while (b[0] == 0) { }', { hilosPorBloque: 64 }),
    );
    expect(final.parada).toEqual({ tipo: 'bloqueo', warp: 1 });
  });
});

describe('las dos planificaciones', () => {
  const AVISO = 'if (i == 0) { while (b[0] == 0) { } b[1] = 7; } else b[0] = 1;';

  it('con pila, quien espera a su propio warp no acaba nunca', () => {
    const { final } = hastaElFinal(lista(AVISO, { planificacion: 'pila' }));
    expect(final.parada).toEqual({ tipo: 'bloqueo', warp: 0 });
    expect(b({ final }, 2)).toEqual([0, 0]);
  });

  it('por hilo, el que da vueltas deja pasar a los demás', () => {
    const { final, ocurrido } = hastaElFinal(lista(AVISO));
    expect(final.parada).toBeNull();
    expect(b({ final }, 2)).toEqual([1, 7]);
    // Con una lectura corriente no cede el turno: pasan los demás porque a él ya no le cambia nada.
    expect(ocurrido.filter(({ tipo }) => tipo === 'cede')).toEqual([]);
    const conAtomico = hastaElFinal(
      lista('if (i == 0) { while (atomicMax(&b[0], 0) == 0) { } b[1] = 7; } else b[0] = 1;'),
    );
    expect(b(conAtomico, 2)).toEqual([1, 7]);
    expect(conAtomico.ocurrido).toContainEqual({ tipo: 'cede', warp: 0, mascara: 1 });
  });

  it('por hilo va antes la rama con menos carriles; con pila, la que cumple la condición', () => {
    const separados = (condicion: string, planificacion: 'por-hilo' | 'pila'): string[] =>
      lanzado(
        hastaElFinal(lista(`if (${condicion}) b[i] = 1; else b[i] = 2;`, { planificacion })).ocurrido,
      ).slice(-2);
    const [tres, veintinueve] = ['00000007', 'fffffff8'];
    expect(separados('i < 3', 'por-hilo')).toEqual([`2:${tres}`, `3:${veintinueve}`]);
    expect(separados('i >= 3', 'por-hilo')).toEqual([`3:${tres}`, `2:${veintinueve}`]);
    expect(separados('i >= 3', 'pila')).toEqual([`2:${veintinueve}`, `3:${tres}`]);
    // Con los mismos por las dos, la que cumple la condición.
    expect(separados('i >= 16', 'por-hilo')).toEqual(['2:ffff0000', '3:0000ffff']);
  });

  it('con pila, sí acaba si quien avisa va en otro warp', () => {
    const { final } = hastaElFinal(
      lista('if (i < 32) { while (b[0] == 0) { } b[1] = 7; } else b[0] = 1;', {
        planificacion: 'pila',
        hilosPorBloque: 64,
      }),
    );
    expect(final.parada).toBeNull();
    expect(b({ final }, 2)).toEqual([1, 7]);
  });

  it('un bucle que nadie puede parar se nota con cualquiera de las dos', () => {
    for (const planificacion of ['pila', 'por-hilo'] as const) {
      expect(hastaElFinal(lista('while (1) { }', { planificacion })).final.parada?.tipo).toBe('bloqueo');
      expect(
        hastaElFinal(lista('if (i < 3) while (1) { } else while (2) { }', { planificacion })).final.parada
          ?.tipo,
      ).toBe('bloqueo');
    }
  });
});

describe('los SM', () => {
  it('reparten los bloques y dejan entrar a otro cuando acaba uno', () => {
    const inicio = lista('b[i] = 1;', { bloques: 5, sms: 2 });
    expect(inicio.bloques.map(({ sm }) => sm)).toEqual([0, 1, 0, 1, null]);
    expect(lanzar(inicio, 4)).toBeNull();
    const { final, ocurrido } = hastaElFinal(inicio);
    expect(final.bloques.map(({ sm }) => sm)).toEqual([0, 1, 0, 1, 0]);
    const entradas = ocurrido.flatMap((suceso) => (suceso.tipo === 'bloque-acabado' ? [suceso.entra] : []));
    expect(entradas).toEqual([4, null, null, null, null]);
    expect(final.sms.map(({ ciclo }) => ciclo)).toEqual([6, 4]);
  });

  it('mientras un warp espera a la memoria, lanza otro', () => {
    const solo = hastaElFinal(lista('i = a[i]; i = a[i];', { latencia: 10 })).final;
    expect([cicloDe(solo), solo.sms[0]?.vacios]).toEqual([13, 10]);
    const cuatro = hastaElFinal(
      lista('i = a[i]; i = a[i];', { latencia: 10, hilosPorBloque: 64, bloques: 2 }),
    );
    expect([cicloDe(cuatro.final), cuatro.final.sms[0]?.vacios]).toEqual([19, 7]);
    const esperas = cuatro.ocurrido.flatMap((suceso) => (suceso.tipo === 'lanzada' ? [suceso.espera] : []));
    expect(esperas.slice(3, 6)).toEqual([null, 15, 16]);
  });

  it('solo hacen esperar las lecturas de la memoria global', () => {
    const sinEspera = hastaElFinal(
      lista('b[i] = i; __shared__ int m[32]; m[i] += 1; i = m[i];', { latencia: 10 }),
    ).final;
    expect(cicloDe(sinEspera)).toBe(4);
    for (const cuerpo of [
      'b[i] += 1; i = 0;',
      'atomicAdd(&b[0], 1); i = 0;',
      'if (a[i] >= 0) i = 0;',
      'b[a[i]] = 1; i = 0;',
    ]) {
      expect(cicloDe(hastaElFinal(lista(cuerpo, { latencia: 10 })).final), cuerpo).toBe(13);
    }
  });

  it('un kernel vacío ya ha acabado', () => {
    const analisis = analizar('__global__ void nada() { }');
    if (!analisis.ok) throw new Error('no se entiende');
    const vacio = preparar({
      kernel: analisis.kernel,
      planificacion: 'pila',
      latencia: 0,
      hilosPorBloque: 1,
      bloques: 1,
      sms: 1,
      global: [],
      parametros: [],
    });
    expect(haAcabado(vacio)).toBe(true);
    expect(warpQueToca(vacio)).toBeNull();
  });
});

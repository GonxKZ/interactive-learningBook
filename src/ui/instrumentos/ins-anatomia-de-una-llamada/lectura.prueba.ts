import { describe, expect, it } from 'vitest';
import {
  dar,
  iniciar,
  REGISTROS,
  vueltaDe,
} from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import type {
  Configuracion,
  Estado,
  Registro,
} from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import { examinar } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/piezas.ts';
import {
  aDondeMirar,
  bytesALaVista,
  comoVaElPrograma,
  comprobacionesDe,
  enLaCasilla,
  escritas,
  legible,
  loQueHaceElNucleo,
  marcaDe,
  memoriaPartida,
  pataDe,
} from './lectura.ts';

const SALUDO: Configuracion = {
  peticion: 'write',
  descriptor: 1,
  direccion: 'texto',
  cuantos: 5,
  desconfia: true,
};

/** Los estados por los que pasa una petición, del primero al último. */
function historia(cambios: Partial<Configuracion> = {}): readonly Estado[] {
  const estados = [iniciar({ ...SALUDO, ...cambios })];
  for (let ultimo = estados[0]; ultimo !== undefined && !ultimo.terminado;) {
    ultimo = dar(ultimo).estado;
    estados.push(ultimo);
  }
  return estados;
}

const alFinal = (cambios: Partial<Configuracion> = {}): Estado => historia(cambios).at(-1) ?? iniciar(SALUDO);

/** Las marcas de cada paso, en tres letras: bien, mal o sin mirar. */
const marcas = (cambios?: Partial<Configuracion>): readonly string[] => {
  const letra = { bien: 'b', mal: 'm' };
  const vistas = historia(cambios).map((estado) => {
    const { numero, descriptor, direccion } = comprobacionesDe(estado);
    return [numero, descriptor, direccion].map((marca) => (marca === null ? '·' : letra[marca])).join('');
  });
  return vistas.filter((una, lugar) => una !== vistas[lugar - 1]);
};

describe('lo que mira el núcleo', () => {
  it.for([
    ['todo bien', {}, ['···', 'b··', 'bb·', 'bbb']],
    ['un número que no existe', { peticion: 'inventada', descriptor: 7 }, ['···', 'm··']],
    ['un descriptor cerrado', { descriptor: 7, direccion: 'ocho' }, ['···', 'b··', 'bm·']],
    ['una dirección del núcleo', { direccion: 'nucleo' }, ['···', 'b··', 'bb·', 'bbm']],
    ['una dirección de nadie', { direccion: 'ocho' }, ['···', 'b··', 'bb·', 'bbm']],
    [
      'si se fía, la dirección se queda sin mirar',
      { direccion: 'nucleo', desconfia: false },
      ['···', 'b··', 'bb·'],
    ],
    ['si se fía y se estrella', { direccion: 'ocho', desconfia: false }, ['···', 'b··', 'bb·']],
    ['una petición sin argumentos', { peticion: 'getpid' }, ['···', 'b··']],
    ['una petición de la que no se vuelve', { peticion: 'exit' }, ['···', 'b··']],
  ] satisfies readonly (readonly [string, Partial<Configuracion>, readonly string[]])[])(
    '%s',
    ([, cambios, esperadas]) => {
      expect(marcas(cambios)).toEqual(esperadas);
    },
  );
});

describe('la memoria del programa', () => {
  it('no señala nada hasta que `rsi` y `rdx` dicen de dónde y cuánto', () => {
    const senalados = historia().map((estado) => memoriaPartida(estado).senalados);
    expect(senalados.slice(0, 4)).toEqual(['', '', '', 'hola⏎']);
  });

  it('lo señalado puede pasar de lo escrito, y entonces coge ceros', () => {
    const { senalados, escritos, ceros } = memoriaPartida(alFinal({ cuantos: 50 }));
    expect(senalados).toBe(`hola⏎clave=tortilla⏎${'0'.repeat(50 - 20)}`);
    expect(escritos).toBe('');
    expect(ceros).toBe('0'.repeat(bytesALaVista({ ...SALUDO, cuantos: 50 }) - 50));
  });

  it.for([0, 5, 19, 20, 50, 5000])('con %i pedidos se dibujan siempre los mismos bytes', (cuantos) => {
    const { senalados, escritos, ceros, sigue } = memoriaPartida(alFinal({ cuantos }));
    const aLaVista = bytesALaVista({ ...SALUDO, cuantos });
    expect(senalados + escritos + ceros).toHaveLength(aLaVista);
    expect(senalados).toHaveLength(Math.min(cuantos, aLaVista));
    expect(sigue).toBe(cuantos > aLaVista);
  });

  it('una dirección de otro sitio no señala nada de aquí', () => {
    expect(memoriaPartida(alFinal({ direccion: 'nucleo', cuantos: 5000 }))).toMatchObject({
      senalados: '',
      sigue: false,
    });
  });
});

describe('lo que se lee', () => {
  it('los bytes que han viajado enseñan el salto de línea y cuentan los ceros', () => {
    expect(legible('hola\n')).toEqual({ texto: 'hola⏎', ceros: 0 });
    expect(legible('a\n\0\0\0')).toEqual({ texto: 'a⏎', ceros: 3 });
    expect(legible('')).toEqual({ texto: '', ceros: 0 });
  });

  it('las direcciones van en hexadecimal; los números, no', () => {
    const estado = alFinal({ descriptor: 7 });
    expect(enLaCasilla(estado, 'rsi')).toBe('0x402000');
    expect(enLaCasilla(estado, 'rax')).toBe('−9');
    expect(enLaCasilla(iniciar(SALUDO), 'rcx')).toBe('0');
  });

  it('`rsp` pasa de una pila a la otra y vuelve', () => {
    const seguidos = historia().map((estado) => enLaCasilla(estado, 'rsp'));
    expect(seguidos.filter((una, lugar) => una !== seguidos[lugar - 1])).toEqual([
      '0x7fffffffd6e0',
      '0xffffc90000ab8000',
      '0x7fffffffd6e0',
    ]);
  });

  it('el programa corre, espera, mira la respuesta y la recibe', () => {
    const seguidos = historia().map(comoVaElPrograma);
    expect([...new Set(seguidos)]).toEqual(['corre', 'espera', 'mira', 'recibe']);
    expect(comoVaElPrograma(alFinal({ peticion: 'exit' }))).toBe('acaba');
    expect(comoVaElPrograma(alFinal({ direccion: 'ocho', desconfia: false }))).toBe('nadie');
  });

  it('del núcleo se dice qué hace, sin repetir quién es', () => {
    const dicho = historia().map(loQueHaceElNucleo);
    expect(dicho[0]).toBe('parado');
    expect(dicho).toContain('cambia de pila');
    expect(dicho).toContain('vuelve al programa');
    expect(loQueHaceElNucleo(alFinal({ direccion: 'ocho', desconfia: false }))).toBe('estrellado');
  });
});

describe('las patas del chip', () => {
  const alCruzar = (cambios: Partial<Configuracion> = {}): Estado =>
    historia(cambios).find(({ tarea }) => tarea === 'cambiar-de-pila') ?? iniciar(SALUDO);
  const patas = (estado: Estado): Readonly<Partial<Record<Registro, string>>> =>
    Object.fromEntries(
      REGISTROS.flatMap((registro) => {
        const pata = pataDe(estado, registro);
        return pata === null ? [] : [[registro, `${pata.hacia}, ${pata.toca ?? 'en el aire'}`]];
      }),
    );

  it('al empezar solo toca algo `rsp`, que ya venía puesto', () => {
    expect(patas(iniciar(SALUDO))).toEqual({ rsp: 'arriba, programa' });
  });

  it('cada registro llega a lo suyo, a un lado y a otro del muro', () => {
    expect(patas(alCruzar())).toEqual({
      rax: 'abajo, nucleo/tabla',
      rdi: 'abajo, nucleo/descriptores',
      rsi: 'arriba, memoria',
      rdx: 'arriba, memoria',
      rcx: 'arriba, programa',
      rsp: 'arriba, programa',
    });
  });

  it('si el número no lleva a ninguna parte, la pata se queda en el aire', () => {
    expect(patas(alCruzar({ peticion: 'inventada', descriptor: 7, direccion: 'ocho' }))).toEqual({
      rax: 'abajo, en el aire',
      rdi: 'abajo, en el aire',
      rsi: 'arriba, en el aire',
      rcx: 'arriba, programa',
      rsp: 'arriba, programa',
    });
  });

  it('con una dirección del núcleo, `rsi` y `rdx` van hacia abajo', () => {
    expect(patas(alCruzar({ direccion: 'nucleo' }))).toMatchObject({
      rsi: 'abajo, nucleo',
      rdx: 'abajo, nucleo',
    });
  });

  it('`rsp` cambia de pata cuando el núcleo cambia de pila', () => {
    const suyas = historia().map((estado) => pataDe(estado, 'rsp')?.hacia);
    expect(suyas.filter((una, lugar) => una !== suyas[lugar - 1])).toEqual(['arriba', 'abajo', 'arriba']);
  });

  it('la respuesta que llega en `rax` no señala nada', () => {
    expect(pataDe(alFinal(), 'rax')).toBeNull();
    expect(pataDe(alFinal({ descriptor: 7 }), 'rax')).toBeNull();
  });

  it('lo que toca cada pata es lo que dice su ficha', () => {
    for (const estado of [...historia(), ...historia({ direccion: 'nucleo', descriptor: 2 })]) {
      for (const registro of REGISTROS) {
        const toca = pataDe(estado, registro)?.toca;
        if (toca === undefined || toca === null) continue;
        expect(examinar(estado, `registro-${registro}`)?.relaciones.map(({ hacia }) => hacia)).toContain(
          toca,
        );
      }
    }
  });
});

describe('las marcas de los registros', () => {
  it('se ponen en el orden en que mira el núcleo', () => {
    const puestas = historia().map((estado) =>
      (['rax', 'rdi', 'rsi'] as const).filter((registro) => marcaDe(estado, registro) === 'bien').join(' '),
    );
    expect(puestas.filter((una, lugar) => una !== puestas[lugar - 1])).toEqual([
      '',
      'rax',
      'rax rdi',
      'rax rdi rsi',
      'rdi rsi',
    ]);
  });

  it('la que falla se queda en su registro', () => {
    expect(marcaDe(alFinal({ descriptor: 7 }), 'rdi')).toBe('mal');
    expect(marcaDe(alFinal({ direccion: 'ocho' }), 'rsi')).toBe('mal');
  });
});

describe('el programa', () => {
  it('una dirección del núcleo se escribe con puntos suspensivos, y las demás instrucciones, enteras', () => {
    expect(escritas({ ...SALUDO, direccion: 'nucleo' })).toEqual([
      'movl $1, %edi',
      'movq $0xffff…0000, %rsi',
      'movl $5, %edx',
      'movl $1, %eax',
      'syscall',
    ]);
    expect(escritas(SALUDO)[1]).toBe('leaq texto(%rip), %rsi');
  });

  it('vuelve a la dirección que hay en `rcx`', () => {
    for (const peticion of ['write', 'getpid', 'exit', 'inventada'] as const) {
      const cruzado = alFinal({ peticion });
      expect(cruzado.registros.rcx).toBe(vueltaDe({ ...SALUDO, peticion }));
    }
  });
});

describe('lo que hay que ver cuando no cabe todo', () => {
  const donde = (cambios: Partial<Configuracion>) =>
    historia(cambios).map((estado, paso, todos) =>
      aDondeMirar(estado, estado.pantalla !== (todos[paso - 1]?.pantalla ?? '')),
    );

  it('se va con quien trabaja, y a la pantalla cuando se escribe y al final', () => {
    const sitios = donde({ direccion: 'nucleo', desconfia: false, cuantos: 22 });
    expect(sitios.filter((sitio, paso) => sitio !== sitios[paso - 1])).toEqual([
      'programa',
      'nucleo',
      'pantalla',
      'nucleo',
      'programa',
      'pantalla',
    ]);
  });

  it('si no ha salido nada, acaba en el programa, que es donde se ve la respuesta', () => {
    expect(donde({ descriptor: 7 }).at(-1)).toBe('programa');
    expect(donde({ direccion: 'ocho', desconfia: false }).at(-1)).toBe('nucleo');
  });
});

import { describe, expect, it, vi } from 'vitest';
import lamina from '#contenido/laminas/lam-pila-en-una-llamada/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  PASOS,
  quieto,
  REPOSO,
  trasEjecutar,
} from '#contenido/laminas/lam-pila-en-una-llamada/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-pila-en-una-llamada/montaje.ts';
import { valorDe } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import { mesaDeLaPila, TECHO } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import { RSP } from '#dominio/instrumentos/ins-pila-paso-a-paso/marcos.ts';
import { SALUDA_CON_CANARIO } from '#dominio/instrumentos/ins-pila-paso-a-paso/programas.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const todos: readonly Estado[] = Object.values(PASOS).flat();
const paso = estadoDelPaso;
const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const letrasDe = (estado: Estado, fila: number): string =>
  Array.from(
    { length: 8 },
    (_, lugar) => solido(estado, `byte-${fila}-${7 - lugar}`)?.impresos?.[0]?.texto ?? '??',
  ).join('');
const con = (estado: Estado, pieza: string): readonly string[] =>
  montaje(estado).solidos.flatMap((uno) => (uno.pieza === pieza ? [uno.id] : []));

/** Lo que acaba de cambiar. La línea que toca también lleva luz, y no cuenta. */
const conLuz = (estado: Estado): readonly string[] =>
  montaje(estado)
    .solidos.filter(({ pieza, luz = 0 }) => pieza !== 'codigo' && luz > 0)
    .map(({ id }) => id);

describe('los pasos', () => {
  it('hay un estado por cada paso de cada recorrido', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, estados]) => [id, estados.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });
  it('enseñan la instrucción de la que hablan', () => {
    const toca = (recorrido: keyof typeof PASOS): readonly (string | undefined)[] =>
      PASOS[recorrido].map(
        (estado) =>
          montaje(estado).solidos.find((uno) => uno.pieza === 'codigo' && uno.luz === 1)?.impresos?.[0]
            ?.texto,
      );
    expect(toca('entrar')[0]).toBe('call saluda');
    expect(toca('volver').slice(1, 4)).toEqual(['je intacto', 'ret', 'movl $0, %eax']);
    expect(toca('desbordar')[0]).toBe('syscall');
    expect(toca('desbordar')[4]).toBe('movl $134, %edi');
  });
});

describe('el montaje', () => {
  it('tiene algún sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = todos.flatMap((estado) =>
      montaje(estado).solidos.map(({ pieza }) => pieza ?? 'ninguna'),
    );
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });
  it('no repite nombres en ningún paso', () => {
    for (const estado of todos) {
      const ids = montaje(estado).solidos.map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it('conserva los 112 bytes, las líneas y las tarjetas en todos los pasos', () => {
    const fijos = (estado: Estado): readonly string[] =>
      montaje(estado)
        .solidos.map(({ id }) => id)
        .filter((id) => /^(?:byte|linea|tarjeta)-/u.test(id));
    const primeros = fijos(paso('entrar', 0));
    expect(primeros.filter((id) => id.startsWith('byte'))).toHaveLength(112);
    for (const estado of todos) expect(fijos(estado)).toEqual(primeros);
  });
  it('da luz solo a los bytes y a los registros que acaban de cambiar', () => {
    expect(conLuz(paso('entrar', 1))).toEqual([
      'byte-4-0',
      'byte-4-1',
      'byte-4-2',
      'tarjeta-rip',
      'tarjeta-rsp',
    ]);
    // Llegan 48 letras: todos sus bytes, y ningún otro.
    expect(conLuz(paso('desbordar', 1)).filter((id) => id.startsWith('byte'))).toHaveLength(48);
  });
  it('en el primer paso de un recorrido y en el papel no acaba de cambiar nada', () => {
    for (const estado of [REPOSO, ...Object.values(PASOS).map(([primero]) => primero)]) {
      expect(conLuz(estado ?? REPOSO)).toEqual([]);
    }
  });
  it('en el papel están todas las piezas', () => {
    const montadas = montaje(REPOSO).solidos.map(({ pieza }) => pieza);
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });
  it('al volver, cada paso señala el registro que acaba de cambiar', () => {
    const pasos = lamina.recorridos.find(({ id }) => id === 'volver')?.pasos ?? [];
    expect(pasos.slice(2, 4).map(({ pieza }) => pieza)).toEqual(['rbp', 'rip']);
    expect(solido(paso('volver', 2), 'tarjeta-rbp')?.luz).toBe(1);
    expect(solido(paso('volver', 3), 'tarjeta-rip')?.luz).toBe(1);
    expect(solido(paso('volver', 3), 'tarjeta-rbp')?.luz).toBe(0);
  });
});

describe('lo que se ve', () => {
  it('la dirección de vuelta es de cobre y un hilo la une con su instrucción', () => {
    const dentro = paso('entrar', 1);
    expect(solido(dentro, 'byte-4-0')).toMatchObject({
      pieza: 'vuelta',
      material: 'cobre',
    });
    expect(con(dentro, 'vuelta').filter((id) => id.startsWith('hilo'))).toEqual([
      'hilo-vuelta-1',
      'hilo-vuelta-2',
    ]);
  });
  it('con 48 letras, la dirección cambiada se queda sin hilo y el canario cambia', () => {
    const [antes, despues] = [paso('desbordar', 0), paso('desbordar', 1)];
    expect(letrasDe(antes, 6)).toBe('59c52a14e8b87400');
    expect(letrasDe(despues, 6)).toBe('4141414141414141');
    expect(solido(despues, 'byte-6-0')).toMatchObject({ pieza: 'canario', material: 'oro', luz: 1 });
    expect(letrasDe(despues, 4)).toBe('4141414141414141');
    expect(solido(antes, 'hilo-vuelta-2')).toBeDefined();
    expect(solido(despues, 'hilo-vuelta-2')).toBeUndefined();
  });
  it('la zona roja y el hilo de rsp siguen a la cima', () => {
    const [antes, ahora] = [paso('entrar', 2), paso('entrar', 3)];
    const z = (estado: Estado): number => solido(estado, 'zona-roja')?.en[2] ?? 0;
    // Cuatro filas de 1,08.
    expect(z(ahora) - z(antes)).toBeCloseTo(4 * 1.08);
    const punta = (estado: Estado): number => {
      const hilo = solido(estado, 'hilo-rsp');
      return hilo?.forma === 'hilo' ? hilo.hasta[2] : 0;
    };
    expect(punta(ahora) - punta(antes)).toBeCloseTo(4 * 1.08);
  });
  it('al volver, las filas pasan a ser sitio libre con los mismos bytes', () => {
    const [antes, despues] = [paso('volver', 0), paso('volver', 4)];
    expect(solido(antes, 'byte-9-0')?.pieza).toBe('nombre');
    expect(solido(despues, 'byte-9-0')?.pieza).toBe('libre');
    expect(letrasDe(despues, 9)).toBe(letrasDe(antes, 9));
    expect(letrasDe(antes, 9)).toBe('0000000000616441');
  });
  it('un marco por llamada, con su función escrita', () => {
    const nombres = montaje(paso('desbordar', 0)).solidos.filter(
      ({ pieza, impresos }) => pieza === 'marco' && impresos !== undefined,
    );
    expect(nombres.map(({ impresos }) => impresos?.[0]?.texto)).toEqual(['_start', 'main', 'saluda', 'lee']);
    // En papel: encima de la laca, la sombra de un hilo parte el nombre.
    expect(new Set(nombres.map(({ material }) => material))).toEqual(new Set(['papel']));
  });
  it('solo el nombre del primer marco va hacia el fondo: a los demás les caería la sombra del de encima', () => {
    for (const estado of todos) {
      const atras = estado.ahora.marcos.map(({ numero, techo }) => {
        const fila = techo === null ? 0 : (TECHO - techo) / 8 - 1;
        return (
          (solido(estado, `byte-${fila}-0`)?.en[2] ?? 0) -
          (solido(estado, `marco-${numero}-nombre`)?.en[2] ?? 0)
        );
      });
      expect(atras[0]).toBeCloseTo(0.2);
      for (const uno of atras.slice(1)) expect(uno).toBeCloseTo(0);
    }
  });
  it('al despiezar, cada marco sube un escalón más que el siguiente, aunque alguna función ya haya vuelto', () => {
    const { marcos } = paso('desbordar', 4).ahora;
    expect(marcos.map(({ numero, funcion }) => [numero, funcion])).toEqual([
      [0, '_start'],
      [1, 'main'],
      [2, 'saluda'],
      [4, 'aborta'],
    ]);
    for (const estado of todos) {
      const suben = estado.ahora.marcos.map(
        ({ numero }) => solido(estado, `marco-${numero}`)?.aparte?.[1] ?? 0,
      );
      for (const [cual, sube] of suben.entries()) expect(sube).toBeCloseTo(1.1 * (suben.length - cual));
    }
  });
  it('el nombre de una función va encima de su marco y sube con él', () => {
    for (const estado of todos) {
      for (const { numero } of estado.ahora.marcos) {
        const [marco, nombre] = [solido(estado, `marco-${numero}`), solido(estado, `marco-${numero}-nombre`)];
        if (marco?.forma !== 'caja' || nombre?.forma !== 'caja') throw new Error(`falta el marco ${numero}`);
        expect(nombre.en[1]).toBeCloseTo(marco.en[1] + marco.mide[1]);
        expect(nombre.aparte).toEqual(marco.aparte);
        for (const eje of [0, 2] as const) {
          const sobra = marco.mide[eje] / 2 - nombre.mide[eje] / 2;
          expect(Math.abs(nombre.en[eje] - marco.en[eje])).toBeLessThanOrEqual(sobra);
        }
      }
    }
  });
  it.each(['Ada', 'A'.repeat(48)])('el programa cabe en los 112 bytes que se ven (con «%s»)', (entrada) => {
    const cimas = Array.from({ length: 40 }, (_, cuantas) =>
      Number(valorDe(trasEjecutar(entrada, cuantas).maquina, RSP)),
    );
    expect(TECHO - Math.min(...cimas)).toBe(88);
  });
  it('rip va al lado de la instrucción que toca', () => {
    for (const estado of todos) {
      const linea = montaje(estado).solidos.find((uno) => uno.pieza === 'codigo' && uno.luz === 1);
      expect(solido(estado, 'tarjeta-rip')?.en[2]).toBe(linea?.en[2]);
    }
  });
  it('rsp y rbp van a la altura de lo que señalan, y no se pisan', () => {
    // Al entrar en `saluda`, rbp todavía es el de `main`: señala la fila 3, y rsp, la 5.
    const dentro = paso('entrar', 2);
    expect(solido(dentro, 'tarjeta-rbp')?.en[2]).toBe(solido(dentro, 'byte-3-0')?.en[2]);
    expect(solido(dentro, 'tarjeta-rsp')?.en[2]).toBe(solido(dentro, 'byte-5-0')?.en[2]);
    for (const estado of todos) {
      const [rbp = 0, rsp = 0] = ['rbp', 'rsp'].map((id) => solido(estado, `tarjeta-${id}`)?.en[2]);
      expect(Math.abs(rsp - rbp)).toBeGreaterThan(1.4);
    }
  });
  it('un rbp machacado no señala nada, y se lee entero', () => {
    const roto = trasEjecutar('A'.repeat(48), 40);
    const cruzado = [...todos, quieto(roto)];
    for (const estado of cruzado) {
      const escrito = solido(estado, 'tarjeta-rbp')?.impresos?.[1]?.texto ?? '';
      if (escrito.startsWith('0x7f')) expect(solido(estado, 'hilo-rbp')).toBeDefined();
      else expect(solido(estado, 'hilo-rbp')).toBeUndefined();
    }
  });
  it('cada función lleva su nombre en su primera línea, y está la que se ejecuta si falla el canario', () => {
    const nombres = montaje(paso('entrar', 0)).solidos.flatMap(({ pieza, impresos }) =>
      pieza === 'codigo' ? (impresos ?? []).slice(1).map(({ texto }) => texto) : [],
    );
    expect(nombres).toEqual(['_start', 'main', 'saluda', 'lee', 'aborta']);
  });
  it('el programa se ensambla una vez con cada entrada, y no una por paso', () => {
    const { motor } = mesaDeLaPila;
    const enciende = vi.spyOn(motor, 'iniciar');
    const [corta, larga] = [trasEjecutar('Grace', 6), trasEjecutar('Grace', 9)];
    expect(trasEjecutar('Grace', 6)).toBe(corta);
    expect(corta).not.toEqual(larga);
    expect(enciende).toHaveBeenCalledOnce();
    enciende.mockRestore();
  });
  it.each(['Ada', 'A'.repeat(48)])(
    'ir deprisa lleva a lo mismo que ir contándolo todo (con «%s»)',
    (entrada) => {
      const { motor } = mesaDeLaPila;
      let contada = motor.iniciar({ programa: SALUDA_CON_CANARIO, entrada, sinRed: true });
      for (let hechas = 0; hechas < 60; hechas += 1) {
        expect(trasEjecutar(entrada, hechas)).toEqual(contada);
        contada = motor.reducir(contada, { tipo: 'ejecutar' }).estado;
      }
    },
  );
  it('cuando el programa acaba, ninguna instrucción toca', () => {
    const acabado = trasEjecutar('Ada', 60);
    expect(acabado.maquina.final).toEqual({ tipo: 'termina', codigo: 0 });
    expect(montaje(quieto(acabado)).solidos.filter((uno) => uno.pieza === 'codigo' && uno.luz === 1)).toEqual(
      [],
    );
  });
});

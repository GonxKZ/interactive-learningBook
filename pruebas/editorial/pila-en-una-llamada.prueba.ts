import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-pila-en-una-llamada/lamina.ts';
import { montaje, PASOS, trasEjecutar } from '#contenido/laminas/lam-pila-en-una-llamada/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-pila-en-una-llamada/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const todos = Object.values(PASOS).flat();
const paso = (recorrido: string, cual: number): Estado => {
  const estado = PASOS[recorrido]?.[cual];
  if (estado === undefined) throw new Error(`No hay paso ${cual} en «${recorrido}»`);
  return estado;
};
const solido = (estado: Estado, id: string, antes?: Estado): Solido | undefined =>
  montaje(estado, antes).solidos.find((uno) => uno.id === id);
const letrasDe = (estado: Estado, fila: number): string =>
  Array.from(
    { length: 8 },
    (_, lugar) => solido(estado, `byte-${fila}-${7 - lugar}`)?.impresos?.[0]?.texto ?? '??',
  ).join('');
const con = (estado: Estado, pieza: string): readonly string[] =>
  montaje(estado).solidos.flatMap((uno) => (uno.pieza === pieza ? [uno.id] : []));

describe('los pasos', () => {
  it('hay un estado por cada paso de cada recorrido', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, estados]) => [id, estados.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });
  it('enseñan la instrucción de la que hablan', () => {
    const toca = (recorrido: string): readonly (string | undefined)[] =>
      (PASOS[recorrido] ?? []).map(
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
  it('da luz solo a los bytes que acaban de cambiar', () => {
    const [antes, ahora] = [paso('entrar', 0), paso('entrar', 1)];
    const conLuz = montaje(ahora, antes)
      .solidos.filter((uno) => uno.pieza !== 'codigo' && (uno.luz ?? 0) > 0)
      .map(({ id }) => id);
    expect(conLuz).toEqual(['byte-4-0', 'byte-4-1', 'byte-4-2']);
    expect(montaje(ahora).solidos.filter((uno) => uno.pieza === 'vuelta' && uno.luz === 1)).toEqual([]);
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
    expect(solido(despues, 'byte-6-0', antes)).toMatchObject({ pieza: 'canario', material: 'oro', luz: 1 });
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
    const marcos = montaje(paso('desbordar', 0)).solidos.filter((uno) => uno.pieza === 'marco');
    expect(marcos.map(({ impresos }) => impresos?.[0]?.texto)).toEqual(['_start', 'main', 'saluda', 'lee']);
  });
  it('cuando el programa acaba, ninguna instrucción toca', () => {
    const acabado = trasEjecutar('Ada', 60);
    expect(acabado.maquina.final).toEqual({ tipo: 'termina', codigo: 0 });
    expect(solido(acabado, 'hilo-rip')).toBeUndefined();
    expect(montaje(acabado).solidos.filter((uno) => uno.pieza === 'codigo' && uno.luz === 1)).toEqual([]);
  });
});

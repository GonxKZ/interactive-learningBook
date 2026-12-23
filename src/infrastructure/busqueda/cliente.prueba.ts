import { describe, expect, it, vi } from 'vitest';
import { hallazgo } from '#aplicacion/busqueda/_pruebas/hallazgos.ts';
import type { Consulta } from '#aplicacion/busqueda/buscador.ts';
import { crearBuscadorDeNombres } from './cliente.ts';
import type { DelTrabajador, Trabajador } from './mensajes.ts';

/** Un trabajador que apunta lo que le piden y contesta cuando la prueba quiere. */
function trabajadorDePrueba() {
  const pedido: unknown[] = [];
  let oir: (evento: { readonly data: unknown }) => void = () => undefined;
  let caer: () => void = () => undefined;
  const trabajador: Trabajador = {
    postMessage: (mensaje) => pedido.push(structuredClone(mensaje)),
    alOir: (oyente) => {
      oir = oyente;
    },
    alCaer: (oyente) => {
      caer = oyente;
    },
  };
  return {
    trabajador,
    pedido,
    contesta: (mensaje: DelTrabajador): void => {
      oir({ data: structuredClone(mensaje) });
    },
    contestaMal: (mensaje: unknown): void => {
      oir({ data: mensaje });
    },
    caer: (): void => {
      caer();
    },
  };
}

const consulta = (texto: string): Consulta => ({ texto, clases: [], maximo: 10 });
const enOrden = async (): Promise<void> => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
};

function montar() {
  const prueba = trabajadorDePrueba();
  const abrir = vi.fn(() => prueba.trabajador);
  return { ...prueba, abrir, buscador: crearBuscadorDeNombres(abrir) };
}

/** Con el índice ya traído. */
async function montarListo() {
  const montado = montar();
  const listo = montado.buscador.preparar();
  montado.contesta({ tipo: 'avance', partes: 1, falta: null });
  await listo;
  return montado;
}

describe('preguntar a un trabajador', () => {
  it('no se abre hasta que hace falta, y solo uno', async () => {
    const { abrir, buscador, contesta, pedido } = montar();
    expect(abrir).not.toHaveBeenCalled();
    const listo = Promise.all([buscador.preparar(), buscador.preparar()]);
    contesta({ tipo: 'avance', partes: 1, falta: null });
    await listo;
    expect(abrir).toHaveBeenCalledTimes(1);
    expect(pedido).toEqual([{ tipo: 'preparar' }]);
  });

  it('cada pregunta recibe su respuesta', async () => {
    const { buscador, contesta, pedido } = montar();
    contesta({ tipo: 'avance', partes: 1, falta: null });
    const respuesta = buscador.buscar(consulta('tlb'));
    contesta({ tipo: 'avance', partes: 1, falta: null });
    await enOrden();
    expect(pedido.at(-1)).toEqual({ tipo: 'buscar', numero: 1, consulta: consulta('tlb') });
    contesta({ tipo: 'respuesta', numero: 1, hallazgos: [hallazgo('termino:tlb')] });
    expect(await respuesta).toEqual([hallazgo('termino:tlb')]);
  });

  it('mientras contesta a una, de las demás solo le llega la última', async () => {
    const { buscador, contesta, pedido } = await montarListo();
    const primera = buscador.buscar(consulta('t'));
    await enOrden();
    const respuestas = [primera, ...['tl', 'tlb', 'tlb '].map((texto) => buscador.buscar(consulta(texto)))];
    await enOrden();
    contesta({ tipo: 'respuesta', numero: 1, hallazgos: [hallazgo('termino:t')] });
    await enOrden();
    contesta({ tipo: 'respuesta', numero: 2, hallazgos: [hallazgo('termino:tlb')] });
    expect(await Promise.all(respuestas)).toEqual([
      [hallazgo('termino:t')],
      [],
      [],
      [hallazgo('termino:tlb')],
    ]);
    const textos = pedido.flatMap((mensaje) =>
      typeof mensaje === 'object' && mensaje !== null && 'consulta' in mensaje ? [mensaje.consulta] : [],
    );
    expect(textos).toEqual([consulta('t'), consulta('tlb ')]);
  });

  it('lo que se escribe antes de tener el índice se resume en la última pregunta', async () => {
    const { buscador, contesta, pedido } = montar();
    const respuestas = ['t', 'tl'].map((texto) => buscador.buscar(consulta(texto)));
    contesta({ tipo: 'avance', partes: 1, falta: null });
    await enOrden();
    contesta({ tipo: 'respuesta', numero: 1, hallazgos: [hallazgo('termino:tlb')] });
    expect(await Promise.all(respuestas)).toEqual([[], [hallazgo('termino:tlb')]]);
    expect(pedido).toHaveLength(2);
  });

  it('avisa de cada avance hasta que se deja de escuchar', async () => {
    const { buscador, contesta } = montar();
    const vistos: unknown[] = [];
    const dejar = buscador.alAvanzar((avance) => vistos.push(avance));
    void buscador.preparar();
    contesta({ tipo: 'avance', partes: 1, falta: null });
    contesta({ tipo: 'avance', partes: 1, falta: 'sin red' });
    dejar();
    contesta({ tipo: 'avance', partes: 3, falta: null });
    await enOrden();
    expect(vistos).toEqual([
      { partes: 1, falta: null },
      { partes: 1, falta: 'sin red' },
    ]);
  });
});

describe('si algo falla', () => {
  it('sin índice, ni se prepara ni se busca, y se puede volver a intentar', async () => {
    const { buscador, contesta, pedido } = montar();
    const listo = buscador.preparar();
    const respuesta = buscador.buscar(consulta('tlb'));
    contesta({ tipo: 'avance', partes: 0, falta: 'sin red' });
    await expect(listo).rejects.toThrow('sin red');
    await expect(respuesta).rejects.toThrow('sin red');
    const otra = buscador.preparar();
    contesta({ tipo: 'avance', partes: 1, falta: null });
    await otra;
    expect(pedido).toEqual([{ tipo: 'preparar' }, { tipo: 'preparar' }]);
  });

  it('si falta una parte, preparar otra vez la vuelve a pedir', async () => {
    const { buscador, contesta, pedido } = montar();
    const listo = buscador.preparar();
    contesta({ tipo: 'avance', partes: 1, falta: null });
    contesta({ tipo: 'avance', partes: 1, falta: 'sin red' });
    await listo;
    await buscador.preparar();
    expect(pedido).toEqual([{ tipo: 'preparar' }, { tipo: 'preparar' }]);
  });

  it('si se cae antes de tener el índice, falla todo lo que espera y nada queda sin atender', async () => {
    const { buscador, caer } = montar();
    const respuesta = buscador.buscar(consulta('tlb'));
    caer();
    await expect(respuesta).rejects.toThrow('ha dejado de funcionar');
  });

  it('si el trabajador se cae, las preguntas que esperan fallan y se abre otro', async () => {
    const { abrir, buscador, caer, contesta } = montar();
    const respuesta = buscador.buscar(consulta('tlb'));
    contesta({ tipo: 'avance', partes: 1, falta: null });
    await enOrden();
    caer();
    await expect(respuesta).rejects.toThrow('ha dejado de funcionar');
    const listo = buscador.preparar();
    contesta({ tipo: 'avance', partes: 1, falta: null });
    await listo;
    expect(abrir).toHaveBeenCalledTimes(2);
  });

  it('un error al buscar llega a quien preguntó, y la siguiente se atiende', async () => {
    const { buscador, contesta } = await montarListo();
    const una = buscador.buscar(consulta('tlb'));
    await enOrden();
    const otra = buscador.buscar(consulta('cpu'));
    await enOrden();
    contesta({ tipo: 'fallo', numero: 1, motivo: 'índice roto' });
    await expect(una).rejects.toThrow('índice roto');
    await enOrden();
    contesta({ tipo: 'respuesta', numero: 2, hallazgos: [] });
    expect(await otra).toEqual([]);
  });

  it('un mensaje que no es del buscador se ignora', () => {
    const { buscador, contestaMal } = montar();
    void buscador.preparar();
    for (const raro of [null, 'hola', {}, { tipo: 'otro' }]) contestaMal(raro);
  });
});

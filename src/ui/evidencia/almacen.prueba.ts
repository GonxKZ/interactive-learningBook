import { describe, expect, it, vi } from 'vitest';
import { EvidenciaPendiente } from '#aplicacion/libro/evidencia-pendiente.ts';
import { evidenciaDePrueba } from '../../../pruebas/visores/evidencia.ts';
import { entregarEvidencia, evidenciaEntregada, evidenciaSiEntregada, siEstaLista } from './almacen.ts';

describe('la evidencia que usan los visores', () => {
  it('sin entregar, explica quién tiene que entregarla y permite consultarla sin fallar', () => {
    expect(evidenciaSiEntregada()).toBeNull();
    expect(() => evidenciaEntregada()).toThrow(/composición.*entregarEvidencia/u);
  });

  it('entregada, es la que se entregó', () => {
    const evidencia = evidenciaDePrueba();
    entregarEvidencia(evidencia);
    expect(evidenciaSiEntregada()).toBe(evidencia);
    expect(evidenciaEntregada()).toBe(evidencia);
  });
});

describe('lo que todavía no se ha generado', () => {
  it('deja su sitio y avisa', async () => {
    const aviso = vi.spyOn(process, 'emitWarning').mockReturnValue();
    expect(await siEstaLista(Promise.reject(new EvidenciaPendiente('faltan las capas')))).toBeNull();
    expect(aviso).toHaveBeenCalledWith('faltan las capas');
    aviso.mockRestore();
  });

  it('un dato que está y no vale sigue siendo un error', async () => {
    await expect(siEstaLista(Promise.reject(new Error('es viejo')))).rejects.toThrow('es viejo');
    expect(await siEstaLista(Promise.resolve(7))).toBe(7);
  });
});

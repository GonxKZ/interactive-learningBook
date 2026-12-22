import { describe, expect, it } from 'vitest';
import { debeIgnorarAtajo, leerTemaGuardado, siguienteTema } from './preferencias.ts';

describe('preferencias de lectura', () => {
  it('solo acepta valores conocidos para el tema guardado', () => {
    expect(leerTemaGuardado('claro')).toBe('claro');
    expect(leerTemaGuardado('oscuro')).toBe('oscuro');
    expect(leerTemaGuardado('sepia')).toBeNull();
    expect(leerTemaGuardado(undefined)).toBeNull();
  });

  it('alterna el tema teniendo en cuenta el del sistema cuando no hay elección previa', () => {
    expect(siguienteTema(null, false)).toBe('oscuro');
    expect(siguienteTema(null, true)).toBe('claro');
    expect(siguienteTema('claro', true)).toBe('oscuro');
    expect(siguienteTema('oscuro', false)).toBe('claro');
  });

  it('ignora atajos con modificadores o cuando el foco está en un campo editable', () => {
    const base = { ctrlKey: false, metaKey: false, altKey: false, etiqueta: 'BODY', editable: false };
    expect(debeIgnorarAtajo(base)).toBe(false);
    expect(debeIgnorarAtajo({ ...base, ctrlKey: true })).toBe(true);
    expect(debeIgnorarAtajo({ ...base, metaKey: true })).toBe(true);
    expect(debeIgnorarAtajo({ ...base, altKey: true })).toBe(true);
    expect(debeIgnorarAtajo({ ...base, editable: true })).toBe(true);
    expect(debeIgnorarAtajo({ ...base, etiqueta: 'input' })).toBe(true);
    expect(debeIgnorarAtajo({ ...base, etiqueta: 'TEXTAREA' })).toBe(true);
    expect(debeIgnorarAtajo({ ...base, etiqueta: 'SELECT' })).toBe(true);
    expect(debeIgnorarAtajo({ ...base, etiqueta: null })).toBe(false);
  });
});

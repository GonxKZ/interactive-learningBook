import { describe, expect, it } from 'vitest';
import type { ResultadoDePaso } from '../evidencia/evidencia.ts';
import { definirMito, opcionCorrecta } from './mito.ts';

const opcion = (contiene: string) => ({
  texto: `Imprime «${contiene}»`,
  razonamiento: 'Parece lógico',
  ocurriria: { clase: 'exito', salida: { contiene } } as const,
});

const mover = definirMito({
  id: 12,
  creencia: '`std::move` mueve',
  porQueConvence: 'Se llama así',
  reto: {
    situacion: 'Un objeto constante',
    pregunta: '¿Qué imprime?',
    opciones: [opcion('movido'), opcion('copiado'), opcion('nada')],
  },
  contraejemplo: { ejemplo: 'mover/constante', paso: 'ejecutar' },
  queHaPasado: 'Se ha copiado',
  verdad: '`std::move` solo convierte',
  dondeSeRompe: 'En los constantes',
  citas: [{ recurso: 'r', lugar: '§1' }],
});

const resultado = (salida: string): ResultadoDePaso => ({
  id: 'ejecutar',
  orden: './constante',
  codigoDeSalida: 0,
  senal: null,
  salida,
  errores: '',
});

describe('la respuesta de un mito', () => {
  it('la da la ejecución, no quien lo escribe', () => {
    expect(opcionCorrecta(mover, resultado('copiado\n'))).toBe(1);
    expect(opcionCorrecta(mover, resultado('movido\n'))).toBe(0);
  });

  it('no existe si ninguna opción describe lo ocurrido, o si lo describen dos', () => {
    expect(opcionCorrecta(mover, resultado('otra cosa'))).toBeNull();
    expect(opcionCorrecta(mover, resultado('movido y copiado'))).toBeNull();
  });
});

/**
 * Lo que escribe quien lee acaba en las frases del simulador: el nombre de un archivo, una letra, una línea de su
 * programa. Si lleva un acento grave o un asterisco y se pone tal cual, el libro lo toma por una marca suya mal escrita,
 * da un error y el simulador desaparece de la página. Se cita con `citarCodigo` o, entre comillas, con `literal`.
 */
import { describe, expect, it } from 'vitest';
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import { explorarMesa } from '#aplicacion/laboratorio/revision.ts';
import { registro } from '#ui/laboratorio/registro.ts';
import { cargarVista } from '#ui/laboratorio/vistas.ts';
import { sePrueba } from './afectadas.ts';

/** Basta con el principio de cada historia. En la de la pila, lo escrito no se nombra hasta pasado el paso 12. */
const PASOS = 30;
const PLAZO = 240_000;

const simuladores: readonly IdMotor[] = [
  ...[...registro.laboratorios.values()].flatMap(({ mesas }) => [...mesas.keys()]),
  ...registro.instrumentos.keys(),
];

const PALABRAS = /[\p{L}\p{N}_]+/gu;
const ENTRE_COMILLAS = /(["'])[^"'\n]*\1/gu;

/** `texto` con uno de los trozos que encajan cambiado por otro. Se prueba con los primeros y con los últimos. */
function cambiando(
  texto: string,
  busca: RegExp,
  cuantos: number,
  por: (hallado: string) => string,
): readonly string[] {
  const todos = [...texto.matchAll(busca)];
  return todos
    .filter((_, lugar) => lugar < cuantos || lugar >= todos.length - cuantos)
    .map(
      ({ 0: hallado, index }) =>
        `${texto.slice(0, index)}${por(hallado)}${texto.slice(index + hallado.length)}`,
    );
}

/**
 * El signo solo, a los dos lados de lo que hay, pegado a una palabra y dentro de un texto entre comillas. Ahí va también
 * con una barra delante, que en muchos lenguajes lo convierte en otra cosa.
 */
function conSignos(texto: string): readonly string[] {
  // El acento grave rompe tanto el código como la prosa. Los otros dos, solo la prosa.
  const signos = { '`': 3, '*': 1, '[': 1 };
  const todos = Object.entries(signos).flatMap(([signo, cuantos]) => [
    ...[signo, `${signo}${texto}`, `${texto}${signo}`],
    ...cambiando(texto, PALABRAS, cuantos, (palabra) => `${palabra}${signo}`),
    ...cambiando(texto, PALABRAS, cuantos, () => `"a${signo}b"`),
    ...cambiando(texto, PALABRAS, cuantos, () => `"a\\${signo}b"`),
    ...cambiando(
      texto,
      ENTRE_COMILLAS,
      cuantos,
      (entero) => `${entero.slice(0, -1)}${signo}${entero.slice(-1)}`,
    ),
  ]);
  return [...new Set(todos)];
}

describe('lo que escribe quien lee', () => {
  it.for(simuladores)('no rompe ningún texto de %s', { timeout: PLAZO }, async (id, { skip }) => {
    if (!sePrueba(id)) return skip('No puede notar lo que se muta');
    const vista = await cargarVista(id);
    const rotos = vista?.usar((mesa, { ajustes = [], ajustables = ['libre'] }) => {
      const escena = mesa.escenarios.find((una) => ajustables.includes(una.id));
      if (escena === undefined) return [];
      const { comparar: _comparar, prediccion: _prediccion, preparacion: _preparacion, ...sola } = escena;
      return ajustes.flatMap((ajuste) => {
        if (ajuste.clase !== 'texto') return [];
        return conSignos(ajuste.leer(escena.configuracion)).flatMap((escrito) => {
          const nueva = ajuste.poner(escena.configuracion, escrito);
          if (typeof nueva === 'object' && nueva !== null && 'error' in nueva) return [];
          const horizonte = Math.min(sola.horizonte, PASOS);
          const suya = { ...mesa, escenarios: [{ ...sola, configuracion: nueva, horizonte }] as const };
          return explorarMesa(suya, { estados: PASOS, limite: PASOS })
            .defectos.filter(({ mensaje }) => mensaje.includes('tiene mal el marcado'))
            .map(({ mensaje }) => `«${escrito}» en «${ajuste.id}»: ${mensaje}`);
        });
      });
    });
    if (rotos === undefined) return skip('Todavía no tiene dibujo');
    expect(rotos).toEqual([]);
  });
});

/** Los textos de la mesa, de corrido y tal como los oye el lector. Se guardan en `relatos/` y en `lineas/`. */
import { describe, expect, it } from 'vitest';
import { mesaDeDeduccion } from '#dominio/laboratorios/lab05/deduccion/mesa.ts';
import type { Configuracion } from '#dominio/laboratorios/lab05/deduccion/modelo.ts';
import { contarEscena, contarPaso, contarPiezas } from '../relato.ts';
import { contestar } from './contestar.ts';
import { conLoSuyo, LINEAS } from './lineas.ts';

const { motor, escenarios } = mesaDeDeduccion;

describe('las escenas', () => {
  it.each(escenarios.map((escena) => [escena.id, escena] as const))('%s', async (id, escena) => {
    await expect(contarEscena(mesaDeDeduccion, escena)).toMatchFileSnapshot(`relatos/${id}.txt`);
  });
});

/** Los pasos contados uno a uno. */
function pasosDe(configuracion: Configuracion) {
  let estado = motor.iniciar(configuracion);
  const pasos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const [suceso] = motor.reducir(estado, accion).sucesos;
    pasos.push(`[${motor.describir(accion, estado)}] ${suceso?.texto ?? ''}`);
    ({ estado } = motor.reducir(estado, accion));
  }
  return { pasos, estado };
}

describe('lo que escribe el lector', () => {
  /** De cuarenta en cuarenta: así, si algo cambia, se ve dónde. */
  const tandas = Array.from({ length: Math.ceil(LINEAS.length / 40) }, (_, cual) => cual + 1);
  it.each(tandas)('una línea de cada clase, paso a paso y con lo que sale (%i)', async (tanda) => {
    const contadas = LINEAS.slice((tanda - 1) * 40, tanda * 40).map((caso) => {
      const cabecera = caso.cabecera.join('\n');
      const { pasos } = pasosDe({ actividad: 'encajar', cabecera, linea: caso.linea });
      const { clase, tipo, mensaje } = contestar(caso, false);
      return `${cabecera}\n${caso.linea}\n  => ${clase}: ${tipo ?? mensaje}\n${pasos.map((paso) => `  ${paso}`).join('\n')}`.trimStart();
    });
    await expect(`${contadas.join('\n\n')}\n`).toMatchFileSnapshot(`lineas/${tanda}.txt`);
  });

  /** De estas se guardan también todas las piezas, antes de empezar, a medias y al final. */
  it.each([
    ['dos-plantillas', 'template <class T> void f(T *x);\ntemplate <class T> void f(const T &x);', 'f(pc);'],
    [
      'una-condicion',
      'template <class T> concept Suma = requires (T a) { a + a; requires sizeof(T) == 8; };\ntemplate <Suma T> void f(T x);',
      'f(i);',
    ],
    ['no-se-sabe', 'template <class T> void f(T x, std::optional<int> y);', 'f(i, s);'],
    ['una-clase', 'template <class T> struct Caja { Caja(T); Caja(const T &); };', 'Caja c(3);'],
    ['una-lista', 'template <class T, int N> void f(const T (&x)[N]);', 'f({1, 2});'],
    ['un-hueco-sin-nadie', 'template <class T, class U> void f(T x);', 'f(i);'],
    ['decltype-auto', '', 'decltype(auto) x = (i);'],
    ['mal-escrita', '', 'auto x = ;'],
  ])('las piezas de «%s»', async (nombre, propia, linea) => {
    const configuracion: Configuracion = {
      actividad: 'encajar',
      cabecera: conLoSuyo(propia, linea),
      linea,
    };
    const inicio = motor.iniciar(configuracion);
    const { pasos, estado: fin } = pasosDe(configuracion);
    let medio = inicio;
    for (let paso = 0; paso < Math.floor(pasos.length / 2); paso += 1)
      medio = motor.reducir(medio, { tipo: 'seguir' }).estado;
    const partes = [inicio, medio, fin].map((estado) => contarPiezas(motor, estado));
    await expect(`${propia}\n${linea}\n\n${partes.join('\n\n──\n\n')}\n`).toMatchFileSnapshot(
      `relatos/piezas-${nombre}.txt`,
    );
  });

  it('la tabla de las referencias, con un tipo cualquiera y con uno que no vale', async () => {
    const contadas = ['const S &', 'int (*)(char)', 'void', 'nada'].map((tipo) => {
      const configuracion: Configuracion = { actividad: 'colapsar', tipo };
      const { pasos, estado } = pasosDe(configuracion);
      const inicio = motor.iniciar(configuracion);
      const otra = contarPaso(motor, estado, { tipo: 'elegir', pieza: 'casilla-3-3' }).texto;
      return [tipo, ...pasos, otra, contarPiezas(motor, inicio), contarPiezas(motor, estado)].join('\n');
    });
    await expect(`${contadas.join('\n\n')}\n`).toMatchFileSnapshot('relatos/lector-colapsar.txt');
  });
});

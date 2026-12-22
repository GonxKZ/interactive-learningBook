import { describe, expect, it } from 'vitest';
import type { Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import lamina from '#contenido/laminas/lam-dos-espacios-una-memoria/lamina.ts';
import type { Estado } from '#contenido/laminas/lam-dos-espacios-una-memoria/montaje.ts';
import {
  INICIAL,
  RECORRIDOS,
  montaje,
  poseEstrecha,
} from '#contenido/laminas/lam-dos-espacios-una-memoria/montaje.ts';

const estados: readonly Estado[] = RECORRIDOS.flatMap((recorrido) => [
  { recorrido, paso: null },
  ...(lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, paso) => ({
    recorrido,
    paso,
  })),
]);
const andando = estados.filter(({ paso }) => paso !== null);

const pasoDe = ({ recorrido, paso }: Estado) =>
  lamina.recorridos.find(({ id }) => id === recorrido)?.pasos[paso ?? -1];
const solido = (estado: Estado, id: string): Solido => {
  const visto = montaje(estado).solidos.find((candidato) => candidato.id === id);
  if (visto === undefined) throw new Error(`No está ${id}`);
  return visto;
};
const letras = ({ impresos }: Solido): string => (impresos ?? []).map(({ texto }) => texto).join(' ');

const ANCHA = { ancho: 1152, alto: 648 };
const ESTRECHA = { ancho: 358, alto: 448 };

/** Rectángulo que ocupa la cara de una caja, tumbada o de pie, en píxeles de la lámina. */
function ocupa(cual: Solido, pose: Pose, marco: { ancho: number; alto: number }) {
  if (cual.forma !== 'caja') throw new Error('Solo se miden cajas');
  const [x, y, z] = cual.en;
  const [ancho, alto, fondo] = cual.mide;
  const esquina = (a: number, b: number): V3 =>
    cual.giro === undefined
      ? [x + (a * ancho) / 2, y + alto, z + (b * fondo) / 2]
      : [x + (a * ancho) / 2, y + (b * fondo) / 2, z + alto];
  const camara = camaraDe(pose, marco);
  const puntos = [-1, 1].flatMap((a) => [-1, 1].map((b) => proyectar(camara, esquina(a, b))));
  const xs = puntos.map((punto) => punto.x * marco.ancho);
  const ys = puntos.map((punto) => punto.y * marco.alto);
  return {
    izquierda: Math.min(...xs),
    derecha: Math.max(...xs),
    arriba: Math.min(...ys),
    abajo: Math.max(...ys),
  };
}
const seTapan = (a: ReturnType<typeof ocupa>, b: ReturnType<typeof ocupa>): boolean =>
  a.izquierda < b.derecha && b.izquierda < a.derecha && a.arriba < b.abajo && b.arriba < a.abajo;

describe('el montaje de los dos espacios', () => {
  it('conoce los recorridos de la lámina', () => {
    expect(RECORRIDOS).toEqual(lamina.recorridos.map(({ id }) => id));
  });

  it.each(estados)('dibuja todas las piezas y ninguna otra: %o', (estado) => {
    const { solidos } = montaje(estado);
    const dibujadas = new Set(solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
    expect([...dibujadas].toSorted()).toEqual(lamina.piezas.map(({ id }) => id).toSorted());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('lo que no cambia es el mismo objeto, y así el motor no lo toca', () => {
    const antes = montaje(INICIAL).solidos;
    const despues = montaje({ ...INICIAL, paso: 3 }).solidos;
    expect(despues.filter((candidato) => antes.includes(candidato)).length).toBeGreaterThan(20);
  });

  it.each(andando)('el papelito es la pieza de la que habla el paso, y está en ella: %o', (estado) => {
    const papelito = solido(estado, 'direccion');
    const pieza = pasoDe(estado)?.pieza;
    expect(papelito.pieza).toBe(pieza);
    const suya = montaje(estado).solidos.find(
      (candidato) => candidato !== papelito && candidato.pieza === pieza,
    );
    expect(Math.abs((suya?.en[0] ?? Infinity) - papelito.en[0])).toBeLessThan(6);
  });

  it.each(andando)('la dirección escrita es la de ese recorrido: %o', (estado) => {
    const deCodigo = estado.recorrido === 'el-mismo-codigo';
    const enLaRam = pasoDe(estado)?.pieza.startsWith('ram/') === true;
    const escrita = deCodigo ? '0x555555555189' : '0x555555558010';
    expect(letras(solido(estado, 'direccion'))).toBe(enLaRam ? `marco + ${escrita.slice(-3)}` : escrita);
    expect(letras(solido(estado, 'mmu/numero-de-pagina'))).toBe(escrita.slice(2, -3));
    expect(letras(solido(estado, 'mmu/posicion'))).toBe(escrita.slice(-3));
  });

  it('el registro lleva a la tabla de quien tiene el turno', () => {
    const turnos = estados.map((estado) => [
      letras(solido(estado, 'mmu/raiz/turno')),
      Math.sign(solido(estado, 'direccion').en[0]),
      pasoDe(estado)?.pieza,
    ]);
    for (const [turno, , pieza] of turnos) {
      if (typeof pieza === 'string' && /padre|hijo/.test(pieza))
        expect(turno).toBe(pieza.includes('padre') ? 'turno: padre' : 'turno: hijo');
    }
  });

  it.each(andando)('el papelito no tapa lo que hay en los marcos: %o', (estado) => {
    const { pose, solidos } = montaje(estado);
    const papelito = ocupa(solido(estado, 'direccion'), pose, ANCHA);
    for (const marco of solidos.filter(({ id }) => id.startsWith('ram/marco')))
      expect(seTapan(papelito, ocupa(marco, pose, ANCHA)), marco.id).toBe(false);
  });

  it('los permisos se pueden tocar y dicen cuáles son', () => {
    const { pose } = montaje(INICIAL);
    for (const quien of ['padre', 'hijo']) {
      const permisos = solido(INICIAL, `tabla-${quien}/linea-x/permisos`);
      const { izquierda, derecha, arriba, abajo } = ocupa(permisos, pose, ANCHA);
      expect(derecha - izquierda).toBeGreaterThan(30);
      expect(abajo - arriba).toBeGreaterThan(30);
      // Al padre le falta el de escribir. Se lo quitó `fork`, y todavía no ha escrito.
      expect(letras(permisos)).toBe(quien === 'padre' ? 'r--' : 'rw-');
    }
  });

  it.each(andando)(
    'en una página estrecha, la pieza del paso entra y se puede tocar con el dedo: %o',
    (estado) => {
      const pieza = pasoDe(estado)?.pieza;
      const suya = montaje(estado).solidos.find(
        ({ id, pieza: suPieza }) => id !== 'direccion' && suPieza === pieza,
      );
      if (suya === undefined) throw new Error('El paso no tiene pieza');
      const caja = ocupa(suya, poseEstrecha(estado), ESTRECHA);
      expect(caja.izquierda).toBeGreaterThanOrEqual(0);
      expect(caja.derecha).toBeLessThanOrEqual(ESTRECHA.ancho);
      expect(caja.arriba).toBeGreaterThanOrEqual(0);
      expect(caja.abajo).toBeLessThanOrEqual(ESTRECHA.alto);
      expect(caja.derecha - caja.izquierda).toBeGreaterThan(40);
    },
  );
});

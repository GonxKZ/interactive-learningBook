import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import { PROGRAMA } from '#dominio/instrumentos/ins-programa-junto-al-papel/programa.ts';
import { bloqueDe, dondeEsperan, dondeSeNombra, marcaDe, renglonesDe, trocear } from './listado.ts';

const CONFIGURACION: Configuracion = { donde: 1, preguntas: 'en-orden', ritmo: 'sentencia' };

function tras(cuantas: number, configuracion = CONFIGURACION, tipo: Accion['tipo'] = 'sentencia'): Estado {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < cuantas; paso += 1) estado = motor.reducir(estado, { tipo }).estado;
  return estado;
}

const RENGLONES = renglonesDe(CONFIGURACION);
const texto = (numero: number): string => RENGLONES[numero - 1]?.texto ?? '';

/** Lo que subraya la marca, y en qué línea. */
function subrayado(estado: Estado): readonly [number, string | null] {
  const { numero, tramo } = marcaDe(estado);
  const linea = renglonesDe(estado)[numero - 1]?.texto ?? '';
  return [numero, tramo === null ? null : linea.slice(...tramo)];
}

describe('los renglones', () => {
  it('son los del programa, sin perder ni un espacio', () => {
    const recompuesto = RENGLONES.map(({ sangria, texto: suyo }) => ' '.repeat(sangria) + suyo).join('\n');
    expect(`${recompuesto}\n`).toBe(PROGRAMA);
    expect(RENGLONES.map(({ numero }) => numero)).toEqual(RENGLONES.map((_, lugar) => lugar + 1));
  });

  it('llevan lo que haya cambiado el lector', () => {
    const cambiados = renglonesDe({ donde: 7, preguntas: 'al-reves' });
    expect(cambiados[41]?.texto).toBe('int donde = 7;');
    expect(cambiados[81]?.texto).toBe('while (caja[i].x != x && i < n) {');
  });
});

describe('los colores de un renglón', () => {
  const clases = (renglon: string) => trocear(renglon, null).map(({ texto: trozo, clase }) => [trozo, clase]);

  it('separa las palabras del lenguaje de los nombres que las llevan dentro', () => {
    expect(clases('int interno = 0;')).toEqual([
      ['int', 'clave'],
      [' interno = 0;', null],
    ]);
  });

  it('un comentario y un texto se quedan enteros, con lo que lleven dentro', () => {
    expect(clases('return 1; // int de vuelta')).toEqual([
      ['return', 'clave'],
      [' 1; ', null],
      ['// int de vuelta', 'comentario'],
    ]);
    expect(clases(String.raw`printf("// \"int\"", '\'');`)).toEqual([
      ['printf(', null],
      [String.raw`"// \"int\""`, 'cadena'],
      [', ', null],
      [String.raw`'\''`, 'cadena'],
      [');', null],
    ]);
  });

  it('juntos son el renglón, toque lo que toque', () => {
    for (const { texto: renglon } of RENGLONES)
      for (const nombre of [null, 'caja'])
        expect(
          trocear(renglon, [2, 9], nombre)
            .map(({ texto: trozo }) => trozo)
            .join(''),
        ).toBe(renglon);
  });

  it('marca solo lo que toca, aunque empiece en medio de otro trozo', () => {
    const toca = trocear('for (int i = 0; i < n; i++) {', [16, 21]).filter((trozo) => trozo.toca);
    expect(toca.map(({ texto: trozo }) => trozo)).toEqual(['i < n']);
  });
});

describe('la variable que se mira', () => {
  const miradas = (renglon: string, nombre: string) =>
    trocear(renglon, null, nombre).flatMap(({ mirada, texto: trozo }) => (mirada ? [trozo] : []));

  it('es la que se llama así, y no el miembro de una partícula ni una palabra suelta', () => {
    expect(miradas('while (i < n && caja[i].x != x) {', 'x')).toEqual(['x']);
    expect(miradas('p->x = nueva;', 'x')).toEqual([]);
    expect(miradas('p->x = p->x + p->v; // p avanza', 'p')).toEqual(['p', 'p', 'p']);
    expect(miradas('printf("suma %d\\n", suma);', 'suma')).toEqual(['suma']);
  });

  it('se busca dentro de su función', () => {
    expect(dondeSeNombra(RENGLONES, 'main', 'rebotes')).toEqual([20, 27, 37]);
    expect(dondeSeNombra(RENGLONES, 'main', 'p')).toEqual([43, 44, 45]);
    expect(dondeSeNombra(RENGLONES, 'paso', 'p')).toEqual([57, 58, 60, 61, 64]);
    expect(dondeSeNombra(RENGLONES, 'buscar', 'i')).toEqual([81, 82, 83, 85, 88]);
  });
});

describe('la marca', () => {
  it('subraya la sentencia que toca y no el renglón entero', () => {
    expect(subrayado(tras(0))).toEqual([17, 'struct particula caja[] = {{0, 1}, {3, -1}, {7, 1}, {9, -1}}']);
    expect(subrayado(tras(5))).toEqual([23, 'int t = 0']);
    expect(subrayado(tras(6))).toEqual([23, 't < pasos']);
    expect(subrayado(tras(7))).toEqual([24, 'dibujar(caja, n, fila)']);
    expect(subrayado(tras(8))).toEqual([70, 'int casilla = 0']);
    expect(subrayado(tras(11))).toEqual([70, 'casilla++']);
  });

  it('una función que no devuelve nada acaba en su llave', () => {
    expect(subrayado(tras(55))).toEqual([77, '}']);
    expect(subrayado(tras(56))[0]).toBe(25);
  });

  it('en ningún paso se queda sin saber qué subrayar', () => {
    let estado = tras(0);
    while (estado.maquina.codigo === null) {
      expect(marcaDe(estado).tramo, `sentencia ${estado.maquina.hechas}`).not.toBeNull();
      estado = motor.reducir(estado, { tipo: 'sentencia' }).estado;
    }
    expect(marcaDe(estado)).toEqual({ numero: 54, tramo: null, clase: 'fin' });
  });

  it('se queda donde se ha parado el programa', () => {
    const parado = tras(1, { ...CONFIGURACION, donde: 5, preguntas: 'al-reves' }, 'final');
    expect(marcaDe(parado)).toEqual({ numero: 82, tramo: null, clase: 'parada' });
    expect(dondeEsperan(parado)).toEqual([43]);
  });
});

describe('dónde espera quien ha llamado', () => {
  it('en la línea de la llamada, hasta que vuelve', () => {
    expect(dondeEsperan(tras(7))).toEqual([]);
    expect(dondeEsperan(tras(8))).toEqual([24]);
    expect(dondeEsperan(tras(57))).toEqual([]);
    expect(dondeEsperan(tras(1, CONFIGURACION, 'final'))).toEqual([]);
  });
});

describe('el bloque de una línea', () => {
  it('va de un renglón en blanco al siguiente, y dice dónde acaba su comentario', () => {
    expect(bloqueDe(RENGLONES, 27)).toEqual({ desde: 23, codigo: 23, hasta: 29 });
    expect(bloqueDe(RENGLONES, 61)).toEqual({ desde: 56, codigo: 57, hasta: 66 });
  });

  it('en los extremos llega hasta el borde de la hoja', () => {
    expect(bloqueDe(RENGLONES, 1)).toEqual({ desde: 1, codigo: 1, hasta: 2 });
    expect(bloqueDe(RENGLONES, 88)).toEqual({ desde: 79, codigo: 80, hasta: 89 });
    expect(texto(90)).toBe('');
  });
});

/**
 * Lo que hay en la mesa en cada paso de cada caso. El primero se cuenta con los nueve objetos delante, y los demás, con
 * uno solo mirado de cerca.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';
import type { Escena } from './de-cerca.ts';
import {
  cambiarDeFuerza,
  conMasNumeros,
  curvaPorLaTabla,
  curvaSinEn,
  dosChispas,
  dosFuerzas,
  elDestructor,
  guardarLaDivision,
  laBaseDeOtra,
  laGuarda,
  lasMedias,
  loQueCaptura,
  pedirleElIman,
  preguntarALaFuerza,
  sumarVectores,
  unaChispa,
} from './escenas-de-cpp.ts';
import { dosPines, elPin, elPinEnCpp, laEdicion, sumarDistancias } from './escenas-de-rust.ts';

export type Estado =
  /** Los nueve, y los ladrillos que se señalan. */
  | { readonly en: 'mesa'; readonly mira: readonly string[] }
  | { readonly en: 'cerca'; readonly escena: Escena };

const mesa = (...mira: readonly string[]): Estado => ({ en: 'mesa', mira });
const cerca = (...escenas: readonly Escena[]): readonly Estado[] =>
  escenas.map((escena) => ({ en: 'cerca', escena }));

export const REPOSO: Estado = mesa();

const DOS_CHISPAS = [3, -1];
/** Detrás de `b` quedan 8 bytes de su bloque, vacíos, y el tamaño del siguiente, que son 48 y el 1 de `malloc`. */
const MAS_CORTO = { b: [10, 20], detras: [0, 49] } as const;

export const estadoDelPaso = pasosDe<Estado>({
  'una-chispa-por-dentro': [
    // Los otros veinte bytes: el puntero, lo de `malloc` y lo que sobra.
    mesa('chispa/puntero', 'chispa/cabecera', 'chispa/relleno'),
    mesa('chispa/cabecera'),
    mesa('fuerza/puntero'),
    mesa('guarda/accion', 'guarda/activa'),
    // Los doce que quita.
    mesa('virtual/direccion', 'virtual/relleno'),
    mesa('distancia'),
    mesa('pin/estado'),
  ],

  // — La chispa —
  'preguntar-la-altura': cerca(
    unaChispa({ ficha: ['altura()', '?'], luces: ['chispa/puntero'] }),
    unaChispa({ ficha: ['altura()', '…020 + 4'], laAltura: true, luces: ['chispa/mas-cuatro'] }),
    unaChispa({ ficha: ['altura()', '7'], laAltura: true, luces: ['chispa/dentro-1'] }),
  ),
  'otra-variable': cerca(
    unaChispa({ mas: [['brillo', '1']], ficha: ['sizeof', '8'], luces: ['chispa/dentro-5'] }),
    unaChispa({
      mas: [
        ['brillo', '1'],
        ['giro', '0'],
      ],
      ficha: ['sizeof', '8'],
      luces: ['chispa/cabecera', 'chispa/dentro-6'],
    }),
    unaChispa({
      mas: [
        ['brillo', '1'],
        ['giro', '0'],
      ],
      ficha: ['make', 'chispa.cpp'],
      luces: ['chispa/puntero', 'ficha'],
    }),
  ),
  'dos-duenos': cerca(
    dosChispas({
      una: ['una'],
      otra: ['otra = una'],
      luces: ['chispa/puntero', 'chispa/puntero-2'],
    }),
    dosChispas({ borrada: true, una: ['una'], otra: null, luces: ['chispa/dentro-0', 'chispa/dentro-2'] }),
    dosChispas({ borrada: true, una: ['altura()', 'casi 0'], otra: null, luces: ['chispa/puntero'] }),
    dosChispas({
      borrada: true,
      una: ['delete d', 'ya libre'],
      otra: null,
      luces: ['chispa/dentro-2', 'ficha'],
    }),
  ),
  'quien-escribe-el-destructor': cerca(
    elDestructor('nivel.cpp', ['~Chispa()', 'no compila'], ['chispa/tapado', 'ficha']),
    elDestructor('nivel.cpp', ['~Chispa();', 'compila'], ['ficha']),
    elDestructor(
      'chispa.cpp',
      ['= default;', 'compila'],
      ['ficha', ...[0, 1, 2, 3, 4].map((i) => `chispa/dentro-${String(i)}`)],
    ),
  ),

  // — Las curvas —
  'la-misma-llamada': cerca(
    curvaPorLaTabla({ clase: 'Recta', luces: ['virtual/direccion'] }),
    curvaPorLaTabla({ clase: 'Recta', salta: true, luces: ['tabla-Recta-2', 'funcion-Recta'] }),
    curvaPorLaTabla({ clase: 'Recta', salta: true, contesta: '0,75', luces: ['virtual/dato', 'respuesta'] }),
    curvaPorLaTabla({
      clase: 'Escalon',
      salta: true,
      contesta: '1',
      luces: ['virtual/direccion', 'tabla-Escalon-2', 'funcion-Escalon', 'respuesta'],
    }),
  ),
  'mas-numeros': cerca(
    conMasNumeros(1, ['virtual/relleno']),
    conMasNumeros(2, ['virtual/dato-1', 'recurrente/dato-1']),
    conMasNumeros(3, ['virtual/dato-2', 'virtual/relleno', 'recurrente/dato-2']),
  ),
  'la-media-de-las-dos-maneras': cerca(
    lasMedias({ conCrtp: false, copias: false, luces: ['fichas-virtual'] }),
    lasMedias({ conCrtp: true, copias: false, luces: ['fichas-recurrente'] }),
    lasMedias({ conCrtp: true, copias: true, luces: ['media-Recta', 'media-Suave', 'media-Escalon'] }),
  ),
  'la-base-equivocada': cerca(
    laBaseDeOtra({ numero: ['veces', '8'], ficha: ['media()', '?'], luces: ['recurrente/dato'] }),
    laBaseDeOtra({
      numero: ['hasta', '8'],
      ficha: ['media()', '4,5'],
      loLee: true,
      luces: ['recurrente/dato', 'media'],
    }),
    laBaseDeOtra({ numero: ['veces', '8'], ficha: ['Parpadeo p;', 'no compila'], luces: ['ficha'] }),
  ),
  'la-que-olvida-en': cerca(
    curvaSinEn(false, ['Rebote r;', 'compila'], ['recurrente/dato', 'ficha']),
    curvaSinEn(true, ['r.media()', 'no compila'], ['recurrente/llama', 'ficha']),
  ),

  // — La fuerza —
  'preguntar-a-la-fuerza': cerca(
    preguntarALaFuerza('modelo', '?', ['fuerza/puntero']),
    preguntarALaFuerza('tabla', '?', ['fuerza/direccion', 'casilla-3']),
    preguntarALaFuerza('funcion', '?', ['casilla-3', 'funcion']),
    preguntarALaFuerza('funcion', '(0; −9,8)', ['fuerza/peso', 'ficha']),
  ),
  'un-viento-en-su-sitio': cerca(
    cambiarDeFuerza('pedido', ['viento/direccion', 'viento/fuerza', 'viento/desde', 'viento/hasta']),
    cambiarDeFuerza('cambiado', ['fuerza/puntero']),
    cambiarDeFuerza('devuelto', ['ficha']),
  ),
  'copiar-la-fuerza': cerca(
    dosFuerzas({
      f: '…040',
      g: null,
      modelos: [true, false],
      fichas: [['modelo', 'copia()'], ['g = f']],
      luces: ['fuerza/direccion', 'ficha'],
    }),
    dosFuerzas({
      f: '…040',
      g: '…060',
      modelos: [true, true],
      fichas: [['modelo', 'copia()'], ['g = f']],
      luces: ['copia/direccion', 'copia/peso', 'fuerza/puntero-2'],
    }),
    dosFuerzas({
      f: null,
      g: '…060',
      modelos: [false, true],
      fichas: [['borrada'], ['g.en(p)', '(0; −9,8)']],
      luces: ['copia/peso', 'ficha-2'],
    }),
  ),
  'mover-la-fuerza': cerca(
    dosFuerzas({
      f: '…040',
      g: null,
      modelos: [true],
      fichas: [['f'], ['move(f)']],
      luces: ['fuerza/puntero'],
    }),
    dosFuerzas({
      f: '0',
      g: '…040',
      modelos: [true],
      fichas: [['f'], ['move(f)']],
      luces: ['fuerza/puntero', 'fuerza/puntero-2'],
    }),
    dosFuerzas({
      f: '0',
      g: '…040',
      modelos: [true],
      fichas: [['f.en(p)', 'se para'], ['move(f)']],
      luces: ['ficha'],
    }),
  ),
  'pedirle-otra-cosa': cerca(
    pedirleElIman(['f.centro', 'no compila'], ['iman/x', 'iman/y', 'ficha']),
    pedirleElIman(['dynamic_cast', 'no compila'], ['iman/direccion', 'ficha']),
  ),

  // — La cuenta —
  'hacer-la-cuenta': cerca(
    sumarVectores({ luces: ['cuenta/a', 'cuenta/b'] }),
    sumarVectores({ y: [11, 0, 0, 0], luces: ['a-0', 'b-0', 'y-0'] }),
    sumarVectores({ y: [11, 22, 33, 44], luces: ['y-0', 'y-1', 'y-2', 'y-3'] }),
  ),
  'cambiar-un-lado': cerca(
    sumarVectores({ nombre: 'suma', luces: ['cuenta/a', 'cuenta/b'] }),
    sumarVectores({ nombre: 'suma', a: [5, 2, 3, 4], luces: ['a-0'] }),
    sumarVectores({ nombre: 'suma', a: [5, 2, 3, 4], y: [15, 22, 33, 44], luces: ['a-0', 'y-0'] }),
  ),
  'uno-mas-corto': cerca(
    sumarVectores({ ...MAS_CORTO, luces: ['cuenta/a', 'cuenta/b'] }),
    sumarVectores({ ...MAS_CORTO, y: [11, 22, 0, 0], luces: ['b-0', 'b-1', 'y-0', 'y-1'] }),
    sumarVectores({ ...MAS_CORTO, y: [11, 22, 3, 4], luces: ['detras-0', 'detras-1', 'y-2', 'y-3'] }),
  ),
  'guardada-para-luego': cerca(
    guardarLaDivision(true, [['auto cuenta = …;', 0, 12]], ['cuenta/a', 'cuenta/b']),
    guardarLaDivision(false, [['auto cuenta = …;', 0, 12]], ['cuenta/hilo-a', 'cuenta/hilo-b']),
    guardarLaDivision(
      false,
      [
        ['-O0: bien', 0, 7],
        ['-O1: se para', 7.3, 8.7],
      ],
      ['ficha-1'],
    ),
  ),

  // — La guarda —
  'falla-al-escribir': cerca(
    laGuarda({ linea: 1, abiertos: 4, activa: 1, luces: ['abiertos', 'guarda/accion', 'guarda/activa'] }),
    laGuarda({ linea: 2, lanza: true, abiertos: 4, activa: 1, luces: ['lanza'] }),
    laGuarda({ linea: 4, lanza: true, abiertos: 3, activa: 1, luces: ['abiertos', 'guarda/activa'] }),
  ),
  'todo-ha-ido-bien': cerca(
    laGuarda({ linea: 2, abiertos: 4, activa: 1 }),
    laGuarda({ linea: 3, abiertos: 4, activa: 0, luces: ['guarda/activa'] }),
    laGuarda({ linea: 4, abiertos: 4, activa: null, luces: ['abiertos'] }),
  ),
  'nadie-la-suelta': cerca(
    laGuarda({ suelta: false, linea: 2, abiertos: 4, activa: 1, luces: ['guarda/activa'] }),
    laGuarda({ suelta: false, linea: 4, abiertos: 3, activa: null, luces: ['abiertos'] }),
  ),
  'lo-que-lleva-la-accion': cerca(
    loQueCaptura(1, '[&v]', ['guarda/accion']),
    loQueCaptura(3, '[&v, &indice, antes]', ['guarda/accion', 'guarda/accion-2', 'guarda/accion-3']),
    loQueCaptura(0, '[] { --global; }', ['guarda/activa']),
  ),

  // — El pin —
  'pasar-a-salida': cerca(
    elPin({ registro: 0, estado: 'Entrada', ficha: ['pin.esta_alto()', 'false'], luces: ['bit-5'] }),
    elPin({
      registro: 0b10,
      estado: 'Salida',
      ficha: ['pin.a_salida()', 'Pin<Salida>'],
      luces: ['bit-1', 'pin/estado'],
    }),
    elPin({ registro: 0b1_0010, estado: 'Salida', ficha: ['pin.sube()', '0b00010010'], luces: ['bit-4'] }),
    elPin({
      registro: 0b1_0010,
      estado: 'Salida',
      ficha: ['pin.esta_alto()', 'no compila'],
      luces: ['ficha', 'pin/estado'],
    }),
  ),
  'el-mismo-en-cpp': cerca(
    elPinEnCpp(false, ['pin/estado', 'pin/relleno']),
    elPinEnCpp(true, ['pin/estado']),
  ),
  'dos-pines-un-registro': cerca(
    dosPines({
      registro: 0,
      uno: 'Entrada',
      ficha: ['Pin::nuevo(registro)', 'dos veces'],
      luces: ['pin/direccion', 'pin/direccion-2'],
    }),
    dosPines({
      registro: 0b1_0010,
      uno: 'Salida',
      ficha: ['uno.sube()', '0b00010010'],
      luces: ['bit-1', 'bit-4', 'pin/estado'],
    }),
    dosPines({
      registro: 0b1_0010,
      uno: 'Salida',
      ficha: ['otro.esta_alto()', 'false'],
      luces: ['pin/estado-2', 'bit-5', 'ficha'],
    }),
  ),

  // — El tipo nuevo —
  'sumar-millas': cerca(
    sumarDistancias({
      tipos: ['f64', 'f64', 'f64'],
      coche: ['en_coche', '10'],
      suma: '13,5',
      luces: ['suma'],
    }),
    sumarDistancias({
      tipos: ['Kilometros', 'Millas'],
      coche: ['en_coche', '10'],
      suma: 'no compila',
      luces: ['suma'],
    }),
    sumarDistancias({
      tipos: ['Kilometros', 'Kilometros', 'Kilometros'],
      coche: ['into()', '16,09'],
      suma: '19,59',
      luces: ['distancia/otro', 'suma'],
    }),
  ),

  // — El guardián —
  'editar-y-soltar': cerca(
    laEdicion({ chispas: [], caja: [0, 0], ficha: ['edita()'], luces: ['edicion/direccion'] }),
    laEdicion({
      chispas: DOS_CHISPAS,
      caja: [0, 0],
      ficha: ['push(3.0)', 'push(-1.0)'],
      luces: ['suelo/chispa-0', 'suelo/chispa-1', 'escena/chispas'],
    }),
    laEdicion({
      chispas: DOS_CHISPAS,
      caja: [-1, 3],
      guardian: false,
      ficha: ['drop()'],
      luces: ['suelo/caja', 'escena/desde', 'escena/hasta'],
    }),
  ),
  'olvidar-al-guardian': cerca(
    laEdicion({
      chispas: [...DOS_CHISPAS, 50],
      caja: [-1, 3],
      ficha: ['push(50.0)'],
      luces: ['suelo/chispa-2', 'escena/chispas'],
    }),
    laEdicion({
      chispas: [...DOS_CHISPAS, 50],
      caja: [-1, 3],
      guardian: false,
      ficha: ['forget(e)'],
      luces: ['ficha', 'suelo/caja'],
    }),
  ),
  'mirar-a-medias': cerca(
    laEdicion({
      chispas: [...DOS_CHISPAS, 9],
      caja: [-1, 3],
      ficha: ['push(9.0)'],
      luces: ['suelo/chispa-2', 'escena/chispas'],
    }),
    laEdicion({
      chispas: [...DOS_CHISPAS, 9],
      caja: [-1, 3],
      ficha: ['escena.caja()', 'no compila'],
      luces: ['ficha', 'suelo/caja'],
    }),
  ),
}) satisfies EstadoDelPaso<Estado>;

/**
 * Los registros y la memoria, que son lo que cambia una instrucción. Los registros van detrás de ella y la memoria
 * delante, y así se ven las tres cosas juntas de cerca.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { Estado } from './casos.ts';
import { bytesDeLaLista, elementoEn, escrito, LISTA, loQueHace, POR_ELEMENTO } from './que-hace.ts';
import type { Hecho, Situacion } from './que-hace.ts';
import { ANCHO, BANDEJA, CASILLA, enHexadecimal, loQueOcupan, nombrados, PEANA, xDeCasilla } from './tira.ts';

const LETRA = 1.64;
/** La cuenta de la dirección. Con ella más corta, al acercarse caben también los bytes que hay debajo. */
const DE_CUENTA = 1.25;
const GRUESO = 0.3;
/** Lo que queda entre las instrucciones y lo que tienen detrás y delante. */
const HUECO = 0.35;
/** Lo que asoma el taco a los lados de su número, y lo que se deja entre lo escrito en un registro. */
const RODEA = 0.5;
const SEPARA = 0.45;

/** Las cifras son más estrechas que la letra del código. En un número de once se nota. */
const anchoDeNumero = (texto: string, cuerpo: number): number => texto.length * cuerpo * 0.52;
const numeroQueCabe = (texto: string, ancho: number): number =>
  Math.min(LETRA, ancho / anchoDeNumero(texto, 1));

/** Lo que se ve en un paso: cómo están los registros y la lista, y qué ha hecho la instrucción, si ya ha hecho algo. */
interface Escena {
  readonly estado: Estado;
  readonly ahora: Situacion;
  readonly hecho: Hecho | null;
}
export function escenaDe(estado: Estado): Escena {
  const { corre, bytes, salta, antes, llega } = estado;
  // Con los bits a medio leer no se sabe qué va a hacer, y `iretl` no la ejecuta un programa corriente.
  const hecho = llega === 'bits' ? null : loQueHace(corre, bytes[corre].slice(salta), antes);
  return { estado, hecho, ahora: llega === 'final' && hecho !== null ? hecho.despues : antes };
}

const FONDO_DEL_TACO = LETRA;
/** El número que viaja. Es siempre el mismo taco, y por eso se le ve ir de un sitio a otro. */
const taco = (id: 'dato' | 'puntero', pieza: string, texto: string, en: V3, ancho: number): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide: [ancho, GRUESO, FONDO_DEL_TACO],
  material: 'dato',
  luz: 1,
  aparte: [0, 1.6, 0],
  impresos: [{ texto, en: [0, 0], cuerpo: numeroQueCabe(texto, ancho - RODEA) }],
});

/* ---- Los registros ---- */

const FONDO_DE_REGISTROS = 2.2;
/** Lo que ocupa cada uno: el de la dirección, el de la `i` y el del dato. Al que más se escribe se le da más sitio. */
const ANCHOS = {
  'x86-64': { direccion: 8.5, indice: 5.6, dato: 16.1 },
  aarch64: { direccion: 18.4, indice: 0, dato: 12.2 },
  riscv64: { direccion: 18.4, indice: 0, dato: 12.2 },
} as const satisfies Readonly<Record<Isa, object>>;
const ENTRE = 0.4;

interface Papel {
  readonly sitio: number;
  readonly x: number;
  readonly ancho: number;
}
/** En el orden en que los nombra la instrucción, para que cada uno quede cerca de sus bits. */
function papeles({ corre }: Estado, { registros }: Situacion): readonly Papel[] {
  const { direccion, indice, dato } = ANCHOS[corre];
  const conIndice = (registros[1] ?? null) !== null;
  // Donde no hace falta la `i`, su sitio es para la dirección.
  const deMas = conIndice || indice === 0 ? 0 : indice + ENTRE;
  const suyos = [
    { sitio: 0, ancho: direccion + deMas },
    ...(conIndice ? [{ sitio: 1, ancho: indice }] : []),
    { sitio: 2, ancho: dato },
  ];
  const enOrden = corre === 'x86-64' ? suyos.toReversed() : suyos;
  const todo = enOrden.reduce((suma, { ancho }) => suma + ancho + ENTRE, -ENTRE);
  return enOrden.map(({ sitio, ancho }, i) => {
    const antes = enOrden.slice(0, i).reduce((suma, uno) => suma + uno.ancho + ENTRE, 0);
    return { sitio, ancho, x: antes + ancho / 2 - todo / 2 };
  });
}

const MARGEN = 0.35;
/** Lo que se escribe en un registro, de izquierda a derecha: su nombre, de dónde sale lo que guarda y lo que guarda. */
function renglon({ x, ancho }: Papel, nombre: string, valor: string, cuenta: string) {
  const deNombre = anchoDeLetra(nombre, LETRA);
  const cabe = ancho - 2 * MARGEN - deNombre - SEPARA;
  const deValor = Math.min(anchoDeNumero(valor, LETRA) + RODEA, cabe);
  const cuerpo =
    cuenta === '' ? 0 : Math.min(LETRA, (cabe - deValor - SEPARA) / anchoDeLetra(`${cuenta} =`, 1));
  // Una cuenta de números muy largos no cabe, y con letra diminuta no la leería nadie.
  const conCuenta = cuerpo >= 1.2 ? `${cuenta} =` : '';
  const deCuenta = conCuenta === '' ? 0 : anchoDeLetra(conCuenta, cuerpo) + SEPARA;
  const todo = deNombre + SEPARA + deCuenta + deValor;
  // Cada papel escribe hacia el centro de la mesa, y así lo que dice queda cerca de lo que lo cambia.
  const empieza = x < 0 ? ancho / 2 - MARGEN - todo : MARGEN - ancho / 2;
  return {
    nombre: empieza + deNombre / 2,
    cuenta: { texto: conCuenta, cuerpo, x: empieza + deNombre + SEPARA + (deCuenta - SEPARA) / 2 },
    valor: { x: empieza + todo - deValor / 2, ancho: deValor },
  };
}

function registros({ estado, ahora, hecho }: Escena): readonly Solido[] {
  const { llega } = estado;
  const z = loQueOcupan(estado).detras - HUECO - FONDO_DE_REGISTROS / 2;
  const cuentas = llega === 'final' ? (hecho?.cuentas ?? {}) : {};
  const usados = new Set([...nombrados(estado), ...Object.keys(cuentas)]);
  const suyos = papeles(estado, ahora).flatMap((papel): readonly Solido[] => {
    const { sitio, x, ancho } = papel;
    const suyo = ahora.registros[sitio] ?? null;
    if (suyo === null) return [];
    const { nombre } = suyo;
    const texto = escrito(suyo.vale);
    const cambia = cuentas[nombre] !== undefined;
    const sale = llega === 'dato' && hecho?.acceso?.escribe === true && sitio === 2;
    const sitios = renglon(papel, nombre, texto, cuentas[nombre] ?? '');
    return [
      {
        id: `registro-${sitio}`,
        pieza: 'registros',
        forma: 'caja',
        en: [x, BANDEJA, z],
        mide: [ancho, GRUESO, FONDO_DE_REGISTROS - 0.3],
        material: 'papel',
        tono: usados.has(nombre) ? 0 : -0.35,
        aparte: [0, 1.4, 0],
        impresos: [
          { texto: nombre, en: [sitios.nombre, 0], cuerpo: LETRA, tinta: 'acento', letra: 'codigo' },
          ...(sitios.cuenta.texto === ''
            ? []
            : [
                {
                  texto: sitios.cuenta.texto,
                  en: [sitios.cuenta.x, 0],
                  cuerpo: sitios.cuenta.cuerpo,
                } as const,
              ]),
          ...(cambia || sale
            ? []
            : [
                {
                  texto,
                  en: [sitios.valor.x, 0],
                  cuerpo: numeroQueCabe(texto, sitios.valor.ancho - RODEA),
                } as const,
              ]),
        ],
      },
      ...(cambia || sale
        ? [
            taco(
              sitio === 2 ? 'dato' : 'puntero',
              'registros',
              texto,
              [x + sitios.valor.x, BANDEJA + GRUESO, z],
              sitios.valor.ancho,
            ),
          ]
        : []),
    ];
  });
  return [
    {
      id: 'bandeja-registros',
      pieza: 'registros',
      forma: 'caja',
      en: [0, 0, z],
      mide: [ANCHO, BANDEJA, FONDO_DE_REGISTROS],
      material: 'carton',
    },
    ...suyos,
  ];
}

/* ---- La memoria ---- */

/** De atrás adelante, contado desde su borde: la dirección, los bytes que hay en ella y los números de la lista. */
const DE_MEMORIA = { fondo: 5.1, direccion: 1.1, bytes: 2.5, lista: 3.98 } as const;
const DE_ELEMENTO = POR_ELEMENTO * CASILLA - 0.1;
const entre = (desde: number, cuantos: number): number =>
  (xDeCasilla(desde) + xDeCasilla(desde + cuantos - 1)) / 2;
/** Lo que ocupan en la mesa unos cuantos bytes seguidos, con el borde de cobre que los señala. */
const loQueMiden = (desde: number, cuantos: number): number =>
  xDeCasilla(desde + cuantos - 1) - xDeCasilla(desde) + CASILLA + 0.04;

/** La cuenta de la dirección, tal como se escribiría, o lo que se lleva de ella. */
function cuentaDe({ estado, hecho }: Escena): string | null {
  const suma = estado.aMedias?.suma;
  if (suma !== undefined) return suma.join(' ');
  if (hecho === null || hecho.direccion === null) return null;
  const { sumandos, da } = hecho.direccion;
  const sale = sumandos.length === 1 ? escrito(da) : `${sumandos.join(' ')} = ${escrito(da)}`;
  return hecho.noSePuede === null ? sale : `${sale}: ahí no hay nada`;
}

/** Hasta dónde se puede escribir en la mesa, contado desde el centro. */
const TOPE = ANCHO / 2 - 0.2;
/**
 * Dónde van el papel de la dirección y, a su lado, lo que se ha leído. El papel, lo más cerca del centro que se puede
 * sin dejar de estar encima de sus bytes. El número va a su derecha, y si ahí no cabe, a su izquierda.
 */
function ponerJuntos({
  centro,
  deBytes,
  ancho,
  dato,
}: Readonly<Record<'centro' | 'deBytes' | 'ancho' | 'dato', number>>) {
  const holgura = (ancho - deBytes) / 2;
  const acercar = (desde: number, hasta: number): number => Math.max(desde, Math.min(hasta, 0));
  const [desde, hasta] = [
    Math.max(centro - holgura, ancho / 2 - TOPE),
    Math.min(centro + holgura, TOPE - ancho / 2),
  ];
  if (dato === 0) return { x: acercar(desde, hasta), lado: 1, dato };
  const alDato = ancho / 2 + ENTRE;
  if (TOPE - alDato - dato >= desde)
    return { x: acercar(desde, Math.min(hasta, TOPE - alDato - dato)), lado: 1, dato };
  if (dato + alDato - TOPE <= hasta)
    return { x: acercar(Math.max(desde, dato + alDato - TOPE), hasta), lado: -1, dato };
  // No cabe entero en ningún lado: se escribe más pequeño en el que tiene más sitio.
  const lado = centro > 0 ? -1 : 1;
  const x = lado === 1 ? desde : hasta;
  return { x, lado, dato: TOPE - alDato - lado * x };
}

function direccion(escena: Escena, borde: number): readonly Solido[] {
  const { estado, hecho } = escena;
  const texto = cuentaDe(escena);
  if (texto === null) return [];
  const z = borde + DE_MEMORIA.direccion;
  const { acceso = null, dato = null } = hecho ?? {};
  const [centro, deBytes] =
    acceso === null
      ? [0, 0]
      : [entre(acceso.desde - LISTA, acceso.cuantos), loQueMiden(acceso.desde - LISTA, acceso.cuantos)];
  const ancho = Math.max(anchoDeLetra(texto, DE_CUENTA) + RODEA, deBytes);
  const leido =
    estado.llega === 'dato' && acceso !== null && !acceso.escribe && dato !== null ? escrito(dato) : null;
  const suyo = ponerJuntos({
    centro,
    deBytes,
    ancho,
    dato: leido === null ? 0 : anchoDeNumero(leido, LETRA) + RODEA,
  });
  return [
    {
      id: 'direccion',
      pieza: 'direccion',
      forma: 'caja',
      en: [suyo.x, BANDEJA + PEANA, z],
      mide: [ancho, 0.12, FONDO_DEL_TACO],
      material: 'papel',
      tono: 0.2,
      aparte: [0, 1.6, 0],
      impresos: [{ texto, en: [0, 0], cuerpo: DE_CUENTA, tinta: 'acento' }],
    },
    ...(leido === null
      ? []
      : [
          taco(
            'dato',
            'memoria',
            leido,
            [suyo.x + suyo.lado * (ancho / 2 + ENTRE + suyo.dato / 2), BANDEJA, z],
            suyo.dato,
          ),
        ]),
  ];
}

function memoria(escena: Escena): readonly Solido[] {
  const { estado, ahora, hecho } = escena;
  const { llega } = estado;
  const borde = loQueOcupan(estado).delante + HUECO;
  const acceso = hecho?.acceso ?? null;
  const desde = acceso === null ? 0 : acceso.desde - LISTA;
  const tocado = (byte: number): boolean => acceso !== null && byte >= desde && byte < desde + acceso.cuantos;
  const encendidos = (llega === 'dato' && acceso?.escribe === false) || llega === 'final';
  const bytes = bytesDeLaLista(ahora.lista);
  // Quien lee detrás de la lista encuentra otros bytes. De esos no se sabe nada, y el cartón se alarga para que quepan.
  const detras = Array.from(
    { length: Math.max(0, desde + (acceso?.cuantos ?? 0) - bytes.length) },
    () => '?',
  );
  const derecha =
    detras.length === 0
      ? ANCHO / 2
      : entre(bytes.length, detras.length) + loQueMiden(bytes.length, detras.length) / 2 + 0.45;
  const deLaLista = ahora.lista.flatMap((valor, cual): readonly Solido[] => {
    const nombre = elementoEn(cual);
    const conNombre = `${nombre}: ${escrito(valor)}`;
    const texto = conNombre.length > 8 ? escrito(valor) : conNombre;
    const en: V3 = [entre(cual * POR_ELEMENTO, POR_ELEMENTO), BANDEJA, borde + DE_MEMORIA.lista];
    const cambia = llega === 'final' && hecho?.cuentas[nombre] !== undefined;
    return [
      {
        id: `elemento-${cual}`,
        pieza: 'memoria',
        forma: 'caja',
        en,
        mide: [DE_ELEMENTO, GRUESO, FONDO_DEL_TACO],
        material: 'papel',
        aparte: [0, 1.4, 0],
        impresos: cambia ? [] : [{ texto, en: [0, 0], cuerpo: numeroQueCabe(texto, DE_ELEMENTO - RODEA) }],
      },
      ...(cambia ? [taco('dato', 'memoria', texto, [en[0], BANDEJA + GRUESO, en[2]], DE_ELEMENTO)] : []),
    ];
  });
  const deBytes = [...bytes.map(enHexadecimal), ...detras].map((texto, cual): Solido => {
    const suyo = tocado(cual);
    return {
      id: `byte-${cual}`,
      pieza: suyo ? 'direccion' : 'memoria',
      forma: 'caja',
      en: [xDeCasilla(cual), BANDEJA + (suyo ? PEANA : 0), borde + DE_MEMORIA.bytes],
      mide: [CASILLA - 0.06, GRUESO, 1.1],
      material: 'papel',
      tono: suyo ? 0.25 : 0,
      luz: suyo && encendidos ? 1 : 0,
      aparte: [0, suyo ? 1.6 : 0.7, 0],
      // Solo los que se leen enseñan lo que guardan: los demás ya lo dicen todos juntos en su papel.
      ...(suyo ? { impresos: [{ texto, en: [0, 0], cuerpo: 0.65, letra: 'codigo' } as const] } : {}),
    };
  });
  const [atras, adelante] = [DE_MEMORIA.direccion - 0.7, DE_MEMORIA.bytes + 0.65];
  const senalados: readonly Solido[] =
    acceso === null
      ? []
      : [
          {
            id: 'senala',
            pieza: 'direccion',
            forma: 'caja',
            en: [entre(desde, acceso.cuantos), BANDEJA, borde + (atras + adelante) / 2],
            mide: [loQueMiden(desde, acceso.cuantos), PEANA, adelante - atras],
            material: 'cobre',
            aparte: [0, 1.6, 0],
          },
        ];
  return [
    {
      id: 'bandeja-memoria',
      pieza: 'memoria',
      forma: 'caja',
      en: [(derecha - ANCHO / 2) / 2, 0, borde + DE_MEMORIA.fondo / 2],
      mide: [ANCHO / 2 + derecha, BANDEJA, DE_MEMORIA.fondo],
      material: 'carton',
    },
    ...deLaLista,
    ...deBytes,
    ...senalados,
    ...direccion(escena, borde),
  ];
}

export function mesa(estado: Estado): readonly Solido[] {
  const escena = escenaDe(estado);
  return [...registros(escena), ...memoria(escena)];
}

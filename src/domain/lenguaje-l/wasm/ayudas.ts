/**
 * Lo que lleva cualquier programa de L compilado a WebAssembly: lo que le pide al anfitrión, sus variables
 * globales, las cuentas que se vigilan y la función que mueve muchas partículas de una vez.
 */
import { CLASES_DE_FALLO, type ClaseDeFallo, type Sitio } from '../fallos.ts';
import type { Nativa } from '../tipos.ts';
import {
  COPIA,
  CRECE,
  PAGINAS,
  abre,
  cambiaGlobal,
  constanteF64,
  constanteI32,
  constanteI64,
  guardaMemoria,
  leeGlobal,
  leeMemoria,
  llama,
  sale,
  type FirmaWasm,
  type GlobalBinaria,
  type InstruccionWasm,
} from './ensamblador.ts';
import { Escritor, type FuncionWasm } from './escritor.ts';

/** Lo que pone el anfitrión, en el orden de sus números. */
export const IMPORTADAS = [
  { nombre: 'falla', firma: { parametros: ['i32', 'i32', 'i32'], resultado: null } },
  { nombre: 'une', firma: { parametros: ['i32', 'i32', 'i32', 'i32'], resultado: 'i32' } },
  { nombre: 'iguales', firma: { parametros: ['i32', 'i32', 'i32', 'i32'], resultado: 'i32' } },
  { nombre: 'texto_e', firma: { parametros: ['i64'], resultado: 'i32' } },
  { nombre: 'texto_n', firma: { parametros: ['f64'], resultado: 'i32' } },
  { nombre: 'escribe', firma: { parametros: ['i32', 'i32', 'i32'], resultado: null } },
  { nombre: 'resto', firma: { parametros: ['f64', 'f64'], resultado: 'f64' } },
] as const satisfies readonly { readonly nombre: string; readonly firma: FirmaWasm }[];
type Importada = (typeof IMPORTADAS)[number]['nombre'];

/** Las variables globales que llevan todos los módulos, delante de las del programa. */
export const FIJAS = [
  // Lo que queda por gastar y los niveles que quedan libres.
  { nombre: 'presupuesto', tipo: 'i64', exportada: true },
  { nombre: 'niveles', tipo: 'i32', exportada: true },
  // Hasta dónde está ocupada la memoria.
  { nombre: 'cima', tipo: 'i32', exportada: true },
  // Dónde está la llamada en curso, por si es a una nativa que falla.
  { nombre: 'linea', tipo: 'i32', exportada: false },
  { nombre: 'columna', tipo: 'i32', exportada: false },
  { nombre: 'radio', tipo: 'f64', exportada: true },
  { nombre: 'lado', tipo: 'f64', exportada: true },
  // Lo que usa `mueve`: con qué empieza cada llamada, dónde está la copia de la memoria, y por dónde va.
  { nombre: 'presupuesto_entero', tipo: 'i64', exportada: true },
  { nombre: 'niveles_enteros', tipo: 'i32', exportada: true },
  { nombre: 'base', tipo: 'i32', exportada: true },
  { nombre: 'copia', tipo: 'i32', exportada: true },
  { nombre: 'ocupada', tipo: 'i32', exportada: true },
  { nombre: 'cual', tipo: 'i32', exportada: true },
  { nombre: 'regla', tipo: 'i32', exportada: true },
  { nombre: 'gastado', tipo: 'i64', exportada: true },
] as const satisfies readonly Omit<GlobalBinaria, 'inicial'>[];
export type Fija = (typeof FIJAS)[number]['nombre'];
const lugarDeFija = (nombre: Fija): number => FIJAS.findIndex((fija) => fija.nombre === nombre);
export const leeFija = (nombre: Fija): InstruccionWasm => leeGlobal(lugarDeFija(nombre), nombre);
export const cambiaFija = (nombre: Fija): InstruccionWasm => cambiaGlobal(lugarDeFija(nombre), nombre);

/** Los dos primeros textos son siempre estos. */
export const TEXTOS_FIJOS = ['falso', 'cierto'];

export const numeroDeFallo = (clase: ClaseDeFallo): number => CLASES_DE_FALLO.indexOf(clase) + 1;

// Las ayudas que llevan todos los programas

export const AYUDAS = ['gasta', 'abre', 'pide', 'suma', 'resta', 'mul', 'div', 'mod', 'ent', 'abs'] as const;
type Ayuda = (typeof AYUDAS)[number];
const numeroDeImportada = (nombre: Importada): number =>
  IMPORTADAS.findIndex((importada) => importada.nombre === nombre);
export const llamaAlAnfitrion = (nombre: Importada): InstruccionWasm =>
  llama(numeroDeImportada(nombre), nombre);
export const llamaAyuda = (nombre: Ayuda): InstruccionWasm =>
  llama(IMPORTADAS.length + AYUDAS.indexOf(nombre), nombre);
const DEL_MODULO: readonly (Importada | Ayuda)[] = [...IMPORTADAS.map(({ nombre }) => nombre), ...AYUDAS];
/**
 * A cuál de las funciones que llevan todos los módulos llama una instrucción, si llama a alguna. Se mira por su número:
 * el programa puede tener otra que se llame igual.
 */
export const queNoEsDelPrograma = ({ texto, bytes }: InstruccionWasm): Importada | Ayuda | null =>
  texto.startsWith('call $') ? (DEL_MODULO[bytes[1] ?? Infinity] ?? null) : null;

const FIRMA_DE_CUENTA: FirmaWasm = { parametros: ['i64', 'i64', 'i32', 'i32'], resultado: 'i64' };

export function escribirAyuda(ayuda: Ayuda): FuncionWasm {
  const deCuenta = ['a', 'b', 'linea', 'columna'];
  const hacer = (
    firma: FirmaWasm,
    parametros: readonly string[],
    cuerpo: (escritor: Escritor, falla: (clase: ClaseDeFallo) => void) => void,
  ): FuncionWasm => {
    const escritor = new Escritor(parametros);
    const [linea, columna] = [parametros.indexOf('linea'), parametros.indexOf('columna')];
    // Con la condición ya en la pila: si se cumple, el programa se para.
    const falla = (clase: ClaseDeFallo): void => {
      escritor.pon(
        abre('if'),
        constanteI32(numeroDeFallo(clase)),
        escritor.lee(linea),
        escritor.lee(columna),
      );
      escritor.pon(llamaAlAnfitrion('falla'), 'unreachable', 'end');
    };
    cuerpo(escritor, falla);
    escritor.pon('end');
    const { locales, nombres, instrucciones } = escritor;
    return { nombre: ayuda, nodo: null, firma, locales, nombresDeLocales: nombres, instrucciones };
  };
  const gastar = (e: Escritor, falla: (clase: ClaseDeFallo) => void): void => {
    e.pon(leeFija('presupuesto'), 'i64.eqz');
    falla('presupuesto-agotado');
    e.pon(leeFija('presupuesto'), constanteI64(1n), 'i64.sub');
    e.pon(cambiaFija('presupuesto'));
  };
  switch (ayuda) {
    case 'gasta':
      return hacer({ parametros: ['i32', 'i32'], resultado: null }, ['linea', 'columna'], gastar);
    case 'abre':
      return hacer(
        { parametros: ['i32', 'i32', 'i32'], resultado: null },
        ['cuantos', 'linea', 'columna'],
        (e, falla) => {
          gastar(e, falla);
          e.pon(e.lee(0), leeFija('niveles'), 'i32.gt_u');
          falla('pila-agotada');
          e.pon(leeFija('niveles'), e.lee(0), 'i32.sub', cambiaFija('niveles'));
        },
      );
    case 'pide':
      return hacer({ parametros: ['i32'], resultado: 'i32' }, ['bytes'], (e) => {
        const donde = e.nueva('i32', 'donde');
        e.pon(leeFija('cima'), e.pasaPor(donde), e.lee(0), 'i32.add', cambiaFija('cima'));
        // La memoria crece de 64 KiB en 64 KiB. Si ya no puede, lo dice el anfitrión.
        e.pon(leeFija('cima'), PAGINAS, constanteI32(65_536), 'i32.mul', 'i32.gt_u', abre('if'));
        e.pon(PAGINAS, CRECE, constanteI32(-1), 'i32.eq', abre('if'));
        e.pon(constanteI32(0), constanteI32(0), constanteI32(0), llamaAlAnfitrion('falla'), 'end', 'end');
        e.pon(e.lee(donde));
      });
    case 'suma':
    case 'resta':
      return hacer(FIRMA_DE_CUENTA, deCuenta, (e, falla) => {
        const da = e.nueva('i64', 'da');
        const suma = ayuda === 'suma';
        e.pon(e.lee(0), e.lee(1), suma ? 'i64.add' : 'i64.sub', e.cambia(da));
        // No ha cabido si el signo del resultado no puede salir de los signos que había.
        e.pon(e.lee(0), suma ? e.lee(da) : e.lee(1), 'i64.xor');
        e.pon(suma ? e.lee(1) : e.lee(0), e.lee(da), 'i64.xor');
        e.pon('i64.and', constanteI64(0n), 'i64.lt_s');
        falla('desbordamiento');
        e.pon(e.lee(da));
      });
    case 'mul':
      return hacer(FIRMA_DE_CUENTA, deCuenta, (e, falla) => {
        const da = e.nueva('i64', 'da');
        e.pon(e.lee(0), e.lee(1), 'i64.mul', e.cambia(da));
        // Con -1 basta mirar si `b` tiene opuesto. Con los demás, si al deshacer la cuenta sale otra cosa.
        e.pon(e.lee(0), constanteI64(-1n), 'i64.eq', abre('if', 'i32'));
        e.pon(e.lee(1), constanteI64(-(2n ** 63n)), 'i64.eq', 'else');
        e.pon(e.lee(0), 'i64.eqz', abre('if', 'i32'), constanteI32(0), 'else');
        e.pon(e.lee(da), e.lee(0), 'i64.div_s', e.lee(1), 'i64.ne', 'end', 'end');
        falla('desbordamiento');
        e.pon(e.lee(da));
      });
    case 'div':
      return hacer(FIRMA_DE_CUENTA, deCuenta, (e, falla) => {
        e.pon(e.lee(1), 'i64.eqz');
        falla('division-por-cero');
        e.pon(
          e.lee(0),
          constanteI64(-(2n ** 63n)),
          'i64.eq',
          e.lee(1),
          constanteI64(-1n),
          'i64.eq',
          'i32.and',
        );
        falla('desbordamiento');
        e.pon(e.lee(0), e.lee(1), 'i64.div_s');
      });
    case 'mod':
      return hacer(FIRMA_DE_CUENTA, deCuenta, (e, falla) => {
        e.pon(e.lee(1), 'i64.eqz');
        falla('division-por-cero');
        // El resto entre -1 es siempre 0, y WebAssembly lo hace bien también con el menor `Ent`.
        e.pon(e.lee(0), e.lee(1), 'i64.rem_s');
      });
    case 'ent':
      return hacer(
        { parametros: ['f64', 'i32', 'i32'], resultado: 'i64' },
        ['x', 'linea', 'columna'],
        (e, falla) => {
          e.pon(e.lee(0), constanteF64(-(2 ** 63)), 'f64.ge', e.lee(0), constanteF64(2 ** 63), 'f64.lt');
          e.pon('i32.and', 'i32.eqz');
          falla('conversion-invalida');
          e.pon(e.lee(0), 'i64.trunc_f64_s');
        },
      );
    case 'abs':
      return hacer(
        { parametros: ['i64', 'i32', 'i32'], resultado: 'i64' },
        ['a', 'linea', 'columna'],
        (e, falla) => {
          e.pon(e.lee(0), constanteI64(-(2n ** 63n)), 'i64.eq');
          falla('desbordamiento');
          e.pon(
            constanteI64(0n),
            e.lee(0),
            'i64.sub',
            e.lee(0),
            e.lee(0),
            constanteI64(0n),
            'i64.lt_s',
            'select',
          );
        },
      );
  }
}

// Las nativas, por si el programa las usa como valor

export function escribirNativa(nativa: Nativa): FuncionWasm {
  const deEnt = nativa === 'num';
  const parametro = nativa === 'escribe' ? 'i32' : deEnt ? 'i64' : 'f64';
  const resultado = nativa === 'escribe' ? null : nativa === 'ent' ? 'i64' : 'f64';
  const e = new Escritor(['entorno', 'x']);
  const donde = [leeFija('linea'), leeFija('columna')];
  e.pon(e.lee(1));
  if (nativa === 'escribe') e.pon(...donde, llamaAlAnfitrion('escribe'));
  else if (nativa === 'ent') e.pon(...donde, llamaAyuda('ent'));
  else e.pon(({ raiz: 'f64.sqrt', suelo: 'f64.floor', num: 'f64.convert_i64_s' } as const)[nativa]);
  e.pon('end');
  const firma: FirmaWasm = { parametros: ['i32', parametro], resultado };
  const { locales, nombres, instrucciones } = e;
  return { nombre: `n.${nativa}`, nodo: null, firma, locales, nombresDeLocales: nombres, instrucciones };
}

// Muchas partículas de una vez

/** Una regla del programa, lista para que la llame `mueve`. */
export interface ReglaWasm {
  readonly nodo: number;
  readonly funcion: number;
  readonly nombre: string;
  readonly niveles: number;
  readonly sitio: Sitio;
}
/** Lo que ocupa una partícula en memoria: seis casillas de ocho bytes, como cualquier estructura de L. */
export const BYTES_DE_PARTICULA = 48;
const EDAD = 40;
const REALES = [8, 16, 24, 32];

/**
 * Aplica todas las reglas a las partículas que hay entre dos direcciones y devuelve la de la primera que queda
 * sin mover. Hace lo mismo que `moverParticulas`, pero sin salir del módulo. Cuando entre todas han gastado
 * `tope` se detiene, para que quien la llama pueda pintar y seguir después.
 */
export function escribirMueve(reglas: readonly ReglaWasm[]): FuncionWasm {
  const e = new Escritor(['desde', 'hasta', 'dt', 'tope']);
  const [desde, hasta, dt, tope] = [0, 1, 2, 3];
  const nueva = e.nueva('i32', 'nueva');
  const poner = (fija: Fija, valor: InstruccionWasm): void => e.pon(valor, cambiaFija(fija));
  e.pon(abre('block'), abre('loop'));
  e.pon(e.lee(desde), e.lee(hasta), 'i32.ge_u', sale(1, false));
  e.pon(leeFija('gastado'), e.lee(tope), 'i64.ge_s', sale(1, false));
  poner('cual', e.lee(desde));
  for (const [lugar, { funcion, nombre, niveles, sitio }] of reglas.entries()) {
    const donde = [constanteI32(sitio.linea), constanteI32(sitio.columna)];
    poner('regla', constanteI32(lugar));
    // Cada llamada empieza con el presupuesto entero y la memoria como quedó al cargar.
    poner('presupuesto', leeFija('presupuesto_entero'));
    poner('niveles', leeFija('niveles_enteros'));
    poner('cima', leeFija('base'));
    e.pon(leeFija('ocupada'), abre('if'));
    e.pon(constanteI32(0), leeFija('copia'), leeFija('ocupada'), COPIA, 'end');
    e.pon(constanteI32(niveles), ...donde, llamaAyuda('abre'));
    e.pon(constanteI32(0), e.lee(desde), e.lee(dt), llama(funcion, nombre), e.cambia(nueva));
    e.pon(leeFija('gastado'), leeFija('presupuesto_entero'), leeFija('presupuesto'), 'i64.sub', 'i64.add');
    e.pon(cambiaFija('gastado'));
    e.pon(e.lee(nueva), leeMemoria('i64', 0), e.lee(desde), leeMemoria('i64', 0), 'i64.ne', abre('if'));
    e.pon(constanteI32(numeroDeFallo('id-cambiado')), ...donde, llamaAlAnfitrion('falla'), 'end');
    // El modelo guarda los reales en 32 bits.
    for (const casilla of REALES) {
      e.pon(e.lee(desde), e.lee(nueva), leeMemoria('f64', casilla), 'f32.demote_f64', 'f64.promote_f32');
      e.pon(guardaMemoria('f64', casilla));
    }
    e.pon(e.lee(desde), e.lee(nueva), leeMemoria('i64', EDAD), guardaMemoria('i64', EDAD));
  }
  e.pon(e.lee(desde), constanteI32(BYTES_DE_PARTICULA), 'i32.add', e.cambia(desde));
  e.pon(sale(0, true), 'end', 'end', e.lee(desde), 'end');
  const firma: FirmaWasm = { parametros: ['i32', 'i32', 'f64', 'i64'], resultado: 'i32' };
  const { locales, nombres, instrucciones } = e;
  return { nombre: 'mueve', nodo: null, firma, locales, nombresDeLocales: nombres, instrucciones };
}

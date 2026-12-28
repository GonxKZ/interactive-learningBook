/**
 * La cuenta, escrita como en un papel: los operandos, lo que se lleva y el resultado, cada bit en su columna.
 *
 * Con más de 8 bits la cinta no cabe entera y asoma por una ventana, siempre por el byte en el que va la cuenta. Se
 * puede arrastrar para ver el resto. En papel se dobla y se ve entera.
 */
import { useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { binarioAgrupado, bitDe, decimal, hexadecimal } from '#dominio/laboratorios/lab01/comun/bits.ts';
import type { EstadoDeEnteros, Operando } from '#dominio/laboratorios/lab01/enteros/estado.ts';
import type { mesaDeEnteros } from '#dominio/laboratorios/lab01/enteros/mesa.ts';
import { motorDeEnteros } from '#dominio/laboratorios/lab01/enteros/motor.ts';
import { esUnaria } from '#dominio/laboratorios/lab01/enteros/textos.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import type { AtributosDePieza, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Bits } from '#ui/libro/papel/Bits.tsx';
import { pesoDe, potenciaEscrita } from '#ui/libro/papel/bits.ts';
import type { Bit } from '#ui/libro/papel/bits.ts';
import { columnaALaVista, columnaHecha, huecosHasta } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeEnteros>;

/** Con más filas de ocho no caben una debajo de otra. */
const OCTETOS_A_LA_VEZ = 5;

const posicionesDe = (anchura: number): readonly number[] =>
  Array.from({ length: anchura }, (_, lugar) => anchura - 1 - lugar);

/** Cuándo se da la vuelta cada casilla al complementar, de 0 a 1. */
const conTurno = (turno: number, este: number): CSSProperties & Readonly<Record<`--${string}`, number>> => ({
  '--turno': turno,
  '--este': este,
});

const enColumna = (columna: number): CSSProperties & Readonly<Record<`--${string}`, number>> => {
  const { casillas, cuartetos, bytes } = huecosHasta(columna);
  return { '--casillas': casillas, '--cuartetos': cuartetos, '--bytes': bytes };
};

/** El más alto vale una cosa sin signo y la contraria con él. */
const pesoEnLasDos = (posicion: number, anchura: number): string =>
  posicion === anchura - 1 ? `±${potenciaEscrita(posicion)}` : pesoDe(posicion, anchura, false);

function bitsDe(
  estado: EstadoDeEnteros,
  registro: string,
  anchura: number,
  alTocar: ((posicion: number) => void) | null,
): readonly Bit[] {
  return posicionesDe(anchura).map((posicion) => {
    const id: IdPieza = `${registro}/bit-${String(posicion)}`;
    const valor = motorDeEnteros.examinar(estado, id)?.valor;
    return {
      id,
      valor: valor === '1' ? 1 : valor === '0' ? 0 : null,
      peso: pesoEnLasDos(posicion, anchura),
      alTocar:
        alTocar === null
          ? null
          : () => {
              alTocar(posicion);
            },
    };
  });
}

interface Renglon {
  readonly clave: string;
  /** Lo que se lee delante, en la cinta. */
  readonly nombre: ReactNode;
  /** Lo que se lee encima cuando la fila va doblada y no hay sitio al lado. */
  readonly rotulo: string;
  readonly anchura: number;
  /** Lleva encima la raya de la suma. */
  readonly total?: boolean;
  readonly suya: AtributosDePieza;
  /** Si el nombre es otra pieza: al sumar, «+B» es el segundo sumando, y los bits son los de B. */
  readonly delNombre?: AtributosDePieza;
  readonly dentro: ReactNode;
}

function Fila({ renglon, doblada }: { readonly renglon: Renglon; readonly doblada: boolean }) {
  const { nombre, rotulo, anchura, total = false, suya, delNombre, dentro } = renglon;
  const byte = anchura === 8;
  return (
    <div
      className="enteros__fila"
      data-byte={byte ? '' : undefined}
      data-total={total ? '' : undefined}
      {...suya}
    >
      {doblada && (
        <span className={byte ? 'enteros__nombre' : 'enteros__rotulo'} {...delNombre}>
          {byte ? nombre : rotulo}
        </span>
      )}
      {dentro}
    </div>
  );
}

/** Una fila de bits que son una sola pieza: no se tocan de uno en uno. */
function Juntos({
  patron,
  anchura,
  delReves,
}: {
  readonly patron: bigint;
  readonly anchura: number;
  /** El paso en el que se les ha dado la vuelta, si es este: por detrás llevan el bit contrario. */
  readonly delReves: number | null;
}) {
  const grupos = Array.from({ length: anchura / 8 }, (_, cual) => anchura / 8 - 1 - cual);
  return (
    <span className="enteros__juntos">
      {grupos.map((byte) => (
        <span key={byte} className="enteros__byte">
          {[1, 0].map((mitad) => (
            <span key={mitad} className="enteros__cuarteto">
              {[3, 2, 1, 0].map((lugar) => {
                const posicion = 8 * byte + 4 * mitad + lugar;
                const suyo = bitDe(patron, posicion);
                return (
                  <span
                    key={lugar}
                    className="enteros__casilla"
                    data-bit={suyo}
                    style={delReves === null ? undefined : conTurno(posicion / anchura, delReves)}
                  >
                    {delReves !== null && (
                      <b className="enteros__dorso" data-bit={1 - suyo} aria-hidden="true">
                        {1 - suyo}
                      </b>
                    )}
                    <b>{suyo}</b>
                  </span>
                );
              })}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

interface PropsDePesos {
  readonly anchura: number;
  /** La columna que tiene encima el papelito de lo que se lleva. */
  readonly tapada: number | null;
}

function Pesos({ anchura, tapada }: PropsDePesos) {
  return (
    <span className="enteros__juntos" aria-hidden="true">
      {Array.from({ length: anchura / 8 }, (_, cual) => anchura / 8 - 1 - cual).map((byte) => (
        <span key={byte} className="enteros__byte">
          {[1, 0].map((mitad) => (
            <span key={mitad} className="enteros__cuarteto">
              {[3, 2, 1, 0].map((lugar) => {
                const posicion = 8 * byte + 4 * mitad + lugar;
                return (
                  <span key={lugar} className="enteros__peso">
                    {posicion !== tapada && pesoEnLasDos(posicion, anchura)}
                  </span>
                );
              })}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

interface PropsDeSuelto extends Pick<Props, 'estado' | 'pieza'> {
  /** Encima de qué columna va. `null` si ya ha salido por la izquierda, y está en el sitio de los nombres. */
  readonly columna: number | null;
}

/** Encima de qué columna está el papelito, si la cuenta tiene uno. */
function dondeVaElSuelto({ cuenta, anchura }: EstadoDeEnteros): number | null {
  if (cuenta.clase === 'sumar') return cuenta.columna;
  if (cuenta.clase !== 'desplazar') return null;
  return cuenta.como === 'shl' || cuenta.como === 'rol' ? anchura - 1 : 0;
}

const ROTULO_DEL_SUELTO: Readonly<Record<string, string>> = { sumar: 'lleva', desplazar: 'sale' };

/** Lo que se lleva, o el bit que se sale: un papelito que va de columna en columna. */
function Suelto({ estado: { cuenta }, pieza, columna }: PropsDeSuelto) {
  const lleva = cuenta.clase === 'sumar';
  const bit = lleva ? cuenta.acarreo : cuenta.clase === 'desplazar' ? cuenta.salido : null;
  return (
    <span
      className="enteros__suelto"
      data-bit={bit ?? 'vacio'}
      style={columna === null ? undefined : enColumna(columna)}
      {...pieza(lleva ? 'cuenta/acarreo' : 'cuenta/bit-que-sale')}
    >
      <b data-valor>{bit ?? '·'}</b>
    </span>
  );
}

/** El operador de C que hace lo mismo, o el nombre de la instrucción si no hay ninguno. */
const NOMBRE_DE_GIRO = { shl: '<<', shr: '>>', sar: '>>', rol: 'rol', ror: 'ror' } as const;

/** La fila de en medio, la que no es ni operando ni resultado. */
function enMedio({
  estado,
  anterior,
  sucesos,
  paso,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'paso' | 'pieza'>): Renglon | null {
  const { cuenta, anchura, operacion } = estado;
  if (cuenta.clase === 'sumar' && cuenta.resta) {
    const letra = operacion === 'neg' ? 'A' : 'B';
    const recien = sucesos.some((uno) => uno.tipo === 'movimiento' && uno.movimiento.tipo === 'invertir');
    return {
      clave: 'segundo-sumando',
      nombre: `+${cuenta.invertido ? '~' : ''}${letra}`,
      rotulo: cuenta.invertido ? `los bits de ${letra}, del revés` : `los bits de ${letra}`,
      anchura,
      suya: pieza('cuenta/segundo-sumando'),
      dentro: (
        <Juntos patron={cuenta.y} anchura={anchura} delReves={recien && anterior !== null ? paso : null} />
      ),
    };
  }
  if (cuenta.clase !== 'desplazar') return null;
  const haciaLaIzquierda = cuenta.como === 'shl' || cuenta.como === 'rol';
  const corre = anterior?.cuenta.clase === 'desplazar' && anterior.cuenta.hechas !== cuenta.hechas;
  const conPaso: CSSProperties & Readonly<Record<`--${string}`, number>> = {
    '--este': paso,
    '--viene': corre ? (haciaLaIzquierda ? 1 : -1) : 0,
  };
  return {
    clave: 'patron',
    nombre: NOMBRE_DE_GIRO[cuenta.como],
    rotulo: 'los bits, según se mueven',
    anchura,
    suya: pieza('cuenta/patron'),
    dentro: (
      <span className="enteros__corre" style={conPaso}>
        <Juntos patron={cuenta.patron} anchura={anchura} delReves={null} />
      </span>
    ),
  };
}

/** Lo que no va por columnas: las copias de un producto y la división escrita. */
function Aparte({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { cuenta, anchura, b } = estado;
  if (cuenta.clase === 'multiplicar') {
    const escribir = (patron: bigint): string =>
      anchura === 8 ? binarioAgrupado(patron, 16) : hexadecimal(patron, 2 * anchura);
    const entra = cuenta.columna < anchura && bitDe(b, cuenta.columna) === 1;
    const copia = motorDeEnteros.examinar(estado, 'cuenta/copia')?.valor ?? '';
    return (
      <div className="enteros__sumas">
        <p {...pieza('cuenta/producto')}>
          <span>suma</span> <b data-valor>{escribir(cuenta.producto)}</b>
        </p>
        <p {...pieza('cuenta/copia')}>
          <span>{cuenta.columna < anchura ? `entra A × ${potenciaEscrita(cuenta.columna)}` : 'entra'}</span>{' '}
          <b data-valor>{entra ? escribir(BigInt(copia.replaceAll(/\s/gu, ''))) : copia}</b>
        </p>
      </div>
    );
  }
  if (cuenta.clase !== 'dividir') return null;
  return (
    <div className="enteros__division" data-larga={anchura === 64 ? '' : undefined}>
      <p {...pieza('cuenta/resto')}>
        <span>sobra</span> <b data-valor>{decimal(cuenta.resto)}</b>
      </p>
      <p className="enteros__divisor" {...pieza('cuenta/divisor')}>
        <span>entre</span> <b data-valor>{decimal(cuenta.divisor)}</b>
      </p>
      <p className="enteros__cociente" {...pieza('cuenta/cociente')}>
        <span>cabe</span> <b data-valor>{decimal(cuenta.cociente)}</b>
      </p>
    </div>
  );
}

export function Columnas({ estado, anterior, sucesos, escena, paso, medio, pieza, actuar }: Props) {
  const { anchura, anchuraResultado, operacion, cuenta } = estado;
  const ventana = useRef<HTMLDivElement>(null);
  const [mayor, dos] = [Math.max(anchura, anchuraResultado), !esUnaria(operacion)];
  const doblada =
    (medio === 'papel' && mayor > 8) ||
    (cuenta.clase === 'directa' && !dos && (anchura + anchuraResultado) / 8 <= OCTETOS_A_LA_VEZ);
  const enCinta = !doblada;
  const byte = Math.floor(columnaALaVista(estado) / 8);

  useEfectoDeDibujo(() => {
    const marco = ventana.current;
    const octeto = marco?.querySelector<HTMLElement>('.bits__octeto');
    if (marco === null || octeto === null || octeto === undefined) return;
    // La cinta empieza por la derecha: hacia la izquierda se cuenta en negativo.
    marco.scrollLeft = -byte * (octeto.offsetWidth + 8);
  }, [byte, anchura, operacion]);

  const alTocar = (operando: Operando): ((posicion: number) => void) | null =>
    actuar === null || escena !== 'libre'
      ? null
      : (posicion) => {
          actuar({ tipo: 'alternar-bit', operando, posicion });
        };
  // Un byte suelto cabe siempre en su renglón, y así cae justo encima del byte del que sale o al que va.
  const tira = (registro: string, ancho: number, toca: ReturnType<typeof alTocar>): ReactNode => (
    <Bits
      grupos={[{ id: null, nombre: null, bits: bitsDe(estado, registro, ancho, toca) }]}
      pieza={pieza}
      {...(enCinta || ancho === 8 ? { forma: 'cinta' } : {})}
    />
  );
  const [hecha, suelto] = [columnaHecha(sucesos), dondeVaElSuelto(estado)];
  const [producto, division] = [cuenta.clase === 'multiplicar', cuenta.clase === 'dividir'];
  const total = producto || division;
  const seSuma = cuenta.clase === 'sumar' && !cuenta.resta;
  const enLaSuma = enMedio({ estado, anterior, sucesos, paso, pieza });
  const renglones: readonly Renglon[] = [
    {
      clave: 'a',
      nombre: 'A',
      rotulo: `A, ${String(anchura)} bits`,
      anchura,
      suya: pieza('operando-a'),
      dentro: tira('operando-a', anchura, alTocar('a')),
    },
    ...(dos
      ? [
          {
            clave: 'b',
            nombre: `${producto ? '×' : division ? '÷' : seSuma ? '+' : ''}B`,
            ...(seSuma ? { delNombre: pieza('cuenta/segundo-sumando') } : {}),
            rotulo: `B, ${String(anchura)} bits`,
            anchura,
            suya: pieza('operando-b'),
            dentro: tira('operando-b', anchura, alTocar('b')),
          },
        ]
      : []),
    ...(enLaSuma === null ? [] : [enLaSuma]),
    ...(total
      ? [
          {
            clave: 'otra-mitad',
            nombre: producto ? <small>alta</small> : 'A%B',
            rotulo: producto ? 'la mitad alta del producto' : 'el resto',
            anchura,
            total,
            suya: pieza('otra-mitad'),
            dentro: tira('otra-mitad', anchura, null),
          },
        ]
      : []),
    {
      clave: 'resultado',
      nombre: producto ? <small>baja</small> : division ? 'A/B' : '=',
      rotulo: producto
        ? 'la mitad baja del producto'
        : division
          ? 'el cociente'
          : `resultado, ${String(anchuraResultado)} bits`,
      anchura: anchuraResultado,
      total: !total,
      suya: pieza('resultado'),
      dentro: tira('resultado', anchuraResultado, null),
    },
  ];
  // Al acabar una suma, lo que se lleva sale por la izquierda de la última columna.
  const haSalido = suelto === mayor;

  return (
    <div className="enteros__columnas" data-doblada={doblada ? '' : undefined}>
      {enCinta && (
        <div className="enteros__nombres">
          <span>
            {haSalido ? (
              <Suelto estado={estado} pieza={pieza} columna={null} />
            ) : (
              <small aria-hidden="true">{ROTULO_DEL_SUELTO[cuenta.clase]}</small>
            )}
          </span>
          {renglones.map(({ clave, nombre, total: conRaya = false, delNombre }) => (
            <span
              key={clave}
              data-total={conRaya ? '' : undefined}
              {...(delNombre ?? { 'aria-hidden': true })}
            >
              {nombre}
            </span>
          ))}
        </div>
      )}
      <div
        className="enteros__ventana banco__desliza"
        ref={ventana}
        data-larga={enCinta && mayor > 8 ? '' : undefined}
      >
        <div className="enteros__cinta">
          {(enCinta || suelto !== null) && (
            <div className="enteros__carril">
              {enCinta && <Pesos anchura={mayor} tapada={suelto} />}
              {suelto !== null && !(enCinta && haSalido) && (
                <Suelto estado={estado} pieza={pieza} columna={suelto} />
              )}
            </div>
          )}
          {enCinta && hecha !== null && <span className="enteros__banda" style={enColumna(hecha)} />}
          {renglones.map((renglon) => (
            <Fila key={renglon.clave} renglon={renglon} doblada={doblada} />
          ))}
        </div>
      </div>
      <Aparte estado={estado} pieza={pieza} />
    </div>
  );
}

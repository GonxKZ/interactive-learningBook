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
const conTurno = (turno: number): CSSProperties & Readonly<Record<'--turno', number>> => ({
  '--turno': turno,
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

interface PropsDeFila {
  readonly nombre: ReactNode;
  /** Lo que se lee encima cuando la fila va doblada y no hay sitio al lado. */
  readonly rotulo: string;
  readonly anchura: number;
  readonly className?: string;
  readonly suya: AtributosDePieza;
  readonly children: ReactNode;
}

function Fila({ nombre, rotulo, anchura, className = '', suya, children }: PropsDeFila) {
  return (
    <div className={`enteros__fila ${className}`} data-byte={anchura === 8 ? '' : undefined} {...suya}>
      <span className="enteros__rotulo" aria-hidden="true">
        {rotulo}
      </span>
      <span className="enteros__nombre">{nombre}</span>
      {children}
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
  /** Se les acaba de dar la vuelta: por detrás llevan el bit contrario. */
  readonly delReves: boolean;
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
                    style={delReves ? conTurno(posicion / anchura) : undefined}
                  >
                    {delReves && (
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
  /** Qué es ese papelito. */
  readonly rotulo: string;
}

function Pesos({ anchura, tapada, rotulo }: PropsDePesos) {
  return (
    <div className="enteros__fila enteros__pesos" aria-hidden="true">
      <span className="enteros__nombre">
        <small>{rotulo}</small>
      </span>
      <span className="enteros__juntos">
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
    </div>
  );
}

interface PropsDeSuelto extends Pick<Props, 'estado' | 'pieza'> {
  readonly columna: number;
}

/** Encima de qué columna está el papelito, si la cuenta tiene uno. */
function dondeVaElSuelto({ cuenta, anchura }: EstadoDeEnteros): number | null {
  if (cuenta.clase === 'sumar') return cuenta.columna;
  if (cuenta.clase !== 'desplazar') return null;
  return cuenta.como === 'shl' || cuenta.como === 'rol' ? anchura - 1 : 0;
}

const rotuloDelSuelto = ({ cuenta, anchura }: EstadoDeEnteros): string => {
  // Al acabar, el papelito está en ese mismo sitio, fuera de las columnas.
  if (cuenta.clase === 'sumar') return cuenta.columna < anchura ? 'lleva' : '';
  return cuenta.clase === 'desplazar' ? 'sale' : '';
};

/** Lo que se lleva, o el bit que se sale: un papelito que va de columna en columna. */
function Suelto({ estado: { cuenta }, pieza, columna }: PropsDeSuelto) {
  const lleva = cuenta.clase === 'sumar';
  const bit = lleva ? cuenta.acarreo : cuenta.clase === 'desplazar' ? cuenta.salido : null;
  return (
    <span
      className="enteros__suelto"
      data-bit={bit ?? 'vacio'}
      style={enColumna(columna)}
      {...pieza(lleva ? 'cuenta/acarreo' : 'cuenta/bit-que-sale')}
    >
      <b data-valor>{bit ?? '·'}</b>
    </span>
  );
}

/** El operador de C que hace lo mismo, o el nombre de la instrucción si no hay ninguno. */
const NOMBRE_DE_GIRO = { shl: '<<', shr: '>>', sar: '>>', rol: 'rol', ror: 'ror' } as const;

/** Las filas de en medio, las que no son ni operandos ni resultado. */
function EnMedio({
  estado,
  anterior,
  sucesos,
  paso,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'paso' | 'pieza'>) {
  const { cuenta, anchura, operacion } = estado;
  if (cuenta.clase === 'sumar' && cuenta.resta) {
    const letra = operacion === 'neg' ? 'A' : 'B';
    const recien = sucesos.some((uno) => uno.tipo === 'movimiento' && uno.movimiento.tipo === 'invertir');
    return (
      <Fila
        nombre={`+${cuenta.invertido ? '~' : ''}${letra}`}
        rotulo={cuenta.invertido ? `los bits de ${letra}, del revés` : `los bits de ${letra}`}
        anchura={anchura}
        suya={pieza('cuenta/segundo-sumando')}
      >
        <Juntos patron={cuenta.y} anchura={anchura} delReves={recien && anterior !== null} />
      </Fila>
    );
  }
  if (cuenta.clase !== 'desplazar') return null;
  const haciaLaIzquierda = cuenta.como === 'shl' || cuenta.como === 'rol';
  const corre = anterior?.cuenta.clase === 'desplazar' && anterior.cuenta.hechas !== cuenta.hechas;
  const conPaso: CSSProperties & Readonly<Record<`--${string}`, number>> = {
    '--este': paso,
    '--viene': corre ? (haciaLaIzquierda ? 1 : -1) : 0,
  };
  return (
    <Fila
      nombre={NOMBRE_DE_GIRO[cuenta.como]}
      rotulo="los bits, según se mueven"
      anchura={anchura}
      suya={pieza('cuenta/patron')}
    >
      <span className="enteros__corre" style={conPaso}>
        <Juntos patron={cuenta.patron} anchura={anchura} delReves={false} />
      </span>
    </Fila>
  );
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
  const signo = cuenta.clase === 'sumar' && !cuenta.resta ? 'cuenta/segundo-sumando' : null;

  return (
    <div className="enteros__columnas" data-doblada={enCinta ? undefined : ''}>
      <div
        className="enteros__ventana banco__desliza"
        ref={ventana}
        data-larga={enCinta && mayor > 8 ? '' : undefined}
      >
        <div className="enteros__cinta">
          {(enCinta || suelto !== null) && (
            <div className="enteros__carril">
              {enCinta && <Pesos anchura={mayor} tapada={suelto} rotulo={rotuloDelSuelto(estado)} />}
              {suelto !== null && <Suelto estado={estado} pieza={pieza} columna={suelto} />}
            </div>
          )}
          {enCinta && hecha !== null && <span className="enteros__banda" style={enColumna(hecha)} />}
          <Fila nombre="A" rotulo={`A, ${String(anchura)} bits`} anchura={anchura} suya={pieza('operando-a')}>
            {tira('operando-a', anchura, alTocar('a'))}
          </Fila>
          {dos && (
            <Fila
              nombre={
                <>
                  {signo !== null && <span {...pieza(signo)}>+</span>}
                  {producto ? '×' : division ? '÷' : ''}B
                </>
              }
              rotulo={`B, ${String(anchura)} bits`}
              anchura={anchura}
              suya={pieza('operando-b')}
            >
              {tira('operando-b', anchura, alTocar('b'))}
            </Fila>
          )}
          <EnMedio {...{ estado, anterior, sucesos, paso, pieza }} />
          {(producto || division) && (
            <Fila
              nombre={producto ? <small>alta</small> : 'A%B'}
              rotulo={producto ? 'la mitad alta del producto' : 'el resto'}
              anchura={anchura}
              className="enteros__fila--total"
              suya={pieza('otra-mitad')}
            >
              {tira('otra-mitad', anchura, null)}
            </Fila>
          )}
          <Fila
            nombre={producto ? <small>baja</small> : division ? 'A/B' : '='}
            anchura={anchuraResultado}
            rotulo={
              producto
                ? 'la mitad baja del producto'
                : division
                  ? 'el cociente'
                  : `resultado, ${String(anchuraResultado)} bits`
            }
            className={producto || division ? '' : 'enteros__fila--total'}
            suya={pieza('resultado')}
          >
            {tira('resultado', anchuraResultado, null)}
          </Fila>
        </div>
      </div>
      <Aparte estado={estado} pieza={pieza} />
    </div>
  );
}

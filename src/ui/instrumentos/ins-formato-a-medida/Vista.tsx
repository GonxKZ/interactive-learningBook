/**
 * De arriba abajo: lo que se escribe, lo que se guarda y lo que se pierde, en columna para comparar las cifras; la regla
 * con todos los números del formato; el trozo que se ve con la lupa, y los bits.
 *
 * El exponente elige una ventana y la fracción, una raya dentro de ella. Cada bit es una pieza que se cambia al
 * tocarla, y con él se mueve el número por la regla.
 */
import type { CSSProperties } from 'react';
import { mesaDelFormato } from '#dominio/instrumentos/ins-formato-a-medida/instrumento.ts';
import {
  decimal,
  falloDe,
  haLlegadoA,
  nombrar,
  valorEscrito,
} from '#dominio/instrumentos/ins-formato-a-medida/lectura.ts';
import type { Estado } from '#dominio/instrumentos/ins-formato-a-medida/lectura.ts';
import { largoDe } from '#dominio/instrumentos/ins-formato-a-medida/piezas.ts';
import type { Campo } from '#dominio/instrumentos/ins-formato-a-medida/piezas.ts';
import { NOMBRE_DEL_MODO } from '#dominio/instrumentos/ins-formato-a-medida/relato.ts';
import { MODOS } from '#dominio/numeros/formato.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Bits } from '#ui/libro/papel/Bits.tsx';
import type { GrupoDeBits } from '#ui/libro/papel/bits.ts';
import { potenciaEscrita } from '#ui/libro/papel/bits.ts';
import { loEscrito, loMasLargo, loQueDicenJuntos, reglaDe, trozoDe } from './recta.ts';
import type { Regla, Trozo } from './recta.ts';

type Props = PropsDeVista<typeof mesaDelFormato>;

type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
/** Medidas del dibujo que usa la hoja de estilos. */
const conMedidas = (medidas: Medidas): Medidas => medidas;
const entre = (desde: number, hasta: number): Medidas => ({
  insetInlineStart: `${100 * desde}%`,
  inlineSize: `${100 * (hasta - desde)}%`,
});
const puestoEn = (en: number): Medidas => ({ insetInlineStart: `${100 * en}%` });

/** Una raya por número, y más alta donde empieza cada ventana. */
function rayasDe({ ventanas, alReves }: Regla): string {
  const x = (en: number): string => (1000 * en).toFixed(1);
  return ventanas
    .flatMap(({ desde, hasta, rayas }) => [
      `M${x(alReves ? desde : hasta)} 100V0`,
      ...(rayas === 'juntas' ? [] : rayas.map((en) => `M${x(en)} 100V45`)),
    ])
    .join('');
}

function ReglaEntera({ regla, estado, pieza }: { readonly regla: Regla } & Pick<Props, 'estado' | 'pieza'>) {
  const { ventanas, rotulos, numero, seSale, alReves, conInfinito } = regla;
  const buscada = haLlegadoA(estado, 'ventana') && estado.exacto !== null;
  return (
    <div className="formato__regla" data-reves={alReves ? '' : undefined}>
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={rayasDe(regla)} vectorEffect="non-scaling-stroke" />
      </svg>
      {ventanas.map(({ clave, desde, hasta, rayas, aqui }) => (
        <span
          key={clave}
          className="formato__ventana"
          data-juntas={rayas === 'juntas' ? '' : undefined}
          style={entre(desde, hasta)}
          {...(aqui ? pieza('ventana') : {})}
        />
      ))}
      {conInfinito && (
        <span className="formato__infinito" {...(seSale && buscada ? pieza('ventana') : {})}>
          {alReves ? '−∞' : '∞'}
        </span>
      )}
      {buscada && numero !== null && <span className="formato__aqui" style={puestoEn(numero)} />}
      {rotulos.map(({ en, texto, largo }) => (
        <span
          key={texto}
          className="formato__medida"
          data-largo={largo ? '' : undefined}
          style={conMedidas({ '--en': en })}
        >
          {texto}
        </span>
      ))}
    </div>
  );
}

/** De la regla a la lupa: el trozo que se agranda, y la plomada que baja del número. */
function Cono({
  tramo,
  desde,
  hasta,
}: Pick<Trozo, 'tramo'> & { readonly desde: number | null; readonly hasta: number | null }) {
  const [a, b] = tramo.map((en) => 1000 * en);
  return (
    <svg className="formato__cono" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M${a ?? 0} 0L0 100H1000L${b ?? 0} 0Z`} />
      {desde !== null && hasta !== null && (
        <path
          className="formato__plomada"
          d={`M${1000 * desde} 0L${1000 * hasta} 100`}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

function Lupa({ trozo, pieza }: { readonly trozo: Trozo } & Pick<Props, 'pieza'>) {
  const { extremos, marcas, numero, vecinos, ampliado, tramo } = trozo;
  const elegido = vecinos.find((vecino) => vecino.elegido);
  return (
    <div
      className="formato__lupa"
      data-ampliada={ampliado ? '' : undefined}
      style={conMedidas({ '--de': tramo[0], '--ancho': tramo[1] - tramo[0] })}
    >
      {marcas.map(({ en, bits }) => (
        <span
          key={en}
          className="formato__marca"
          data-elegida={elegido !== undefined && Math.abs(elegido.en - en) < 1e-3 ? '' : undefined}
          style={puestoEn(en)}
        >
          {bits !== null && <i data-largo={bits.length > 1 ? '' : undefined}>{bits}</i>}
        </span>
      ))}
      {numero !== null && <span className="formato__punto" style={puestoEn(numero)} />}
      {numero !== null && elegido !== undefined && elegido.en !== numero && (
        <span
          className="formato__error"
          data-hacia={elegido.en < numero ? 'izquierda' : 'derecha'}
          style={entre(Math.min(numero, elegido.en), Math.max(numero, elegido.en))}
        />
      )}
      <span className="formato__hilos" aria-hidden="true">
        {vecinos.map(({ id, en, centro, rodea, elegido: esElElegido }) => (
          <span
            key={id}
            className="formato__hilo"
            data-elegido={esElElegido ? '' : undefined}
            data-rodea={rodea ? id : undefined}
            style={conMedidas({ '--en': en, '--centro': centro })}
          />
        ))}
      </span>
      <span className="formato__vecinos">
        {vecinos.map(({ id, rotulo, elegido: esElElegido }) => (
          <span
            key={id}
            className="formato__vecino"
            data-elegido={esElElegido ? '' : undefined}
            {...pieza(id)}
          >
            {rotulo}
          </span>
        ))}
      </span>
      <span className="formato__extremos">
        <span>{extremos[0]}</span>
        <span>{extremos[1]}</span>
      </span>
    </div>
  );
}

const CAMPOS: readonly (readonly [Campo, string])[] = [
  ['signo', 'signo'],
  ['exponente', 'exponente'],
  ['fraccion', 'fracción'],
];

/** Lo que vale cada bit en su campo. Los de la fracción van detrás de la coma. */
function pesoEn(campo: Campo, lugar: number, largo: number): string | null {
  if (campo === 'signo') return null;
  return potenciaEscrita(campo === 'exponente' ? lugar : lugar - largo);
}

function gruposDe({ estado, actuar }: Pick<Props, 'estado' | 'actuar'>): readonly GrupoDeBits[] {
  const { formato, resultado } = estado;
  const escritos = haLlegadoA(estado, 'guardado') ? (resultado?.bits ?? null) : null;
  return CAMPOS.map(([campo, nombre]) => {
    const largo = largoDe(formato, campo);
    return {
      id: `formato/${campo}`,
      nombre,
      pie: (
        <span className="formato__pie">
          <span>{escritos === null ? '\u00A0' : loQueDicenJuntos(formato, escritos, campo)}</span>
          <span className="formato__reserva" aria-hidden="true">
            {loMasLargo(formato, campo)}
          </span>
        </span>
      ),
      bits: Array.from({ length: largo }, (_, puesto) => {
        const lugar = largo - 1 - puesto;
        const cifra = escritos?.[campo].charAt(puesto);
        return {
          id: `formato/${campo}/bit-${lugar}`,
          valor: cifra === undefined ? null : cifra === '1' ? 1 : 0,
          peso: pesoEn(campo, lugar, largo),
          alTocar:
            actuar === null || escritos === null
              ? null
              : () => {
                  actuar({ tipo: 'bit', campo, lugar });
                },
        };
      }),
    };
  });
}

/** Lo escrito, lo guardado y lo que se pierde. Siempre los tres renglones, aunque alguno aún no diga nada. */
function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { formato, resultado } = estado;
  const fallo = falloDe(estado);
  return (
    <div className="formato__cuentas">
      <span className="formato__cuenta" {...pieza('numero')}>
        <span>se escribe</span>
        <b data-valor>{loEscrito(estado)}</b>
      </span>
      <span className="formato__cuenta" {...(resultado === null ? {} : pieza('resultado'))}>
        <span>se guarda</span>
        {resultado === null ? (
          <i>aún no</i>
        ) : (
          <b data-valor>{nombrar(formato, resultado.negativo, resultado.orden).replaceAll('`', '')}</b>
        )}
      </span>
      <span className="formato__cuenta">
        <span>error</span>
        {fallo === null ? (
          <i>{'\u00A0'}</i>
        ) : (
          <span>{fallo.error.n === 0n ? 'ninguno' : decimal(fallo.error)}</span>
        )}
      </span>
    </div>
  );
}

function Vista({ estado, sucesos, paso, pieza, actuar }: Props) {
  const regla = reglaDe(estado);
  const trozo = trozoDe(estado);
  return (
    <div
      className="formato banco__desliza"
      data-llega={sucesos[0]?.tipo}
      style={conMedidas({ '--llega-en': paso })}
    >
      <Cuentas estado={estado} pieza={pieza} />
      <div className="formato__reglas">
        <ReglaEntera regla={regla} estado={estado} pieza={pieza} />
        {trozo !== null && (
          <>
            <Cono tramo={trozo.tramo} desde={regla.numero} hasta={trozo.numero} />
            <Lupa trozo={trozo} pieza={pieza} />
          </>
        )}
      </div>
      <div className="formato__bits" {...pieza('formato')}>
        <Bits grupos={gruposDe({ estado, actuar })} pieza={pieza} />
      </div>
    </div>
  );
}

/** El vecino elegido pasa a ser el número guardado. Después, la ventana da el exponente, y su raya, la fracción. */
export function viajes({
  sucesos,
  estado,
}: {
  readonly sucesos: Props['sucesos'];
  readonly estado: Estado;
}): readonly Viaje[] {
  const { formato, resultado } = estado;
  if (resultado === null) return [];
  const elegido = trozoDe(estado)?.vecinos.find((vecino) => vecino.elegido);
  return sucesos.flatMap(({ tipo }): readonly Viaje[] => {
    if (tipo === 'elegido' && elegido !== undefined) {
      const que = nombrar(formato, resultado.negativo, resultado.orden);
      return [{ desde: elegido.id, hacia: 'resultado', que }];
    }
    if (tipo !== 'guardado') return [];
    return [
      { desde: 'ventana', hacia: 'formato/exponente', que: resultado.bits.exponente, tramo: [0, 0.5] },
      {
        desde: elegido?.id ?? 'resultado',
        hacia: 'formato/fraccion',
        que: resultado.bits.fraccion,
        tramo: [0.5, 1],
      },
    ];
  });
}

export default registrarVista(mesaDelFormato, {
  Vista,
  viajes,
  ajustables: ['seis-y-medio', 'contar-hasta-mil', 'libre'],
  ajustes: [
    {
      clase: 'texto',
      id: 'valor',
      rotulo: 'El número',
      renglones: 1,
      leer: ({ valor }) => valor,
      poner: (configuracion, valor) =>
        valorEscrito(valor) === null
          ? { error: 'Escribe un número con cifras, como 6,5 o 1e-3.' }
          : { ...configuracion, valor },
    },
    {
      clase: 'numero',
      id: 'exponente',
      rotulo: 'Bits de exponente',
      ayuda: 'Más bits dan más ventanas y se llega más lejos.',
      minimo: 2,
      maximo: 8,
      leer: ({ exponente }) => exponente,
      poner: (configuracion, exponente) => ({ ...configuracion, exponente }),
    },
    {
      clase: 'numero',
      id: 'fraccion',
      rotulo: 'Bits de fracción',
      ayuda: 'Con cada bit más, los números de una ventana son el doble.',
      minimo: 1,
      maximo: 23,
      leer: ({ fraccion }) => fraccion,
      poner: (configuracion, fraccion) => ({ ...configuracion, fraccion }),
    },
    {
      clase: 'elegir',
      id: 'modo',
      rotulo: 'Redondear',
      opciones: MODOS.map((modo) => ({ valor: modo, rotulo: NOMBRE_DEL_MODO[modo] })),
      leer: ({ modo }) => modo,
      poner: (configuracion, valor) => ({
        ...configuracion,
        modo: MODOS.find((modo) => modo === valor) ?? configuracion.modo,
      }),
    },
    {
      clase: 'activar',
      id: 'subnormales',
      rotulo: 'Con subnormales',
      ayuda: 'Sin ellos, entre el 0 y el menor número normal no hay nada.',
      leer: ({ subnormales }) => subnormales,
      poner: (configuracion, subnormales) => ({ ...configuracion, subnormales }),
    },
  ],
  // Del infinito hacia fuera no hay más números: ese botón no se ofrece.
  acciones: (estado) =>
    (['abajo', 'arriba'] as const)
      .map((hacia) => ({ tipo: 'vecino', hacia }) as const)
      .filter((accion) =>
        mesaDelFormato.motor.reducir(estado, accion).sucesos.every(({ tipo }) => tipo !== 'no-procede'),
      ),
});

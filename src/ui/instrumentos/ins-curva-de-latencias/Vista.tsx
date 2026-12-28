/**
 * La curva y, debajo, medido con su mismo eje, lo que ocupa la lista y lo que cabe en cada sitio. La barra de una caché
 * acaba justo debajo del escalón que hace al llenarse. La de la lista se estira arrastrándola.
 */
import { useMemo } from 'react';
import type { KeyboardEvent } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeLaCurva } from '#dominio/instrumentos/ins-curva-de-latencias/instrumento.ts';
import {
  TAMANOS,
  conUnDecimal,
  medidaDe,
  tamano,
} from '#dominio/instrumentos/ins-curva-de-latencias/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-curva-de-latencias/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { lugarEn } from '../formas/ejes.ts';
import { Grafica } from '../formas/Grafica.tsx';
import type { EjeEscrito } from '../formas/Grafica.tsx';
import { ajustes } from './ajustes.ts';
import { curvasDe, deCadaCien, pisosDe, tlbDe } from './pisos.ts';
import type { Piso } from './pisos.ts';

type Props = PropsDeVista<typeof mesaDeLaCurva>;

const [MENOR = 4] = TAMANOS;
const MAYOR = TAMANOS.at(-1) ?? MENOR;

/**
 * Lo que ocupa la lista. Cada trecho es el doble que el anterior, como los tamaños que se miden. Empieza un poco antes
 * del más pequeño, para que su punto no caiga encima de los números del otro eje.
 */
const LISTA = { desde: MENOR * 0.75, hasta: MAYOR, multiplica: true } as const;
/** Uno de cada tantos tamaños lleva su número, y el último no, que se saldría de la página. */
const conNumero = (cada: number, primero: number): readonly number[] =>
  TAMANOS.filter((kib, i) => kib < MAYOR && i % cada === primero);

const aLoLargo = (kib: number): Medidas => ({ '--x': lugarEn(LISTA, kib) });

/** Los ciclos que se ven, de la caché más rápida a lo peor que puede pasar. No cambia de un paso a otro. */
function ejeDeCiclos({ caches, memoria, tlb }: Estado): EjeEscrito {
  const pisos = [...caches.map(({ ciclos }) => ciclos), memoria];
  return {
    nombre: 'Un salto, en ciclos',
    desde: Math.max(1, Math.min(...pisos) / 2),
    hasta: 2 ** Math.ceil(Math.log2(Math.max(...pisos) + (tlb?.ciclos ?? 0))),
    multiplica: true,
    base: 4,
    escribir: String,
  };
}

/** Las flechas mueven la lista, y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLInputElement>): void => {
  if (/^(?:Arrow|Home|End|Page)/u.test(evento.key)) evento.stopPropagation();
};

/** La lista, estirada sobre el mismo eje. Crece de uno en uno, y vuelve a cualquier tamaño que ya se haya medido. */
function Lista({
  estado: { medidas, ultima },
  seEstira,
  actuar,
}: Pick<Props, 'estado' | 'actuar'> & {
  /** En papel no se puede tocar, y con dos curvas a la vez no hay sitio: ahí la mueve la tira del tiempo. */
  readonly seEstira: boolean;
}) {
  const primeraSinMedir = medidas.indexOf(null);
  const tope = primeraSinMedir === -1 ? TAMANOS.length - 1 : primeraSinMedir;
  return (
    <div className="curva-lista">
      <p>
        <span>{ultima === null ? 'Lo que ocupa la lista' : <>La lista ocupa {tamano(ultima)}</>}</span>
        <span>sirve</span>
      </p>
      <span
        className="curva-lista__barra"
        data-se-estira={seEstira ? '' : undefined}
        style={aLoLargo(ultima ?? MENOR)}
      >
        {seEstira && (
          <>
            <i aria-hidden />
            <input
              type="range"
              min={0}
              max={TAMANOS.length - 1}
              value={ultima === null ? 0 : TAMANOS.indexOf(ultima)}
              disabled={actuar === null}
              aria-label="Lo que ocupa la lista"
              aria-valuetext={ultima === null ? 'sin medir' : tamano(ultima)}
              onKeyDown={conSusFlechas}
              onChange={(evento) => {
                const kib = TAMANOS[Math.min(tope, evento.target.valueAsNumber)];
                if (kib !== undefined && kib !== ultima) actuar?.({ tipo: 'medir', kib });
              }}
            />
          </>
        )}
      </span>
    </div>
  );
}

function Fila({
  piso: { id, nombre, datos, hasta, sirve },
  siguiente,
  lista,
  pieza,
  relacion,
}: Pick<Props, 'pieza' | 'relacion'> & {
  readonly piso: Piso;
  /** A quién le pide lo que no tiene. */
  readonly siguiente?: IdPieza | undefined;
  readonly lista: number | null;
}) {
  return (
    <div className="curva-piso" data-sirve={sirve !== null && sirve > 0 ? '' : undefined} {...pieza(id)}>
      <span>
        <b>{nombre}</b>
        {datos.map((dato) => (
          <span key={dato}>{dato}</span>
        ))}
      </span>
      <span>{sirve !== null && <b data-valor>{deCadaCien(sirve)}</b>}</span>
      <span className="curva-piso__cabe" aria-hidden>
        <i
          style={hasta === null ? ({ '--x': 1 } satisfies Medidas) : aLoLargo(hasta)}
          data-entero={hasta === null || hasta > MAYOR ? '' : undefined}
        />
        {lista !== null && <i className="curva-piso__lista" style={aLoLargo(lista)} />}
      </span>
      {siguiente !== undefined && <i className="curva-piso__baja" {...relacion(id, siguiente)} />}
    </div>
  );
}

function Vista({ estado, escena, paso, medio, pieza, relacion, actuar }: Props) {
  const { ultima } = estado;
  const series = useMemo(() => curvasDe(escena, estado), [escena, estado]);
  const medida = ultima === null ? null : medidaDe(estado, ultima);
  const compara = series.length > 1;
  const tlb = tlbDe(estado);
  const pisos = pisosDe(estado);
  // Cada raya sale cuando la lista ya no cabe: antes, ese escalón está por descubrir.
  const llenas = [...pisos, ...(tlb === null ? [] : [tlb])].flatMap(({ nombre, hasta }) =>
    hasta !== null && medida !== null && hasta < medida.kib ? [{ nombre, x: hasta }] : [],
  );
  return (
    <Dibujo paso={paso}>
      <div className="curva">
        <Grafica
          id="curva"
          series={series}
          ejeX={{
            ...LISTA,
            // Lo que miden los números lo dice el renglón de la lista, que va justo debajo.
            nombre: '',
            numeros: compara ? conNumero(4, 2) : conNumero(3, 0),
            escribir: tamano,
          }}
          ejeY={ejeDeCiclos(estado)}
          rayas={llenas}
          {...(medida !== null && {
            punto: {
              id: `punto/${medida.kib}`,
              x: medida.kib,
              y: medida.ciclos,
              texto: conUnDecimal(medida.ciclos),
            },
          })}
          letrasDeY={3}
          resto={14}
          pieza={pieza}
          debajo={
            <div className="curva-pisos">
              <Lista estado={estado} seEstira={medio === 'pantalla' && !compara} actuar={actuar} />
              {pisos.map((piso, lugar) => (
                <Fila
                  key={piso.id}
                  piso={piso}
                  siguiente={pisos[lugar + 1]?.id}
                  lista={ultima}
                  pieza={pieza}
                  relacion={relacion}
                />
              ))}
              {tlb !== null && <Fila piso={tlb} lista={ultima} pieza={pieza} relacion={relacion} />}
            </div>
          }
        />
      </div>
    </Dibujo>
  );
}

/** El punto de cada tamaño está en la curva, y se ve el último. A los demás se llega abriéndola. */
const guardadaEn = (id: IdPieza, { ultima }: Estado): IdPieza | null =>
  id.startsWith('punto/') && id !== `punto/${ultima}` ? 'curva' : null;

/** El capítulo pide construir una máquina propia en la primera, y el ejercicio, en la otra. */
const ajustables = ['escalones', 'libre'];

export default registrarVista(mesaDeLaCurva, { Vista, ajustes, ajustables, guardadaEn });

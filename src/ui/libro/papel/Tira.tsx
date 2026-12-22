/**
 * El tiempo, como en un libro con lengüetas: una tira de papel que tapa lo que aún no ha pasado. Al tirar de
 * ella se destapan las huellas de cada paso, y al empujarla se vuelven a tapar.
 *
 * Debajo hay un `input` de los de siempre, que es lo que manejan el teclado y el lector de pantalla y va de paso
 * en paso. El dedo tiene más precisión: tira por medio de los pasos, y el dibujo se queda donde esté.
 */
import { useRef } from 'react';
import type { CSSProperties, PointerEvent, Ref } from 'react';
import { duracion } from '#aplicacion/laboratorio/reproductor.ts';
import type { Orden, Reproduccion } from '#aplicacion/laboratorio/reproductor.ts';
import { huellasDe, reglaDe } from './huellas.ts';

/** Lo que puede temblar un dedo sin que cuente como tirar. */
const TEMBLOR = 4;

/** Lo que se está haciendo con el dedo puesto. */
interface Agarre {
  readonly x: number;
  /** Dónde estaba la historia al poner el dedo. */
  readonly marca: number;
  /** De la lengüeta, cuánto separa el dedo de su centro; de otro punto de la tira, nada. */
  readonly desvio: number;
  readonly enLaLengueta: boolean;
  tirando: boolean;
}

interface Props<Configuracion, Estado, Accion, Suceso> {
  readonly reproduccion: Reproduccion<Configuracion, Estado, Accion, Suceso>;
  readonly cerrada: boolean;
  /** Cómo se lee la marca: «Paso 3 de 12 · ciclo 40». */
  readonly rotulo: string;
  /** Lo que ha pasado en ese paso, para quien no ve el dibujo. */
  readonly narracion: string;
  /** Los pasos que cambiaron la pieza que se está mirando. */
  readonly mirada: { readonly pista: number; readonly pasos: readonly number[] } | null;
  readonly ordenar: (orden: Orden<Configuracion, Accion>) => void;
  /** Quien la mueve escribe en ella por dónde va: `--avance`, de 0 a 1. */
  readonly ref: Ref<HTMLDivElement>;
  /** El dedo está en este punto, con decimales. */
  readonly alArrastrar: (posicion: number) => void;
  readonly alSoltar: () => void;
}

export function Tira<Configuracion, Estado, Accion, Suceso>({
  reproduccion,
  cerrada,
  rotulo,
  narracion,
  mirada,
  ordenar,
  alArrastrar,
  alSoltar,
  ref,
}: Props<Configuracion, Estado, Accion, Suceso>) {
  const { marca, pistas } = reproduccion;
  const total = duracion(reproduccion);
  const apagada = cerrada || total === 0;
  const agarre = useRef<Agarre | null>(null);

  const puntoEn = (x: number, tira: HTMLElement): number => {
    const caja = tira.getBoundingClientRect();
    return total * Math.min(1, Math.max(0, (x - caja.x) / caja.width));
  };

  const alAgarrar = (evento: PointerEvent<HTMLDivElement>): void => {
    if (apagada || evento.button !== 0) return;
    evento.preventDefault();
    const tira = evento.currentTarget;
    tira.setPointerCapture(evento.pointerId);
    tira.querySelector('input')?.focus({ preventScroll: true });
    const lengueta = tira.querySelector('.tira__lengueta')?.getBoundingClientRect();
    const desvio = lengueta === undefined ? 0 : evento.clientX - (lengueta.x + lengueta.width / 2);
    const enLaLengueta = lengueta !== undefined && Math.abs(desvio) <= lengueta.width / 2;
    agarre.current = {
      x: evento.clientX,
      marca,
      desvio: enLaLengueta ? desvio : 0,
      enLaLengueta,
      tirando: false,
    };
  };

  const alTirar = (evento: PointerEvent<HTMLDivElement>): void => {
    const suyo = agarre.current;
    if (suyo === null) return;
    suyo.tirando ||= Math.abs(evento.clientX - suyo.x) > TEMBLOR;
    if (suyo.tirando) alArrastrar(puntoEn(evento.clientX - suyo.desvio, evento.currentTarget));
  };

  const alDejar = (evento: PointerEvent<HTMLDivElement>): void => {
    const suyo = agarre.current;
    agarre.current = null;
    if (suyo === null) return;
    if (suyo.tirando) alSoltar();
    // Un toque: en una mitad de la lengüeta, un paso hacia ese lado; en la tira, hasta ese paso.
    else if (suyo.enLaLengueta) ordenar({ tipo: suyo.desvio < 0 ? 'atras' : 'adelante' });
    else ordenar({ tipo: 'ir', marca: Math.round(puntoEn(suyo.x, evento.currentTarget)) });
  };

  /** El dedo estaba desplazando la página: el navegador se queda el gesto, y la tira vuelve a donde estaba. */
  const alPerderlo = (): void => {
    const suyo = agarre.current;
    agarre.current = null;
    if (suyo?.tirando !== true) return;
    alSoltar();
    ordenar({ tipo: 'ir', marca: suyo.marca });
  };

  /** En qué punto de la tira cae un paso, de 0 a 1. Lo coloca la hoja de estilos. */
  const lugarDe = (numero: number): CSSProperties & Readonly<Record<'--en', number>> => ({
    '--en': total === 0 ? 0 : numero / total,
  });

  return (
    <div className="tira" data-apagada={apagada ? '' : undefined} ref={ref}>
      <div
        className="tira__cuerpo"
        onPointerDown={alAgarrar}
        onPointerMove={alTirar}
        onPointerCancel={alPerderlo}
        onLostPointerCapture={alDejar}
      >
        <span className="tira__cauce" aria-hidden="true">
          {huellasDe(reproduccion, mirada).map(({ marca: lugar, pistas: suyas, propia, suya }) => (
            <span
              key={lugar}
              className="tira__huella"
              data-propia={propia ? '' : undefined}
              data-suya={suya ? '' : undefined}
              // Con dos historias, cada una deja sus huellas en su renglón.
              data-renglon={pistas.length > 1 && suyas.length === 1 ? suyas[0] : undefined}
              style={lugarDe(lugar)}
            />
          ))}
          <span className="tira__papel" />
        </span>
        <input
          type="range"
          min={0}
          max={total}
          step={1}
          value={marca}
          disabled={apagada}
          aria-label="La tira del tiempo"
          aria-valuetext={`${rotulo}. ${narracion}`}
          onChange={(evento) => {
            ordenar({ tipo: 'ir', marca: evento.target.valueAsNumber });
          }}
        />
        <span className="tira__lengueta" aria-hidden="true" />
      </div>
      <span className="tira__regla" aria-hidden="true">
        {reglaDe(total).map(({ numero, reglas }) => (
          <span key={numero} data-reglas={reglas.join(' ')} style={lugarDe(numero)}>
            {numero}
          </span>
        ))}
      </span>
    </div>
  );
}

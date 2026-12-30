/**
 * La cuenta que se está haciendo y, debajo, las cajas que hay ahora, con la última encima. Una caja sin hacer enseña su
 * cuenta y las cajas que nombra. En la fila de cuadros se ve cuántas ha llegado a haber.
 */
import { mesaDeLaPereza } from '#dominio/instrumentos/ins-thunks-y-pereza/instrumento.ts';
import type { Caja, Estrategia } from '#dominio/instrumentos/ins-thunks-y-pereza/maquina.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-thunks-y-pereza/motor.ts';
import { idDeCaja, seCalcula } from '#dominio/instrumentos/ins-thunks-y-pereza/piezas.ts';
import { leer } from '#dominio/instrumentos/ins-thunks-y-pereza/programa.ts';
import {
  cuentaDeCaja,
  escribirValor,
  laCuenta,
  nombreDeCaja,
} from '#dominio/instrumentos/ins-thunks-y-pereza/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';

type Props = PropsDeVista<typeof mesaDeLaPereza>;
type ConPieza = Pick<Props, 'estado' | 'pieza'>;

const TITULOS: Readonly<Record<Estrategia, string>> = {
  valor: 'por valor',
  nombre: 'por nombre',
  necesidad: 'por necesidad',
};

function UnaCaja({
  estado,
  pieza,
  caja,
  nueva,
}: ConPieza & { readonly caja: Caja; readonly nueva: boolean }) {
  const { valor } = caja;
  const como = valor !== null ? 'hecha' : seCalcula(estado, caja) ? 'calculandose' : 'pendiente';
  return (
    <span
      className="pereza__caja"
      data-como={como}
      data-nueva={nueva ? '' : undefined}
      {...pieza(idDeCaja(caja))}
    >
      <b>{nombreDeCaja(caja)}</b>
      <code data-valor>{valor === null ? cuentaDeCaja(estado, caja) : escribirValor(valor)}</code>
    </span>
  );
}

/** Un cuadro por cada caja que ha llegado a haber a la vez. Los llenos son las de ahora. */
function Cuadros({ estado: { cajas, maximo } }: Pick<Props, 'estado'>) {
  return (
    <span className="pereza__cuadros" aria-hidden="true">
      {Array.from({ length: maximo }, (_, lugar) => (
        <i key={lugar} data-llena={lugar < cajas.length ? '' : undefined} />
      ))}
    </span>
  );
}

function Vista({ estado, anterior, paso, pieza }: Props) {
  const dibujo = useSeguir<HTMLDivElement>('[data-nueva], [data-como="calculandose"]', paso);
  const { estrategia, operaciones, cajas, maximo, fallo } = estado;
  const deAntes = new Set(anterior?.cajas.map(({ id }) => id));
  return (
    <div ref={dibujo} className="pereza banco__desliza">
      <p className="pereza__titulo">
        <b>{TITULOS[estrategia]}</b>
        <span {...pieza('operaciones')}>
          operaciones <b data-valor>{operaciones}</b>
        </span>
      </p>
      <p className="pereza__cuenta" data-fallo={fallo === null ? undefined : ''} {...pieza('cuenta')}>
        <code data-valor>{fallo ?? laCuenta(estado)}</code>
      </p>
      <div className="pereza__cajas" {...pieza('cajas')}>
        <p className="pereza__cuantas">
          <span>
            cajas <b data-valor>{cajas.length}</b>
          </span>
          <span>máximo {maximo}</span>
        </p>
        <Cuadros estado={estado} />
        <div className="pereza__lista banco__desliza">
          {cajas.toReversed().map((caja) => (
            <UnaCaja
              key={caja.id}
              estado={estado}
              pieza={pieza}
              caja={caja}
              nueva={anterior !== null && !deAntes.has(caja.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'programa',
    rotulo: 'El programa',
    ayuda:
      'Una función por línea, como doble(x) = x + x, y en la última lo que hay que calcular. Hay si … entonces … si no …, y un ! delante de un argumento lo calcula antes de llamar.',
    renglones: 4,
    leer: ({ programa }) => programa,
    poner: (configuracion, programa) => {
      const leido = leer(programa);
      return 'error' in leido ? leido : { ...configuracion, programa };
    },
  },
  {
    clase: 'elegir',
    id: 'rival',
    rotulo: 'La segunda historia va',
    opciones: [
      { valor: 'valor', rotulo: 'por valor' },
      { valor: 'nombre', rotulo: 'por nombre' },
    ],
    leer: ({ rival }) => rival,
    poner: (configuracion, rival) => ({ ...configuracion, rival: rival === 'nombre' ? 'nombre' : 'valor' }),
  },
];

export default registrarVista(mesaDeLaPereza, {
  Vista,
  ajustables: ['lo-que-no-se-usa', 'tantas-veces-como-se-use', 'sumas-pendientes'],
  ajustes,
});

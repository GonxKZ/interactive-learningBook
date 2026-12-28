/**
 * Los dos números arriba, la cuenta en medio y el resultado abajo, con sus bits de cuatro en cuatro. La línea gruesa es
 * la coma. Al correr los bits, cada casilla se lleva los suyos, y las que se salen caen a la fila de los que se pierden.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { cabe } from '#dominio/instrumentos/ins-punto-fijo-16-16/fijo.ts';
import { mesaDelPuntoFijo } from '#dominio/instrumentos/ins-punto-fijo-16-16/instrumento.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Operacion,
} from '#dominio/instrumentos/ins-punto-fijo-16-16/motor.ts';
import { deTexto } from '#dominio/numeros/racional.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { casillasCaidas, casillasDe, casillasDelMedio, viajes } from './geometria.ts';
import type { Casilla } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelPuntoFijo>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;

const valorDe = (estado: Estado, id: IdPieza): string =>
  (mesaDelPuntoFijo.motor.examinar(estado, id)?.valor ?? '').replaceAll('`', '');

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

function Fila({ casillas, pieza }: Pick<Props, 'pieza'> & { readonly casillas: readonly Casilla[] }) {
  return (
    <div className="fijo-fila">
      {casillas.map(({ id, bits, coma, entera }, sitio) => (
        <span
          key={id ?? `vacia-${sitio}`}
          className="fijo-casilla"
          data-coma={si(coma)}
          data-entera={si(entera)}
          data-vacia={si(id === null)}
          {...(id === null ? {} : pieza(id))}
        >
          {bits}
        </span>
      ))}
    </div>
  );
}

function Numero({
  id,
  rotulo,
  casillas,
  estado,
  pieza,
}: DeEstado & {
  readonly id: IdPieza;
  readonly rotulo: string;
  readonly casillas: readonly Casilla[];
}) {
  return (
    <div className="fijo-numero" data-cual={id} {...pieza(id)}>
      <p>
        <span>{rotulo}</span> <b data-valor>{valorDe(estado, id)}</b>
      </p>
      <Fila casillas={casillas} pieza={pieza} />
    </div>
  );
}

const SIGNOS: Readonly<Record<Operacion, string>> = { suma: '+', producto: '×', division: '÷' };

function Vista({ estado, escena, pieza, medio }: Props) {
  const comun = { estado, pieza };
  const { operacion, guardados, resultado, ancho } = estado;
  const [arriba, abajo] = casillasDelMedio(estado);
  return (
    <div className="fijo" data-medio={medio} data-escena={escena}>
      <Numero {...comun} id="a" rotulo="a" casillas={casillasDe('a', guardados[0])} />
      <Numero {...comun} id="b" rotulo={`${SIGNOS[operacion]} b`} casillas={casillasDe('b', guardados[1])} />
      <div className="fijo-numero" data-cual="medio" {...pieza('medio')}>
        <p>
          <span>En medio, {ancho} bits</span> <b data-valor>{valorDe(estado, 'medio')}</b>
        </p>
        {arriba.length > 0 ? (
          <Fila casillas={arriba} pieza={pieza} />
        ) : (
          <div className="fijo-fila fijo-no-hay" aria-hidden />
        )}
        <Fila casillas={abajo} pieza={pieza} />
      </div>
      {operacion === 'producto' && (
        <div className="fijo-caidos" {...pieza('caidos')}>
          <p>
            <span>Se cae</span> <b data-valor>{valorDe(estado, 'caidos')}</b>
          </p>
          <Fila casillas={casillasCaidas(estado)} pieza={pieza} />
        </div>
      )}
      <Numero {...comun} id="resultado" rotulo="Sale" casillas={casillasDe('resultado', resultado)} />
      <div className="fijo-cuentas">
        <p {...pieza('exacto')}>
          <span>Tenía que dar</span> <b data-valor>{valorDe(estado, 'exacto')}</b>
        </p>
        <p {...pieza('error')}>
          <span>Error</span> <b data-valor>{valorDe(estado, 'error')}</b>
        </p>
      </div>
    </div>
  );
}

const OPERACIONES: readonly { readonly valor: Operacion; readonly rotulo: string }[] = [
  { valor: 'suma', rotulo: 'Sumar' },
  { valor: 'producto', rotulo: 'Multiplicar' },
  { valor: 'division', rotulo: 'Dividir' },
];

/** Un número escrito a mano, o la frase que dice por qué no vale. */
function poner(cual: 'a' | 'b') {
  return (configuracion: Configuracion, texto: string): Configuracion | { readonly error: string } => {
    const valor = deTexto(texto);
    if (valor === null) return { error: 'Escribe un número, como 1,5 o −0,25.' };
    if (!cabe(valor))
      return { error: 'No cabe en 16 bits con signo. Prueba con uno entre −32 768 y 32 767.' };
    return { ...configuracion, [cual]: texto };
  };
}

export default registrarVista(mesaDelPuntoFijo, {
  Vista,
  viajes,
  acciones: (): readonly Accion[] => [
    { tipo: 'suma-un-paso', cual: 'a' },
    { tipo: 'suma-un-paso', cual: 'b' },
  ],
  ajustes: [
    { clase: 'texto', id: 'a', rotulo: 'a', renglones: 1, leer: ({ a }) => a, poner: poner('a') },
    {
      clase: 'elegir',
      id: 'operacion',
      rotulo: 'Operación',
      opciones: OPERACIONES,
      leer: ({ operacion }) => operacion,
      poner: (configuracion, elegida) => ({
        ...configuracion,
        operacion: OPERACIONES.find(({ valor }) => valor === elegida)?.valor ?? configuracion.operacion,
      }),
    },
    { clase: 'texto', id: 'b', rotulo: 'b', renglones: 1, leer: ({ b }) => b, poner: poner('b') },
    {
      clase: 'activar',
      id: 'ancho',
      rotulo: 'Con 64 bits en medio',
      ayuda: 'Sin ellos, el producto y el número corrido se guardan en 32.',
      leer: ({ ancho }) => ancho === 64,
      poner: (configuracion, ancha): Configuracion => ({ ...configuracion, ancho: ancha ? 64 : 32 }),
    },
  ],
});

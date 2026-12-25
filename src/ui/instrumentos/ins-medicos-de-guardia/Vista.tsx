/**
 * El cuadro del hospital, arriba, y debajo una hoja por médico, con la foto pegada y su lista de cosas por hacer. Las
 * flechas van de una hoja a otra.
 */
import { mesaDeLosMedicos } from '#dominio/instrumentos/ins-medicos-de-guardia/instrumento.ts';
import type {
  Estado,
  Medico,
  Paso,
  Protocolo,
  Puesto as PuestoDelCuadro,
} from '#dominio/instrumentos/ins-medicos-de-guardia/motor.ts';
import {
  COMO,
  haAbortado,
  MEDICOS,
  otro,
  pasoDe,
} from '#dominio/instrumentos/ins-medicos-de-guardia/motor.ts';
import { examinar } from '#dominio/instrumentos/ins-medicos-de-guardia/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeLosMedicos>;

function Cuadro({ estado, pieza }: Props) {
  return (
    <div className="guardia__cuadro" {...pieza('cuadro')}>
      <p>
        El cuadro, <b data-valor>{examinar(estado, 'cuadro')?.valor}</b>
      </p>
      {MEDICOS.map((quien) => (
        <p
          key={quien}
          className="guardia__fila"
          data-puesto={estado.cuadro[quien]}
          {...pieza(`cuadro/${quien}`)}
        >
          {COMO[quien]}, <b data-valor>{estado.cuadro[quien]}</b>
        </p>
      ))}
    </div>
  );
}

const DE_ALBA_A_BRUNO = 'M55 14H145M138 9L145 14L138 19';
const DE_BRUNO_A_ALBA = 'M145 28H55M62 23L55 28L62 33';

function Flechas({ estado, relacion }: Props) {
  return (
    <svg viewBox="0 0 200 40" className="guardia__flechas" aria-hidden="true">
      {estado.noVieron.map((quien) => (
        <path
          key={quien}
          d={quien === 'alba' ? DE_ALBA_A_BRUNO : DE_BRUNO_A_ALBA}
          data-las-dos={estado.noVieron.length === 2 ? '' : undefined}
          data-cae={haAbortado(estado, quien) ? '' : undefined}
          {...relacion(quien, otro(quien))}
        />
      ))}
    </svg>
  );
}

const PASOS: readonly { readonly paso: Paso; readonly dice: string }[] = [
  { paso: 'leer-la-suya', dice: 'Leer mi fila' },
  { paso: 'leer-la-otra', dice: 'Leer la otra' },
  { paso: 'apuntarse', dice: 'Poner «libre»' },
  { paso: 'confirmar', dice: 'Confirmar' },
];

/** Cómo va cada renglón de la lista, y cómo se dice en voz alta. */
const COMO_VA = { hecho: 'hecho', ahora: 'le toca', falta: 'falta', tachado: 'no se hace' } as const;

function comoVa(estado: Estado, quien: Medico, paso: Paso): keyof typeof COMO_VA {
  const { leidas, escribe, acaba } = estado.transacciones[quien];
  const toca = pasoDe(estado, quien);
  if (toca === paso) return 'ahora';
  switch (paso) {
    case 'leer-la-suya':
      return leidas.length > 0 ? 'hecho' : 'falta';
    case 'leer-la-otra':
      return leidas.length > 1 ? 'hecho' : 'falta';
    case 'apuntarse':
      if (escribe) return 'hecho';
      return toca === 'confirmar' || acaba !== null ? 'tachado' : 'falta';
    case 'confirmar':
      if (acaba === null) return 'falta';
      return acaba.como === 'confirma' ? 'hecho' : 'tachado';
  }
}

/** Donde no cabe «de guardia», se queda en «guardia». */
const Puesto = ({ es }: { es: PuestoDelCuadro }) =>
  es === 'libre' ? (
    es
  ) : (
    <>
      <span className="guardia__de">de </span>guardia
    </>
  );

function Hoja({ estado, pieza, quien }: Props & { readonly quien: Medico }) {
  const { foto, leidas, acaba } = estado.transacciones[quien];
  return (
    <div className="guardia__hoja" data-acaba={acaba?.como} {...pieza(quien)}>
      <p>
        <b>{COMO[quien]}</b>
      </p>
      {foto === null ? (
        <p className="guardia__foto" data-vacia="">
          Todavía no hay foto
        </p>
      ) : (
        <div className="guardia__foto" {...pieza(`${quien}/foto`)}>
          {MEDICOS.map((fila) => (
            <p key={fila}>
              {COMO[fila]}, <b>{leidas.includes(fila) ? <Puesto es={foto.cuadro[fila]} /> : 'sin leer'}</b>
            </p>
          ))}
        </div>
      )}
      <ol>
        {PASOS.map(({ paso, dice }) => {
          const va = comoVa(estado, quien, paso);
          return (
            <li key={paso} data-va={va}>
              {dice}
              <span className="solo-lector">, {COMO_VA[va]}</span>
            </li>
          );
        })}
      </ol>
      <p className="guardia__sello">
        {acaba === null ? 'En marcha' : acaba.como === 'aborta' ? 'Abortada' : 'Confirmada'}
      </p>
    </div>
  );
}

function Vista(props: Props) {
  return (
    <div className="guardia">
      <Cuadro {...props} />
      <div className="guardia__mesa banco__desliza">
        <Flechas {...props} />
        {MEDICOS.map((quien) => (
          <Hoja key={quien} {...props} quien={quien} />
        ))}
      </div>
    </div>
  );
}

export default registrarVista(mesaDeLosMedicos, {
  Vista,
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'protocolo',
      rotulo: 'La base de datos',
      opciones: [
        { valor: 'flechas', rotulo: 'Vigila lo que no ha visto cada uno' },
        { valor: 'foto', rotulo: 'Solo hace la foto' },
      ],
      leer: ({ protocolo }) => protocolo,
      poner: (configuracion, valor) => {
        const protocolo: Protocolo = valor === 'foto' ? 'foto' : 'flechas';
        return { ...configuracion, protocolo };
      },
    },
  ],
});

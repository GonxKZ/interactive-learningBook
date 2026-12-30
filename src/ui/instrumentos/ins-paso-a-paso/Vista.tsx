import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import { mesaDePasoAPaso } from '#dominio/instrumentos/ins-paso-a-paso/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-paso-a-paso/instrumento.ts';
import { valorDe } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import { numeroDe } from '#dominio/instrumentos/ins-paso-a-paso/ensamblar-operandos.ts';
import { enPocoSitio } from '#dominio/instrumentos/ins-paso-a-paso/numeros.ts';
import { prepararPrograma } from '#dominio/instrumentos/ins-paso-a-paso/programa.ts';
import { CUATRO, legible } from '#dominio/instrumentos/ins-paso-a-paso/relato.ts';
import { literal } from '#dominio/texto/marcado.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { casillasDe, renglonesDe } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDePasoAPaso>;

function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const renglones = renglonesDe(estado);
  const contador = <span className="paso-contador" {...pieza('contador')} />;
  const parada = (
    <span className="paso-parada">
      {contador}
      {estado.maquina.final === null ? 'ha vuelto' : 'parado'}
    </span>
  );
  return (
    <div className="paso-programa" {...pieza('programa')}>
      {renglones.map((renglon) =>
        renglon.tipo === 'etiqueta' ? (
          <p key={renglon.nombre} className="paso-etiqueta">
            {renglon.nombre}:
          </p>
        ) : (
          <div key={renglon.id} className="paso-renglon">
            <span className="paso-canto">{renglon.flecha === 'delante' && contador}</span>
            <code {...pieza(renglon.id)}>{renglon.texto}</code>
            {renglon.flecha === 'detras' && parada}
          </div>
        ),
      )}
      {renglones.every((renglon) => renglon.tipo === 'etiqueta' || renglon.flecha === null) && parada}
    </div>
  );
}

function Registros({ estado: { maquina, enJuego }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="paso-registros" {...pieza('registros')}>
      {enJuego.map((numero) => {
        const id = registro64(numero);
        return (
          <span key={id} className="paso-registro" {...pieza(id)}>
            {id} <b data-valor>{enPocoSitio(legible(valorDe(maquina, numero)))}</b>
          </span>
        );
      })}
    </div>
  );
}

function Banderas({ estado: { maquina }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="paso-banderas" {...pieza('banderas')}>
      {CUATRO.map(([clave, siglas]) => (
        <span
          key={clave}
          className="paso-bandera"
          data-izada={maquina.banderas[clave] ? '' : undefined}
          {...pieza(clave)}
        >
          {siglas} <b data-valor>{maquina.banderas[clave] ? '1' : '0'}</b>
        </span>
      ))}
    </div>
  );
}

function ElArray({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { casillas, pasado } = casillasDe(estado);
  if (casillas.length === 0) return null;
  return (
    <div className="paso-array" {...pieza('v')}>
      {casillas.map(({ id, valor, senalada }) => (
        <div key={id} className="paso-sitio">
          <span className="paso-casilla" {...pieza(id)}>
            <b data-valor>{valor}</b>
          </span>
          <span className="paso-senala">{senalada.join(' ')}</span>
        </div>
      ))}
      <div className="paso-sitio">
        <span className="paso-casilla" data-pasado="" />
        <span className="paso-senala">{pasado.join(' ')}</span>
      </div>
    </div>
  );
}

function Vista({ estado, pieza }: Props) {
  const filas: Readonly<Record<`--${string}`, number>> = {
    '--renglones': renglonesDe(estado).length,
    '--registros': estado.enJuego.length,
    '--array': casillasDe(estado).casillas.length === 0 ? 0 : 1,
  };
  return (
    <div className="paso" style={filas}>
      <Programa estado={estado} pieza={pieza} />
      <div className="paso-maquina">
        <Registros estado={estado} pieza={pieza} />
        <Banderas estado={estado} pieza={pieza} />
        <ElArray estado={estado} pieza={pieza} />
      </div>
    </div>
  );
}

const empiezaCon = ({ registros }: Configuracion, cual: string): string =>
  registros.find(({ registro }) => registro === cual)?.valor ?? '0';

const deRegistro = (cual: 'rdi' | 'rsi'): Ajuste<Configuracion> => ({
  clase: 'texto',
  id: cual,
  rotulo: `${cual} empieza con`,
  ayuda: 'En decimal, con signo o sin él, o en hexadecimal, como 0x10.',
  renglones: 1,
  leer: (configuracion) => empiezaCon(configuracion, cual),
  poner: (configuracion, escrito) => {
    const valor = escrito.trim();
    if (valor === '') return { error: 'Falta el número.' };
    return numeroDe(valor) === null
      ? { error: `«${literal(valor)}» no es un número.` }
      : {
          ...configuracion,
          registros: [
            ...configuracion.registros.filter(({ registro }) => registro !== cual),
            { registro: cual, valor },
          ],
        };
  },
});

export default registrarVista(mesaDePasoAPaso, {
  Vista,
  ajustes: [
    {
      clase: 'texto',
      id: 'programa',
      rotulo: 'El programa',
      ayuda: 'En ensamblador de x86-64, con la sintaxis de AT&T. Una instrucción por línea.',
      renglones: 8,
      leer: ({ programa }) => programa,
      poner: (configuracion, programa) => {
        const [error] = prepararPrograma(programa).errores;
        return error === undefined
          ? { ...configuracion, programa }
          : { error: `Línea ${error.numero}: ${error.motivo}` };
      },
    },
    deRegistro('rdi'),
    deRegistro('rsi'),
  ],
});

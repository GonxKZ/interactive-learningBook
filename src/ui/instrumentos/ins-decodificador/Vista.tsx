import type { CSSProperties } from 'react';
import { mesaDelDecodificador } from '#dominio/instrumentos/ins-decodificador/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-decodificador/instrumento.ts';
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { bytesDe, lecturasDe, renglonesQueHaranFalta } from './geometria.ts';
import type { Celda } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelDecodificador>;

const ISAS: readonly { readonly valor: Isa; readonly rotulo: string }[] = [
  { valor: 'x86-64', rotulo: 'x86-64' },
  { valor: 'aarch64', rotulo: 'AArch64' },
  { valor: 'riscv64', rotulo: 'RISC-V' },
];

/** Las filas de bytes, a ocho por fila, y los renglones que va a ocupar la lectura cuando acabe. */
function sitioPara(
  estado: Props['estado'],
): CSSProperties & Readonly<Record<'--filas' | '--renglones' | '--renglones-estrecho', number>> {
  const { ancho, estrecho } = renglonesQueHaranFalta(estado);
  return {
    '--filas': Math.ceil(estado.bytes.length / 8),
    '--renglones': ancho,
    '--renglones-estrecho': estrecho,
  };
}

/** Cada bit ocupa lo mismo, salvo que el campo sea tan estrecho que no se pueda tocar. */
const columnasDe = (celdas: readonly Celda[]): CSSProperties & Readonly<Record<'--columnas', string>> => ({
  '--columnas': celdas.map(({ bits }) => `minmax(24px, ${bits}fr)`).join(' '),
});

function Vista({ estado, pieza }: Props) {
  return (
    <div className="deco banco__desliza" style={sitioPara(estado)}>
      <p className="deco-reglamento" {...pieza('reglamento')}>
        {ISAS.find(({ valor }) => valor === estado.isa)?.rotulo}
      </p>
      <div className="deco-bytes" {...pieza('bytes')}>
        {bytesDe(estado).map(({ id, escrito, como, empieza, acaba }) => (
          <span
            key={id}
            className="deco-byte"
            data-como={como}
            data-empieza={empieza ? '' : undefined}
            data-acaba={acaba ? '' : undefined}
            {...pieza(id)}
          >
            {escrito}
          </span>
        ))}
      </div>
      <div className="deco-lectura" {...pieza('lectura')}>
        {lecturasDe(estado).map(({ id, byte, texto, renglones }) => (
          <div key={id} className="deco-trozo" {...pieza(id)}>
            <span className="deco-lugar">{byte}</span>
            <code data-sin-leer={texto === null ? '' : undefined}>{texto ?? 'no se sabe leer'}</code>
            {renglones.map((mitades, renglon) => (
              <span
                key={`renglon-${renglon}`}
                className="deco-campos"
                data-apretados={mitades.flat().length > 4 ? '' : undefined}
                style={columnasDe(mitades.flat())}
              >
                {mitades.map((celdas, mitad) => (
                  <span key={`mitad-${mitad}`} className="deco-mitad" style={columnasDe(celdas)}>
                    {celdas.map(({ campo, primera, escrito }, cual) => (
                      <span
                        key={`${campo}-${cual}`}
                        className="deco-campo"
                        data-sigue={primera ? undefined : ''}
                        {...(primera ? pieza(campo) : {})}
                      >
                        {escrito}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Prueba a poner en marcha el motor: es quien sabe si los bytes y el sitio valen. */
function siVale(configuracion: Configuracion, queja: string): Configuracion | { readonly error: string } {
  try {
    mesaDelDecodificador.motor.iniciar(configuracion);
    return configuracion;
  } catch {
    return { error: queja };
  }
}

/** Con más, la lista no cabe en una página. */
const CABEN = 32;

export default registrarVista(mesaDelDecodificador, {
  Vista,
  ajustables: ['libre', 'empezar-tarde', 'mismos-bytes'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'isa',
      rotulo: 'Se leen como',
      opciones: ISAS,
      leer: ({ isa }) => isa,
      poner: (configuracion, elegida) => {
        const isa = ISAS.find(({ valor }) => valor === elegida)?.valor;
        return isa === undefined ? configuracion : { ...configuracion, isa };
      },
    },
    {
      clase: 'texto',
      id: 'desde',
      rotulo: 'Se empieza por el byte',
      renglones: 1,
      leer: ({ desde }) => String(desde + 1),
      poner: (configuracion, valor) =>
        /^\s*\d+\s*$/u.test(valor)
          ? siVale({ ...configuracion, desde: Number(valor) - 1 }, `No hay ningún byte ${valor.trim()}`)
          : { error: 'Escribe un número: el del primer byte que se lee' },
    },
    {
      clase: 'texto',
      id: 'bytes',
      rotulo: 'Los bytes',
      ayuda: 'En hexadecimal, con dos cifras cada uno.',
      renglones: 2,
      leer: ({ bytes }) => bytes,
      poner: (configuracion, bytes) =>
        bytes.replaceAll(/\s/gu, '').length > 2 * CABEN
          ? { error: `Caben ${CABEN} bytes` }
          : siVale(
              { ...configuracion, bytes, desde: 0 },
              'Hacen falta dos cifras hexadecimales por byte, como en «48 03 04 cf»',
            ),
    },
  ],
});

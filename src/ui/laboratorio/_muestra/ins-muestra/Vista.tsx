import { Molde } from '../../Molde.tsx';
import { registrarVista } from '../../vista.ts';
import type { PropsDeVista } from '../../vista.ts';
import { CON, conCerrojoDe, INSTRUCCIONES, mesaDeMuestra } from './mesa.ts';

type Props = PropsDeVista<typeof mesaDeMuestra>;

function HiloDibujado({ estado, pieza, cual }: Pick<Props, 'estado' | 'pieza'> & { readonly cual: 0 | 1 }) {
  const { programa, hilos, dueno } = estado;
  const hilo = hilos[cual];
  const id = `hilo-${cual + 1}`;
  return (
    <div className="muestra-hilo" {...pieza(id)}>
      <p className="muestra-hilo__nombre">Hilo {cual + 1}</p>
      <ol className="muestra-hilo__programa">
        {programa.map((que, lugar) => (
          <li
            key={que}
            data-hecha={lugar < hilo.hechas ? '' : undefined}
            data-ahora={lugar === hilo.hechas ? '' : undefined}
          >
            {INSTRUCCIONES[que]}
          </li>
        ))}
        {/* Con cerrojo hay dos renglones más: su sitio está siempre, para que al quitarlo no se mueva la página. */}
        {CON.filter((que) => !programa.includes(que)).map((que) => (
          <li key={que} className="muestra-hilo__falta" aria-hidden="true">
            <Molde texto={INSTRUCCIONES[que]} />
          </li>
        ))}
      </ol>
      <p className="muestra-dato" {...pieza(`${id}/copia`)}>
        copia <b data-valor>{hilo.copia ?? '–'}</b>
      </p>
      <span className="muestra-gancho">
        {dueno === cual && <span className="muestra-cerrojo" {...pieza('cerrojo')} />}
      </span>
    </div>
  );
}

function Vista({ estado, pieza }: Props) {
  return (
    <div className="muestra-hilos banco__desliza">
      <HiloDibujado estado={estado} pieza={pieza} cual={0} />
      <div className="muestra-memoria">
        <p className="muestra-dato" {...pieza('cuenta')}>
          cuenta <b data-valor>{estado.cuenta}</b>
        </p>
        {conCerrojoDe(estado) && (
          <span className="muestra-gancho">
            {estado.dueno === null && <span className="muestra-cerrojo" {...pieza('cerrojo')} />}
          </span>
        )}
      </div>
      <HiloDibujado estado={estado} pieza={pieza} cual={1} />
    </div>
  );
}

export default registrarVista(mesaDeMuestra, {
  Vista,
  viajes: ({ sucesos }) =>
    sucesos.flatMap((suceso) => {
      if (suceso.tipo !== 'hace' || suceso.valor === null) return [];
      const copia = `hilo-${suceso.hilo + 1}/copia`;
      if (suceso.que === 'lee') return [{ desde: 'cuenta', hacia: copia, que: String(suceso.valor) }];
      return suceso.que === 'escribe' ? [{ desde: copia, hacia: 'cuenta', que: String(suceso.valor) }] : [];
    }),
  ajustes: [
    {
      clase: 'activar',
      id: 'cerrojo',
      rotulo: 'Con cerrojo',
      ayuda: 'Cada hilo lo coge antes de leer y lo suelta después de escribir.',
      leer: ({ conCerrojo }) => conCerrojo,
      poner: (configuracion, conCerrojo) => ({ ...configuracion, conCerrojo }),
    },
  ],
});

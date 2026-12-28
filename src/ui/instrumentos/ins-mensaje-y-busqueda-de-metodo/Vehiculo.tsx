/** Los tres objetos a los que se les puede mandar algo: un coche, un camión y uno frigorífico, con su copo en la caja. */
import type { Receptor } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/mundo.ts';

const CARROCERIA: Readonly<Record<Receptor, string>> = {
  coche:
    'M3.5 18v-4.6c0-1.7.9-2.5 2.5-2.8l6.2-1.2 4-4.3c.9-.9 1.8-1.4 3.1-1.4h8.2c1.3 0 2.2.4 3 1.3l3.9 4.4 4 1c1.4.4 2.1 1.2 2.1 2.7V18Z',
  camion: 'M2.5 3.5h24.5V18H2.5ZM27 8.2h6.6c.9 0 1.5.3 2.1 1l4.2 4.9c.4.5.6.9.6 1.6V18H27Z',
  frigorifico: 'M2.5 3.5h24.5V18H2.5ZM27 8.2h6.6c.9 0 1.5.3 2.1 1l4.2 4.9c.4.5.6.9.6 1.6V18H27Z',
};
const CRISTALES: Readonly<Record<Receptor, string>> = {
  coche: 'M15.2 9.3l2.8-3c.5-.5.9-.7 1.5-.7h2.9v3.7ZM24.6 5.6h3.2c.7 0 1.1.2 1.6.7l2.7 3h-7.5Z',
  camion: 'M29.6 10.3h3.6c.4 0 .7.1 1 .5l2.4 2.9h-7Z',
  frigorifico: 'M29.6 10.3h3.6c.4 0 .7.1 1 .5l2.4 2.9h-7Z',
};
const RUEDAS: Readonly<Record<Receptor, readonly number[]>> = {
  coche: [11.5, 31.5],
  camion: [8.5, 15, 33.5],
  frigorifico: [8.5, 15, 33.5],
};
const COPO = 'M14.7 6.2v8.6M11 8.4l7.4 4.2M18.4 8.4l-7.4 4.2';

export const Vehiculo = ({ cual }: { readonly cual: Receptor }) => (
  <svg viewBox="0 0 43 22" aria-hidden="true">
    <path className="edificio__chapa" d={CARROCERIA[cual]} />
    <path className="edificio__cristal" d={CRISTALES[cual]} />
    {cual === 'frigorifico' && <path className="edificio__copo" d={COPO} />}
    {RUEDAS[cual].map((x) => (
      <circle key={x} className="edificio__rueda" cx={x} cy="18" r="2.9" />
    ))}
  </svg>
);

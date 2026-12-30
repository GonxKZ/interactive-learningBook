/** Cuatro sitios en los que buscar un método, uno encima de otro, y lo que puede haber escrito en cada uno. */

export type Sitio = 'propio' | 'frigorifico' | 'camion' | 'vehiculo' | 'object';
export type Mensaje = 'tarifa' | 'recibo' | 'nombre' | 'vuela';
export type Receptor = 'coche' | 'camion' | 'frigorifico';
/** Con clases se empieza a buscar en la del objeto. Con prototipos, en el propio objeto. */
export type Manera = 'clases' | 'prototipos';
/** A quién se dirige un método cuando pide algo al objeto en el que está. */
export type Destino = 'self' | 'super';

export type Cuerpo =
  | { readonly tipo: 'da'; readonly valor: number | string }
  | { readonly tipo: 'pide'; readonly mensaje: Mensaje; readonly a: Destino; readonly mas: number };

export const PADRE: Readonly<Record<Sitio, Sitio | null>> = {
  propio: null,
  frigorifico: 'camion',
  camion: 'vehiculo',
  vehiculo: 'object',
  object: null,
};

export const CLASE_DE: Readonly<Record<Receptor, Sitio>> = {
  coche: 'vehiculo',
  camion: 'camion',
  frigorifico: 'frigorifico',
};

export const NOMBRE: Readonly<Record<Manera, Readonly<Record<Sitio, string>>>> = {
  clases: {
    propio: 'el objeto',
    frigorifico: 'Frigorifico',
    camion: 'Camion',
    vehiculo: 'Vehiculo',
    object: 'Object',
  },
  prototipos: {
    propio: 'el propio objeto',
    frigorifico: 'lo de todos los frigoríficos',
    camion: 'lo de todos los camiones',
    vehiculo: 'lo de todos los vehículos',
    object: 'lo de todos los objetos',
  },
};

export const QUIEN: Readonly<Record<Receptor, string>> = {
  coche: 'un coche',
  camion: 'un camión',
  frigorifico: 'un camión frigorífico',
};

/** Los métodos que se pueden escribir. `pide` dice a quién se dirige el del frigorífico. */
export const METODOS = [
  'object/nombre',
  'vehiculo/tarifa',
  'vehiculo/recibo',
  'camion/tarifa',
  'frigorifico/tarifa',
  'propio/tarifa',
] as const;
export type Metodo = (typeof METODOS)[number];

export function cuerpoDe(metodo: Metodo, pide: Destino): Cuerpo {
  switch (metodo) {
    case 'object/nombre':
      return { tipo: 'da', valor: 'un objeto' };
    case 'vehiculo/tarifa':
      return { tipo: 'da', valor: 2 };
    case 'vehiculo/recibo':
      return { tipo: 'pide', mensaje: 'tarifa', a: 'self', mas: 0 };
    case 'camion/tarifa':
      return { tipo: 'da', valor: 9 };
    case 'frigorifico/tarifa':
      return { tipo: 'pide', mensaje: 'tarifa', a: pide, mas: 3 };
    case 'propio/tarifa':
      return { tipo: 'da', valor: 0 };
  }
}

export const comoTexto = (cuerpo: Cuerpo): string =>
  cuerpo.tipo === 'da'
    ? String(cuerpo.valor)
    : `${cuerpo.a} ${cuerpo.mensaje}${cuerpo.mas === 0 ? '' : ` + ${cuerpo.mas}`}`;

/** Por dónde empieza la búsqueda de un mensaje que llega de fuera. */
export const principio = (receptor: Receptor, manera: Manera): Sitio =>
  manera === 'prototipos' ? 'propio' : CLASE_DE[receptor];

/** El sitio de encima. Encima del propio objeto está lo que comparte con los de su clase. */
export const encima = (sitio: Sitio, receptor: Receptor): Sitio | null =>
  sitio === 'propio' ? CLASE_DE[receptor] : PADRE[sitio];

export function cadenaDe(receptor: Receptor, manera: Manera): readonly Sitio[] {
  const cadena: Sitio[] = [];
  let sitio: Sitio | null = principio(receptor, manera);
  while (sitio !== null) {
    cadena.push(sitio);
    sitio = encima(sitio, receptor);
  }
  return cadena;
}

export const metodoEn = (sitio: Sitio, mensaje: Mensaje, escritos: readonly Metodo[]): Metodo | null =>
  escritos.find((uno) => uno === `${sitio}/${mensaje}`) ?? null;

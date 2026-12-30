/**
 * Si quien lee ha pedido gastar menos datos o le queda poca batería. Entonces nada se prepara por si acaso: se espera a
 * que toque algo. Los navegadores que no saben decirlo cuentan como que no.
 */

/** Por debajo de esta parte de la batería, y sin estar enchufado, queda poca. */
const POCA = 0.2;

const propiedad = (de: unknown, cual: string): unknown =>
  typeof de === 'object' && de !== null ? Reflect.get(de, cual) : undefined;

async function quedaPocaBateria(): Promise<boolean> {
  const pedir = propiedad(navigator, 'getBattery');
  if (typeof pedir !== 'function') return false;
  try {
    const bateria: unknown = await Reflect.apply(pedir, navigator, []);
    const parte = propiedad(bateria, 'level');
    return propiedad(bateria, 'charging') === false && typeof parte === 'number' && parte <= POCA;
  } catch {
    // La página puede no tener permiso para preguntarlo.
    return false;
  }
}

export async function hayQueGastarPoco(): Promise<boolean> {
  return (
    propiedad(propiedad(navigator, 'connection'), 'saveData') === true ||
    matchMedia('(prefers-reduced-data: reduce)').matches ||
    (await quedaPocaBateria())
  );
}

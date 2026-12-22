import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-el-aviso-llega-antes',
  titulo: 'El aviso llega antes que el dato',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'quien-avisa',
      nombre: 'Núcleo 0',
      queEs: 'Ejecuta `x = 1`, que es el dato, y después `y = 1`, que es el aviso.',
    },
    {
      id: 'bufer',
      nombre: 'Búfer del núcleo 0',
      queEs: 'Saca cada escritura cuando su línea está lista, sin guardar el orden. En un x86 no podría.',
      termino: 'bufer-de-almacenamiento',
    },
    {
      id: 'memoria',
      nombre: 'Las cachés y la memoria',
      queEs: 'Lo que ven todos. Empieza con `x = 0` e `y = 0`.',
    },
    {
      id: 'quien-mira',
      nombre: 'Núcleo 1',
      queEs: 'Lee el aviso, `r1 = y`, y después el dato, `r2 = x`. Hace las dos lecturas por orden.',
    },
  ],
  intercambios: [
    {
      id: 'escribe-el-dato',
      de: 'quien-avisa',
      a: 'bufer',
      sale: 0,
      llega: 1,
      texto: 'x = 1',
      explicacion: 'El dato entra el primero en el búfer. Su línea está en otro núcleo y hay que pedirla.',
    },
    {
      id: 'escribe-el-aviso',
      de: 'quien-avisa',
      a: 'bufer',
      sale: 1,
      llega: 2,
      texto: 'y = 1',
      explicacion: 'El aviso entra detrás. Su línea ya la tiene el núcleo 0, con permiso para escribir.',
    },
    {
      id: 'sale-el-aviso',
      de: 'bufer',
      a: 'memoria',
      sale: 3,
      llega: 4,
      texto: 'y = 1',
      explicacion:
        'Como no necesita esperar, sale primero. La norma de RISC-V lo permite, porque son dos direcciones distintas y nada las ata.',
    },
    {
      id: 've-el-aviso',
      de: 'memoria',
      a: 'quien-mira',
      sale: 5,
      llega: 6,
      texto: 'y = 1',
      explicacion: 'El núcleo 1 ve el aviso y da por hecho que el dato está.',
    },
    {
      id: 'no-ve-el-dato',
      de: 'memoria',
      a: 'quien-mira',
      sale: 7,
      llega: 8,
      texto: 'x = 0',
      explicacion: 'Lee el dato y encuentra el valor de antes. Ha hecho todo por orden y aun así ha fallado.',
    },
    {
      id: 'sale-el-dato',
      de: 'bufer',
      a: 'memoria',
      sale: 9,
      llega: 10,
      texto: 'x = 1',
      explicacion:
        'El dato llega ahora. Con un `fence w, w` entre las dos escrituras habría llegado antes que el aviso.',
    },
  ],
  actividades: [
    {
      id: 'espera-el-dato',
      de: 'bufer',
      desde: 1,
      hasta: 9,
      texto: 'x = 1 espera su línea',
      explicacion: 'Mientras espera, las que vienen detrás pueden salir si ya tienen la suya.',
      espera: true,
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§5.1.2, p. 57' },
    { recurso: 'riscv-2026-isa-spec', lugar: '§3.1.1.3, pp. 51-52' },
  ],
};

export default secuencia;

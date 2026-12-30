import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-pesan-las-lapidas',
  titulo: 'Lo que ocupa un conjunto que no olvida nada',
  tex: 'M = A \\cdot (c + e) + B \\cdot e',
  seLee:
    'Lo que ocupa son las altas, cada una con su cosa y su etiqueta, y además una etiqueta por cada baja.',
  simbolos: [
    {
      id: 'altas',
      tex: 'A',
      nombre: 'las altas',
      seLee: 'a',
      queEs: 'Todas las que se han hecho, sigan o no en el conjunto.',
      unidad: ['alta', 'altas'],
      minimo: 1,
      maximo: 1000000,
      paso: 1,
      inicial: 10000,
      escala: 'logaritmica',
    },
    {
      id: 'bajas',
      tex: 'B',
      nombre: 'las bajas',
      seLee: 'be',
      queEs: 'Las etiquetas que se han quitado, y que se guardan para no volver a admitirlas.',
      unidad: ['baja', 'bajas'],
      minimo: 0,
      maximo: 1000000,
      paso: 1,
      inicial: 9000,
      escala: 'lineal',
    },
    {
      id: 'cosa',
      tex: 'c',
      nombre: 'una cosa',
      seLee: 'ce',
      queEs: 'Lo que ocupa cada cosa por sí sola.',
      unidad: ['byte', 'bytes'],
      minimo: 1,
      maximo: 1024,
      paso: 1,
      inicial: 8,
      escala: 'logaritmica',
    },
    {
      id: 'etiqueta',
      tex: 'e',
      nombre: 'una etiqueta',
      seLee: 'e',
      queEs: 'El número de la copia y el del alta. Aquí, cuatro bytes cada uno.',
      unidad: ['byte', 'bytes'],
      minimo: 4,
      maximo: 32,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'lo que ocupa',
    seLee: 'eme',
    unidad: ['byte', 'bytes'],
    queEs: 'En cada una de las copias.',
    escala: 'logaritmica',
  },
  calcular: ({ altas = 1, bajas = 0, cosa = 8, etiqueta = 8 }) =>
    altas * (cosa + etiqueta) + bajas * etiqueta,
  ejemplo: {
    valores: { altas: 10000, bajas: 9000, cosa: 8, etiqueta: 8 },
    desarrollo: [
      'Diez mil altas a 16 bytes son 160 000.',
      'Nueve mil bajas a 8 bytes son 72 000.',
      'En total, 232 000 bytes para mil cosas que ocupan 8000.',
    ],
  },
  limites:
    'No puede haber más bajas que altas. El número de copias no aparece, porque todas guardan lo mismo. Con un vector en lugar de las lápidas solo cuentan las altas que siguen en el conjunto, y se añaden cuatro bytes por copia.',
  cita: {
    recurso: '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
    lugar: '§3.3.5, pp. 28-29, y §4, p. 40',
  },
};

export default ecuacion;

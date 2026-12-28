import type { Lamina } from '#dominio/anatomia/lamina.ts';

const WALD = '15_pap_2007_wald_fast_sah_bvh_construction';

const lamina: Lamina = {
  id: 'lam-coste-sah',
  titulo: 'Ocho triángulos y los siete sitios por donde se pueden partir',
  pregunta: '¿Por qué no se parten cuatro y cuatro?',
  omite: [
    'Los ocho van en fila y solo se corta por un eje. Un constructor de verdad mira los tres.',
    'Se cuenta lo mismo por mirar una caja que por probar un triángulo.',
  ],
  fuentes: [{ recurso: WALD, lugar: 'p. 2' }],
  piezas: [
    {
      id: 'caja',
      padre: null,
      nombre: 'La caja de los ocho',
      categoria: 'ilustracion',
      queEs: 'Mide 23 metros de largo, uno de alto y uno de fondo.',
      porQue: 'Se sabe que el rayo la toca. Lo que se pregunta es qué hará después.',
      sinElla: 'No habría con qué comparar el área de las otras dos.',
      cifras: [{ nombre: 'Área', valor: '94 m²', categoria: 'ilustracion' }],
    },
    {
      id: 'caja/cinco',
      padre: 'caja',
      nombre: 'Cinco juntos',
      categoria: 'ilustracion',
      queEs: 'Ocupan los cinco primeros metros, uno detrás de otro.',
      porQue: 'Son la mayoría y caben en poco sitio.',
      sinElla: 'Cualquier corte daría lo mismo.',
      cifras: [{ nombre: 'Área', valor: '22 m²', categoria: 'ilustracion' }],
    },
    {
      id: 'caja/tres',
      padre: 'caja',
      nombre: 'Y tres lejos',
      categoria: 'ilustracion',
      queEs: 'Entre el metro 20 y el 23.',
      porQue: 'En medio quedan quince metros de aire, que ningún hijo debería tener dentro.',
      sinElla: 'El corte bueno sería el de en medio de los que quedan.',
      cifras: [{ nombre: 'Área', valor: '14 m²', categoria: 'ilustracion' }],
    },
    {
      id: 'cortes',
      padre: null,
      nombre: 'Los siete cortes',
      categoria: 'ilustracion',
      queEs: 'Entre cada triángulo y el siguiente hay uno.',
      porQue: 'Con los centros ordenados, cortar en otro sitio no cambia el reparto.',
      sinElla: 'Se partiría a ciegas, por la mitad.',
    },
    {
      id: 'cortes/cuatro',
      padre: 'cortes',
      nombre: 'Cuatro y cuatro',
      categoria: 'ilustracion',
      queEs: 'El segundo hijo mide 19 metros y casi todo es aire.',
      porQue:
        'Más de cuatro de cada cinco rayos que tocan la caja grande tocan también la suya, y prueban cuatro.',
      sinElla: 'No se vería lo que cuesta un reparto justo.',
      cifras: [{ nombre: 'Coste', valor: '5,1', categoria: 'ilustracion' }],
    },
    {
      id: 'cortes/cinco',
      padre: 'cortes',
      nombre: 'Cinco y tres',
      categoria: 'ilustracion',
      queEs: 'El aire se queda fuera de las dos cajas.',
      porQue: 'La suma de las dos áreas es la más pequeña de todas.',
      sinElla: 'El mejor de los que quedan costaría casi el doble.',
      cifras: [{ nombre: 'Coste', valor: '2,6', categoria: 'ilustracion' }],
    },
    {
      id: 'sin-partir',
      padre: null,
      nombre: 'No partir',
      categoria: 'ilustracion',
      queEs: 'Dejar una hoja con los ocho.',
      porQue: 'Si ningún corte saliera por menos, sería lo mejor.',
      sinElla: 'Se seguiría partiendo hasta tener un triángulo en cada hoja, también cuando no conviene.',
      cifras: [{ nombre: 'Coste', valor: '8', categoria: 'ilustracion' }],
    },
  ],
  relaciones: [
    {
      tipo: 'compite',
      desde: 'cortes/cuatro',
      hacia: 'cortes/cinco',
      explicacion: 'Mover un solo triángulo de lado cambia el coste a la mitad.',
    },
    {
      tipo: 'compite',
      desde: 'sin-partir',
      hacia: 'cortes',
      explicacion: 'El corte elegido tiene que ganarle también a esto.',
    },
    {
      tipo: 'alimenta',
      desde: 'caja',
      hacia: 'cortes',
      explicacion: 'Su área divide a las otras. Así salen probabilidades.',
    },
    {
      tipo: 'alimenta',
      desde: 'caja/cinco',
      hacia: 'cortes/cinco',
      explicacion: 'Un 23 % de los rayos la toca, y esos prueban cinco.',
    },
    {
      tipo: 'alimenta',
      desde: 'caja/tres',
      hacia: 'cortes/cinco',
      explicacion: 'Un 15 % la toca, y esos prueban tres.',
    },
  ],
  recorridos: [
    {
      id: 'probar-dos',
      titulo: 'Dos cortes, y no partir',
      pasos: [
        { pieza: 'caja', texto: 'Un rayo ha tocado la caja grande.' },
        { pieza: 'sin-partir', texto: 'Sin partir, prueba los ocho.' },
        {
          pieza: 'cortes/cuatro',
          texto: 'Con cuatro a cada lado, el hijo de la derecha lo tocan casi todos.',
        },
        {
          pieza: 'cortes/cinco',
          texto:
            'Se corta por el hueco. A un hijo le llega uno de cada cuatro rayos, y al otro uno de cada siete.',
        },
        { pieza: 'caja/cinco', texto: 'Aquí se vuelve a preguntar lo mismo con cinco.' },
      ],
    },
  ],
};

export default lamina;

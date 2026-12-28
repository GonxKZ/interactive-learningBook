import type { Lamina } from '#dominio/anatomia/lamina.ts';

const ka = (lugar: string) => ({ recurso: '15_pap_1986_kajiya_the_rendering_equation_siggraph', lugar });
const lo = (lugar: string) => ({ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar });
const ue = (lugar: string) => ({ recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph', lugar });

const lamina: Lamina = {
  id: 'lam-reflexion-en-una-superficie',
  titulo: 'Lo que pasa con la luz en un punto',
  pregunta: '¿Qué dibujo le corresponde a cada término de la ecuación?',
  omite: [
    'La luz que entra por un punto y sale por otro, que en la piel y en la cera se nota.',
    'Los colores. La cuenta se hace tres veces, una para el rojo, otra para el verde y otra para el azul.',
    'Las ondas. No hay arcoíris en las pompas de jabón.',
  ],
  fuentes: [ka('p. 143'), lo('cap. 43, pp. 379-386')],
  piezas: [
    {
      id: 'punto',
      padre: null,
      nombre: 'El punto',
      categoria: 'ilustracion',
      queEs:
        'Un trozo de superficie tan pequeño que se puede tomar por plano. Es lo que cae en el centro de un píxel.',
      porQue: 'La cuenta se hace una vez en cada fragmento, y en cada uno es otra.',
      sinElla: 'No habría nada que colorear.',
      cita: lo('cap. 43, p. 384'),
    },
    {
      id: 'normal',
      padre: 'punto',
      nombre: 'La normal',
      categoria: 'ilustracion',
      queEs: 'La flecha que sale perpendicular. Mide 1.',
      porQue: 'Contra ella se miden los ángulos de todo lo demás.',
      sinElla: 'No se sabría si la luz llega de frente o de lado.',
    },
    {
      id: 'espejitos',
      padre: 'punto',
      nombre: 'Los espejitos',
      categoria: 'ilustracion',
      queEs:
        'La superficie vista muy de cerca, si estuviera hecha de espejos pequeños. Cada uno mira a un lado.',
      porQue: 'Con más rugosidad se desordenan, y el brillo se hace ancho.',
      sinElla: 'Una mesa mate y un espejo serían iguales.',
      termino: 'microfaceta',
      cita: lo('cap. 43, pp. 379 y 380'),
    },
    {
      id: 'entra',
      padre: null,
      nombre: 'La luz que llega',
      categoria: 'ilustracion',
      queEs:
        'Una parte de la que hay en la habitación, la que viene por esta dirección. Es la L sub i de la ecuación.',
      porQue: 'Hay que sumar la de todas las direcciones de la media esfera.',
      sinElla: 'Solo se vería lo que tiene luz propia.',
      termino: 'radiancia',
      cita: ka('p. 143'),
    },
    {
      id: 'coseno',
      padre: 'entra',
      nombre: 'El coseno',
      categoria: 'ilustracion',
      queEs:
        'Lo de frente que llega. El mismo haz, inclinado, moja más superficie, y a cada trozo le toca menos.',
      porQue: 'Da volumen a las cosas redondas.',
      sinElla: 'Una bola se vería como un disco liso.',
      cita: lo('cap. 43, p. 384'),
    },
    {
      id: 'sale',
      padre: null,
      nombre: 'La luz que sale',
      categoria: 'ilustracion',
      queEs: 'Lo que va hacia los ojos. Es la L sub o, el resultado.',
      porQue: 'Es lo que hay que escribir en el píxel.',
      sinElla: 'No se vería nada.',
      cita: ka('p. 143'),
    },
    {
      id: 'mate',
      padre: 'sale',
      nombre: 'La parte mate',
      categoria: 'implementacion',
      queEs:
        'Luz que ha entrado, ha chocado con los colorantes y ha salido por cualquier lado, con el color del material.',
      porQue: 'Se ve igual desde todas partes.',
      sinElla: 'Un plástico rojo no sería rojo.',
      cita: ue('p. 2, ecuación 1'),
      casos: [
        {
          cuando: 'Es un metal',
          pasa: 'No hay. Lo que entra en un metal se queda dentro.',
          cita: lo('cap. 43, p. 381'),
        },
      ],
    },
    {
      id: 'brillo',
      padre: 'sale',
      nombre: 'El brillo',
      categoria: 'implementacion',
      queEs:
        'Luz que ha rebotado en la superficie sin entrar. Se junta alrededor de la dirección del espejo.',
      porQue: 'Es lo que se mueve al mover la cabeza.',
      sinElla: 'Todo parecería de tiza.',
      termino: 'brdf',
      cita: ue('p. 3, ecuación 2'),
    },
    {
      id: 'fresnel',
      padre: 'brillo',
      nombre: 'Lo que rebota',
      categoria: 'implementacion',
      queEs: 'Un 4 % de frente y casi todo rozando, en lo que no es metal.',
      porQue: 'Un suelo de madera se vuelve espejo si se mira desde muy abajo.',
      sinElla: 'El borde de las cosas brillaría lo mismo que el centro.',
      cita: ue('p. 3, ecuación 5'),
      cifras: [{ nombre: 'De frente, en lo que no es metal', valor: '0,04', categoria: 'implementacion' }],
    },
    {
      id: 'emite',
      padre: 'sale',
      nombre: 'La luz propia',
      categoria: 'ilustracion',
      queEs: 'La que da el punto aunque no le llegue ninguna. Casi siempre es cero.',
      porQue: 'Una pantalla o una brasa se ven a oscuras.',
      sinElla: 'Las lámparas saldrían negras.',
      cita: ka('p. 143'),
    },
    {
      id: 'rebotes',
      padre: null,
      nombre: 'El resto de la escena',
      categoria: 'ilustracion',
      queEs:
        'La luz que llega ha salido de otro punto, y para saber cuánta hay que hacer allí la misma cuenta.',
      porQue: 'Por eso un suelo rojo tiñe la pared de al lado.',
      sinElla: 'Todo lo que no ve a la lámpara estaría negro.',
      cita: ka('p. 143, § 1'),
      casos: [
        {
          cuando: 'Se hace en un juego',
          pasa: 'Se corta después de la primera vuelta, y lo demás se pone de otra manera, con una imagen del entorno o con luz calculada antes.',
        },
      ],
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'entra',
      hacia: 'punto',
      explicacion: 'Desde cada dirección de la media esfera.',
    },
    { tipo: 'controla', desde: 'normal', hacia: 'coseno', explicacion: 'El ángulo se mide desde ella.' },
    { tipo: 'controla', desde: 'coseno', hacia: 'entra', explicacion: 'Multiplica a lo que llega.' },
    {
      tipo: 'transforma',
      desde: 'espejitos',
      hacia: 'brillo',
      explicacion: 'Los que miran a medio camino entre la luz y los ojos.',
    },
    { tipo: 'controla', desde: 'fresnel', hacia: 'brillo', explicacion: 'Decide qué parte no entra.' },
    {
      tipo: 'controla',
      desde: 'fresnel',
      hacia: 'mate',
      explicacion: 'Lo que ha rebotado ya no puede teñirse.',
    },
    { tipo: 'alimenta', desde: 'mate', hacia: 'sale', explicacion: 'Sumando.' },
    { tipo: 'alimenta', desde: 'brillo', hacia: 'sale', explicacion: 'Sumando.' },
    { tipo: 'alimenta', desde: 'emite', hacia: 'sale', explicacion: 'Sumando.' },
    {
      tipo: 'alimenta',
      desde: 'rebotes',
      hacia: 'entra',
      explicacion: 'Lo que sale de otro punto es lo que llega a este.',
    },
  ],
  recorridos: [
    {
      id: 'un-plastico-rojo',
      titulo: 'Un plástico rojo con una lámpara blanca',
      pasos: [
        { pieza: 'entra', texto: 'Llega luz blanca.' },
        { pieza: 'coseno', texto: 'Se cuenta solo la parte que llega de frente.' },
        { pieza: 'fresnel', texto: 'Un 4 % rebota sin entrar.' },
        { pieza: 'brillo', texto: 'Es una mancha blanca, del color de la lámpara.' },
        { pieza: 'mate', texto: 'El resto entra. Lo verde y lo azul se quedan, y sale lo rojo.' },
        { pieza: 'sale', texto: 'La suma de los dos.' },
      ],
    },
    {
      id: 'un-metal',
      titulo: 'Un trozo de oro',
      pasos: [
        { pieza: 'entra', texto: 'La misma luz blanca.' },
        { pieza: 'fresnel', texto: 'De frente rebota ya casi todo, y más el rojo y el verde que el azul.' },
        { pieza: 'brillo', texto: 'El brillo tiene color.' },
        { pieza: 'mate', texto: 'No hay. Lo que entra no vuelve a salir.' },
      ],
    },
  ],
};

export default lamina;

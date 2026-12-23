import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `vec3 una(vec3 p, vec3 n, vec3 color, float rugosidad, vec4 luz) {
    vec3 hasta = luz.xyz - p, v = normalize(-p);
    vec3 l = normalize(hasta), h = normalize(l + v);
    float nl = max(dot(n, l), 0.0), nv = max(dot(n, v), 0.001);
    float nh = max(dot(n, h), 0.0), vh = max(dot(v, h), 0.0);
    float a = rugosidad * rugosidad, d = nh * nh * (a * a - 1.0) + 1.0;
    float D = a * a / (3.14159 * d * d);
    float G = 1.0 / ((nl + sqrt(a * a + (1.0 - a * a) * nl * nl)) *
                     (nv + sqrt(a * a + (1.0 - a * a) * nv * nv)));
    float F = 0.04 + 0.96 * pow(1.0 - vh, 5.0);
    vec3 sale = (1.0 - F) * color / 3.14159 + D * G * F;
    return sale * luz.w / dot(hasta, hasta) * nl;
}
`;

const diseccion: Diseccion = {
  id: 'dis-luz-de-una-lampara',
  titulo: 'Lo que da una lámpara a un punto',
  pregunta: '¿Qué parte de la fórmula hace cada cosa que se ve?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Calcula las flechas a la lámpara y a los ojos, y la que queda en medio. Cuenta cuántos espejitos miran hacia ella, cuántos se ven y cuánto refleja cada uno. Suma la parte mate, y multiplica por lo que llega de la lámpara y por el coseno.',
  tramos: {
    direcciones: [{ linea: 2, columna: 5, lineaFinal: 3, columnaFinal: 53 }],
    'direcciones/mitad': [{ linea: 3, columna: 32, lineaFinal: 3, columnaFinal: 52 }],
    cosenos: [{ linea: 4, columna: 5, lineaFinal: 5, columnaFinal: 62 }],
    'cosenos/luz': [{ linea: 4, columna: 11, lineaFinal: 4, columnaFinal: 35 }],
    espejos: [{ linea: 6, columna: 5, lineaFinal: 7, columnaFinal: 41 }],
    vistos: [{ linea: 8, columna: 5, lineaFinal: 9, columnaFinal: 68 }],
    fresnel: [{ linea: 10, columna: 5, lineaFinal: 10, columnaFinal: 48 }],
    sale: [{ linea: 11, columna: 5, lineaFinal: 11, columnaFinal: 57 }],
    'sale/mate': [{ linea: 11, columna: 17, lineaFinal: 11, columnaFinal: 44 }],
    'sale/brillo': [{ linea: 11, columna: 47, lineaFinal: 11, columnaFinal: 56 }],
    llega: [{ linea: 12, columna: 5, lineaFinal: 12, columnaFinal: 50 }],
    'llega/lejos': [{ linea: 12, columna: 19, lineaFinal: 12, columnaFinal: 44 }],
    'llega/coseno': [{ linea: 12, columna: 45, lineaFinal: 12, columnaFinal: 49 }],
  },
  piezas: [
    {
      id: 'direcciones',
      padre: null,
      nombre: 'Hacia dónde',
      categoria: 'ilustracion',
      queEs:
        'Cuatro flechas que salen del punto. `hasta` va a la lámpara con su distancia, `l` es la misma sin ella, `v` va a los ojos y `h` está en medio de las dos.',
      porQue: 'La cámara está en el origen, así que ir hacia los ojos es ir hacia `-p`.',
      sinElla: 'No se sabría por dónde llega la luz ni por dónde sale.',
    },
    {
      id: 'direcciones/mitad',
      padre: 'direcciones',
      nombre: 'La flecha de en medio',
      categoria: 'implementacion',
      queEs: 'La suma de las otras dos, recortada para que mida 1.',
      porQue: 'Un espejo manda la luz de `l` a `v` si está mirando justo hacia aquí.',
      sinElla: 'No se sabría qué espejitos cuentan.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43, p. 380' },
    },
    {
      id: 'cosenos',
      padre: null,
      nombre: 'Cuatro cosenos',
      categoria: 'ilustracion',
      queEs: 'El producto escalar de dos flechas que miden 1 es el coseno del ángulo que forman.',
      porQue: 'Todo lo que viene después depende de ángulos y no de flechas.',
      sinElla: 'Habría que hacer los mismos productos varias veces.',
    },
    {
      id: 'cosenos/luz',
      padre: 'cosenos',
      nombre: 'Cuánto de frente llega la luz',
      categoria: 'implementacion',
      queEs: 'Vale 1 si la lámpara está justo encima de la superficie, y 0 si está de canto.',
      porQue:
        'El máximo con 0 deja a oscuras lo que está de espaldas. Un coseno negativo quitaría luz en lugar de no ponerla.',
      sinElla: 'Las caras de atrás restarían luz de otras lámparas.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43, p. 384' },
    },
    {
      id: 'espejos',
      padre: null,
      nombre: 'Cuántos espejitos miran a `h`',
      categoria: 'implementacion',
      queEs:
        'La función GGX. Con poca rugosidad casi todos miran a la normal, y el número es enorme en un sitio muy pequeño.',
      porQue:
        'Es la que da forma al brillo. La rugosidad entra al cuadrado, para que el cambio de 0 a 1 se vea parejo.',
      sinElla: 'Todas las superficies brillarían igual, con más o menos color.',
      casos: [
        {
          cuando: 'La rugosidad es 0',
          pasa: 'La función divide 0 entre 0 en el centro. Por eso los motores no la dejan bajar del todo.',
        },
      ],
      cita: { recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph', lugar: 'p. 3, ecuación 3' },
    },
    {
      id: 'vistos',
      padre: null,
      nombre: 'Cuántos no se tapan',
      categoria: 'implementacion',
      queEs:
        'Qué parte de esos espejitos se ve desde la luz y desde los ojos a la vez. Ya lleva dividido el 4 · `nl` · `nv` de la fórmula, que se va con los dos del numerador.',
      porQue:
        'En una superficie rugosa, unos espejitos hacen sombra a otros. Unreal usa una fórmula parecida que se ahorra la raíz.',
      sinElla: 'Los bordes de las bolas rugosas brillarían demasiado.',
      cita: {
        recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph',
        lugar: 'p. 3, ecuación 2 y «Specular G»',
      },
    },
    {
      id: 'fresnel',
      padre: null,
      nombre: 'Qué parte rebota',
      categoria: 'implementacion',
      queEs: 'La aproximación de Schlick. De frente rebota un 4 %, y rozando rebota todo.',
      porQue: 'El 0,04 es lo que reflejan de frente casi todas las cosas que no son metal.',
      sinElla: 'El suelo mojado no se vería brillante a lo lejos.',
      cita: {
        recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph',
        lugar: 'p. 6, «Environment BRDF»',
      },
    },
    {
      id: 'sale',
      padre: null,
      nombre: 'Lo que hace el material',
      categoria: 'implementacion',
      queEs: 'La BRDF entera. Una parte mate y otra de brillo.',
      porQue: 'Es lo único que cambia de una superficie a otra.',
      sinElla: 'Todo sería del mismo material.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43, p. 386' },
    },
    {
      id: 'sale/mate',
      padre: 'sale',
      nombre: 'La parte mate',
      categoria: 'implementacion',
      queEs: 'La luz que ha entrado en el material y ha vuelto a salir por cualquier lado, con su color.',
      porQue:
        'El `1.0 - F` quita lo que ya ha rebotado. El pi reparte lo que queda entre todas las direcciones.',
      sinElla: 'Quedaría solo el brillo, como en un metal negro.',
      casos: [
        { cuando: 'No se divide entre pi', pasa: 'La pared saca tres veces más luz de la que le llega.' },
      ],
      cita: { recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph', lugar: 'p. 2, ecuación 1' },
    },
    {
      id: 'sale/brillo',
      padre: 'sale',
      nombre: 'El brillo',
      categoria: 'implementacion',
      queEs: 'Los espejitos que miran bien, los que se ven y lo que refleja cada uno.',
      porQue: 'Sale del color de la lámpara y no del de la superficie, porque no ha entrado en ella.',
      sinElla: 'La bola parecería de tiza.',
      cita: { recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph', lugar: 'p. 3, ecuación 2' },
    },
    {
      id: 'llega',
      padre: null,
      nombre: 'La luz de la lámpara',
      categoria: 'ilustracion',
      queEs: 'Lo que manda el material, por lo que llega.',
      porQue: 'Con varias lámparas se llama a la función una vez por cada una y se suma.',
      sinElla: 'La superficie no sabría que hay una lámpara.',
    },
    {
      id: 'llega/lejos',
      padre: 'llega',
      nombre: 'Con la distancia al cuadrado',
      categoria: 'implementacion',
      queEs:
        'La potencia de la lámpara entre la distancia al cuadrado. `dot(hasta, hasta)` ya es el cuadrado, y se ahorra la raíz.',
      porQue: 'La misma luz se reparte por una esfera cada vez más grande.',
      sinElla: 'Una bombilla alumbraría igual a un metro que a cien.',
      casos: [
        {
          cuando: 'El punto está pegado a la lámpara',
          pasa: 'Se divide entre casi 0. Las lámparas de verdad tienen tamaño, y los motores ponen una distancia mínima.',
        },
      ],
      cita: {
        recurso: '15_pap_2014_lagarde_de_rousiers_moving_frostbite_to_pbr_v3',
        lugar: '§ 4.4, ecuación 13',
      },
    },
    {
      id: 'llega/coseno',
      padre: 'llega',
      nombre: 'El coseno de la ecuación',
      categoria: 'implementacion',
      queEs: 'La luz que llega inclinada se reparte por más superficie.',
      porQue: 'Es lo que da volumen a una bola.',
      sinElla: 'La bola parecería un disco pegado al papel.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43, p. 384' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'direcciones',
      hacia: 'cosenos',
      explicacion: 'De las flechas salen los ángulos.',
    },
    {
      tipo: 'alimenta',
      desde: 'cosenos',
      hacia: 'espejos',
      explicacion: 'El ángulo entre la normal y la flecha de en medio.',
    },
    {
      tipo: 'alimenta',
      desde: 'cosenos',
      hacia: 'vistos',
      explicacion: 'Los ángulos con los que llega y sale la luz.',
    },
    {
      tipo: 'alimenta',
      desde: 'cosenos',
      hacia: 'fresnel',
      explicacion: 'El ángulo entre los ojos y el espejito.',
    },
    { tipo: 'alimenta', desde: 'espejos', hacia: 'sale/brillo', explicacion: 'El primer factor.' },
    { tipo: 'alimenta', desde: 'vistos', hacia: 'sale/brillo', explicacion: 'El segundo.' },
    { tipo: 'alimenta', desde: 'fresnel', hacia: 'sale/brillo', explicacion: 'El tercero.' },
    { tipo: 'controla', desde: 'fresnel', hacia: 'sale/mate', explicacion: 'Lo que rebota ya no entra.' },
    {
      tipo: 'necesita',
      desde: 'direcciones/mitad',
      hacia: 'espejos',
      explicacion: 'Dice hacia dónde tienen que mirar.',
    },
    {
      tipo: 'alimenta',
      desde: 'sale',
      hacia: 'llega',
      explicacion: 'Lo que hace el material con cada trozo de luz.',
    },
    {
      tipo: 'equivale',
      desde: 'cosenos/luz',
      hacia: 'llega/coseno',
      explicacion: 'Es el mismo número, calculado arriba.',
    },
    {
      tipo: 'precede',
      desde: 'llega/lejos',
      hacia: 'llega/coseno',
      explicacion: 'Primero cuánta llega, y después cuánto de frente.',
    },
  ],
  recorridos: [
    {
      id: 'el-brillo',
      titulo: 'De dónde sale el brillo',
      pasos: [
        { pieza: 'direcciones/mitad', texto: 'Hacia dónde tendría que mirar un espejo.' },
        { pieza: 'espejos', texto: 'Cuántos hay que miran hacia ahí.' },
        { pieza: 'vistos', texto: 'Cuántos de esos no están tapados.' },
        { pieza: 'fresnel', texto: 'Qué parte de la luz refleja cada uno.' },
        { pieza: 'sale/brillo', texto: 'Los tres multiplicados.' },
      ],
    },
    {
      id: 'la-parte-mate',
      titulo: 'De dónde sale el color',
      pasos: [
        { pieza: 'fresnel', texto: 'Lo que rebota no entra.' },
        { pieza: 'sale/mate', texto: 'Lo que entra sale con el color del material, repartido.' },
        { pieza: 'llega/lejos', texto: 'Por la luz que llega.' },
        { pieza: 'llega/coseno', texto: 'Y por cuánto llega de frente.' },
      ],
    },
  ],
  fuentes: [
    { recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph', lugar: 'pp. 2 y 3' },
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43' },
  ],
};

export default diseccion;

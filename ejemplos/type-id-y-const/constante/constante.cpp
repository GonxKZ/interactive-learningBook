int leer();

const int lados = 6;
const int elegido = leer();
const double mitad = 0.5;
constexpr double tercio = 1.0 / 3;

static_assert(lados == 6);
static_assert(tercio < 1);
static_assert(mitad < 1);
static_assert(elegido < 7);

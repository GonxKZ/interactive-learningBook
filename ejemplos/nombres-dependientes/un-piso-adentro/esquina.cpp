// El tipo está un espacio más adentro que la función que lo espera.
#include <cstdio>

namespace geo {
#ifdef EN_LINEA
inline namespace detalle {
#else
namespace detalle {
#endif
struct Esquina {};
}

void avisar(detalle::Esquina) { std::puts("geo::avisar(Esquina)"); }
}

int main() { avisar(geo::detalle::Esquina{}); }

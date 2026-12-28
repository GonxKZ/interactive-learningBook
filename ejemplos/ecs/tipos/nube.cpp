// La biblioteca. Pone veneno en la columna del veneno.
#ifdef POR_NOMBRE
#include "nombre.hpp"
#else
#include "contador.hpp"
#endif
#include "mundo.hpp"

// region: nube
[[gnu::visibility("default")]] void envenena(Mundo& mundo) {
    mundo.columna[numero<Veneno>()] = 3;
}
// endregion

// El programa. Un duende con 20 de vida entra en la nube.
#include <print>
#ifdef POR_NOMBRE
#include "nombre.hpp"
#else
#include "contador.hpp"
#endif
#include "mundo.hpp"

void envenena(Mundo& mundo);  // está en la biblioteca

int main() {
    // region: juego
    Mundo mundo;
    mundo.columna[numero<Vida>()] = 20;
    envenena(mundo);
    std::println("vida {}, veneno {}", mundo.columna[numero<Vida>()],
                 mundo.columna[numero<Veneno>()]);
    // endregion
}

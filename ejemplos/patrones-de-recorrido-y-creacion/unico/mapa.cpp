#include <cstdio>
#include "registro.hpp"

// region: mapa
struct Mapa {
    int numero = el_registro().apunta();
};
Mapa mapa;  // se construye antes de main
// endregion

int main() {
    std::printf("el mapa tiene el número %d y el siguiente será el %d\n",
                mapa.numero, el_registro().apunta());
}

#include "trabajos.hpp"

int main() {
    Sistema s{1, 4};
    s.correr([&] {
        // region: despues
        Contador c;
        int enemigos = 0;  // no se lee hasta después de esperar
        s.lanzar({{[&] {
            std::println("  lee del disco el nivel siguiente");
            enemigos = 42;
        }}}, c, baja);
        std::println("ha lanzado la carga y sigue con lo suyo");
        s.esperar(c);
        std::println("la recoge, hay {} enemigos", enemigos);
        // endregion
    });
}

#include <cstdio>
#include <memory>
#include <unordered_map>

#include "suiza.hpp"

int main() {
    // region: guardar
    Suiza<> plana(16);
    std::unordered_map<u64, u64> nodos;
    plana.poner({7, 49});
    nodos[7] = 49;

    const Par* en_la_plana = plana.buscar(7);
    const u64* en_los_nodos = &nodos[7];

    for (u64 k = 100; k < 200; ++k) {
        plana.poner({k, k * k});
        nodos[k] = k * k;
    }
    // endregion

    std::printf("tabla plana: el 49 %s\n", plana.buscar(7) == en_la_plana ? "sigue en su sitio" : "se ha mudado");
    std::printf("tabla con nodos: el 49 %s\n", &nodos[7] == en_los_nodos ? "sigue en su sitio" : "se ha mudado");
}

// En qué conjuntos de la L1 y de la L2 caen los nodos por los que más
// se pasa, los de los diez pisos de arriba de un árbol de 22.
#include "orden.hpp"
#include <print>
#include <set>

int main() {
    std::println("los 1023 nodos de los diez pisos de arriba");
    std::println("{:28}L1 (de 64)  L2 (de 2048)", "");
    for (std::string_view como : {"pisos", "emde", "claves", "azar"}) {
        auto orden = orden_de(como, 22);
        std::set<long> lineas, en_l1, en_l2;
        for (long casilla = 0; casilla < long(orden.size()); casilla++) {
            if (orden[casilla] >= 1024) continue;
            long linea = casilla * long(sizeof(Nodo)) / 64;
            lineas.insert(linea);
            en_l1.insert(linea % 64);
            en_l2.insert(linea % 2048);
        }
        std::println("{:8} {:4} líneas en {:11} {:13}", como,
                     lineas.size(), en_l1.size(), en_l2.size());
    }
}

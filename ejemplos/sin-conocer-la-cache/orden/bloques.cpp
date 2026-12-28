// Cuántos bloques distintos toca una búsqueda, según lo que mida el
// bloque. Es la media de las que llegan hasta una hoja.
#include "orden.hpp"
#include <array>
#include <print>
#include <set>

int main() {
    constexpr int alto = 20;
    constexpr std::array ordenes{"pisos", "emde", "claves", "azar"};
    std::println("  bloque  por pisos  van Emde Boas  por claves   azar");
    std::array<Arbol, 4> arboles;
    for (int i = 0; i < 4; i++) arboles[i] = planta(ordenes[i], alto);
    for (int bytes : {64, 256, 1024, 4096, 65536}) {
        std::array<double, 4> media{};
        for (int i = 0; i < 4; i++) {
            const auto& [nodos, raiz] = arboles[i];
            std::mt19937 azar{7};
            long suma = 0;
            for (int vez = 0; vez < 20000; vez++) {
                int clave = 2 * int(azar() % (1u << alto)); // no está
                std::set<long> bloques;
                for (int donde = raiz; donde >= 0;) {
                    long byte = long(donde) * long(sizeof(Nodo));
                    bloques.insert(byte / bytes);
                    bloques.insert((byte + 11) / bytes); // si lo cruza
                    donde = nodos[donde].hijos[clave > nodos[donde].clave];
                }
                suma += long(bloques.size());
            }
            media[i] = double(suma) / 20000;
        }
        std::println("{:8} {:10.1f} {:14.1f} {:11.1f} {:6.1f}", bytes,
                     media[0], media[1], media[2], media[3]);
    }
}

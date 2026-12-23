// Por cuántos árboles se pasa para encontrar el siguiente de un
// número, según los bits que tenga, y si dice lo mismo que `std::set`.
#include "emde.hpp"
#include <algorithm>
#include <bit>
#include <print>
#include <random>
#include <set>

int main() {
    std::println("bits  claves  como mucho   media  dicotómica");
    for (int bits : {8, 16, 32, 64}) {
        std::mt19937_64 azar{2026};
        Emde arbol{bits};
        std::set<Numero> bien;
        int cuantas = bits == 8 ? 100 : 20000;
        for (int i = 0; i < cuantas; i++) {
            Numero x = azar() >> (64 - bits);
            arbol.mete(x);
            bien.insert(x);
        }
        long peor = 0, suma = 0;
        for (int i = 0; i < 50000; i++) {
            Numero x = azar() >> (64 - bits);
            pasos = 0;
            Numero sale = arbol.siguiente(x);
            auto toca = bien.upper_bound(x);
            if (sale != (toca == bien.end() ? NINGUNO : *toca)) return 1;
            peor = std::max(peor, pasos);
            suma += pasos;
        }
        int mirar = std::bit_width(bien.size());
        std::println("{:4} {:7} {:11} {:7.1f} {:11}", bits, bien.size(),
                     peor, double(suma) / 50000, mirar);
    }
}

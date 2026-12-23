// Sacar un número de un árbol de van Emde Boas, comprobado con
// `std::set` y doscientas mil operaciones al azar.
#include "emde.hpp"
#include <print>
#include <random>
#include <set>

// region: saca
void saca(Emde& arbol, Numero x) {
    if (arbol.menor == arbol.mayor) { // era el único
        arbol.menor = arbol.mayor = NINGUNO;
        return;
    }
    if (arbol.bits == 1) { // quedaban el 0 y el 1
        arbol.menor = arbol.mayor = 1 - x;
        return;
    }
    if (x == arbol.menor) {
        // Sube el primero de los que quedan, y se quita de su grupo.
        Numero g = arbol.resumen->menor;
        x = g << arbol.bajos() | arbol.grupos.at(g).menor;
        arbol.menor = x;
    }
    Numero g = arbol.grupo(x);
    Emde& suyo = arbol.grupos.at(g);
    saca(suyo, arbol.dentro(x));
    if (suyo.menor == NINGUNO) { // se ha quedado vacío
        arbol.grupos.erase(g);
        saca(*arbol.resumen, g);
    }
    if (x == arbol.mayor) {
        Numero ultimo = arbol.resumen->mayor;
        arbol.mayor = ultimo == NINGUNO
                          ? arbol.menor
                          : ultimo << arbol.bajos() |
                                arbol.grupos.at(ultimo).mayor;
    }
}
// endregion

int main() {
    std::mt19937 azar{2026};
    Emde arbol{16};
    std::set<Numero> bien;
    for (int i = 0; i < 200'000; i++) {
        Numero x = azar() >> 16;
        if (bien.contains(x)) {
            saca(arbol, x);
            bien.erase(x);
        } else {
            arbol.mete(x);
            bien.insert(x);
        }
        Numero y = azar() >> 16, sale = arbol.siguiente(y);
        auto toca = bien.upper_bound(y);
        if (sale != (toca == bien.end() ? NINGUNO : *toca)) {
            std::println("distinto en la operación {}", i);
            return 1;
        }
    }
    std::println("iguales, y al final quedan {}", bien.size());
}

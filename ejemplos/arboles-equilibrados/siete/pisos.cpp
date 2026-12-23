#include <cstdio>

#include "arboles.hpp"

// region: pisos
// Claves de menor a mayor. Escribe con cuántas aparece cada piso.
template <class Arbol>
void pisos(const char* nombre) {
    std::printf("%-10s", nombre);
    Arbol t;
    std::size_t altura = 0;
    for (Clave k = 1; k <= 130; ++k) {
        t.insertar(k);
        if (medir(t.raiz).altura == altura) continue;
        altura = medir(t.raiz).altura;
        std::printf(" %4lu", k);
    }
    std::puts("");
}
// endregion

int main() {
    std::puts("piso         1    2    3    4    5    6    7    8    9   10   11   12");
    pisos<Rojinegro>("rojinegro");
    pisos<Avl>("AVL");
}

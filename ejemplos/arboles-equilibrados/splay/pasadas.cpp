#include <cstdio>

#include "splay.hpp"

// region: pasadas
// Las claves entran en orden y después se piden, también en orden, tres veces seguidas.
void pasadas(const char* nombre, bool de_dos_en_dos) {
    const Clave n = 10'000;
    Splay t;
    t.de_dos_en_dos = de_dos_en_dos;
    for (Clave k = 1; k <= n; ++k) t.insertar(k);
    std::printf("%-16s", nombre);
    for (int pasada = 0; pasada < 3; ++pasada) {
        t.giros = 0;
        for (Clave k = 1; k <= n; ++k) t.buscar(k);
        std::printf(" %10.1f", double(t.giros) / double(n));
    }
    std::puts("");
}
// endregion

int main() {
    std::puts("giros por búsqueda, con 10000 claves en orden");
    std::puts("                  pasada 1   pasada 2   pasada 3");
    pasadas("de uno en uno", false);
    pasadas("de dos en dos", true);

    std::puts("\nla clave 1 está en el fondo. Se busca, y se vuelve a mirar el árbol");
    for (bool dos : {false, true}) {
        Splay t;
        t.de_dos_en_dos = dos;
        for (Clave k = 1; k <= 1000; ++k) t.insertar(k);
        const auto antes = medir(t.raiz).altura;
        t.buscar(1);
        std::printf("%s   altura %4zu, y después %4zu\n", dos ? "de dos en dos" : "de uno en uno", antes, medir(t.raiz).altura);
    }
}

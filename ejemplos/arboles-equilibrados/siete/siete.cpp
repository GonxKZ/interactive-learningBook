#include <cstdio>
#include <initializer_list>

#include "arboles.hpp"

// region: escribir
// Cada nodo entre paréntesis, con lo que cuelga a su izquierda y a su derecha.
void escribir(const Nodo* n) {
    std::printf("(");
    if (n->izq != nullptr) escribir(n->izq), std::printf(" ");
    std::printf("%lu", n->clave);
    if (n->der != nullptr) std::printf(" "), escribir(n->der);
    std::printf(")");
}
// endregion

template <class Arbol>
void probar(const char* nombre, std::initializer_list<Clave> claves) {
    std::printf("%s\n", nombre);
    Arbol t;
    for (Clave k : claves) {
        const long antes = t.giros;
        t.insertar(k);
        std::printf("  con el %lu, %ld giros  ", k, t.giros - antes);
        escribir(t.raiz);
        std::puts("");
    }
    std::printf("  en total %ld giros, y %zu pisos\n", t.giros, medir(t.raiz).altura);
}

int main() {
    probar<Avl>("AVL", {1, 2, 3, 4, 5, 6, 7});
    probar<Llrb>("LLRB", {1, 2, 3, 4, 5, 6, 7});
    probar<Rojinegro>("rojinegro", {1, 2, 3, 4, 5, 6, 7});
    probar<Rojinegro>("rojinegro, en otro orden", {4, 2, 6, 1, 3, 5, 7});
}

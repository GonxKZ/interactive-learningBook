#include <cstdio>
#include <cstring>
#include <string>
#include <vector>

#include "arboles.hpp"

// region: juntar
// Un negro y los rojos que cuelgan de él son un solo nodo de una, dos o tres claves.
struct Grupo {
    std::string claves;
    std::vector<const Nodo*> hijos;
};

void juntar(const Nodo* n, Grupo& g) {
    for (const Nodo* lado : {n->izq, n->der}) {
        if (rojo(lado)) {
            juntar(lado, g);
        } else if (lado != nullptr) {
            g.hijos.push_back(lado);
        }
        if (lado == n->izq) g.claves += (g.claves.empty() ? "" : " ") + std::to_string(n->clave);
        if (n->izq == n->der) break;  // no tiene ninguno
    }
}
// endregion

void escribir(const Nodo* raiz) {
    std::vector<const Nodo*> piso{raiz};
    while (!piso.empty()) {
        std::vector<const Nodo*> debajo;
        std::printf("  ");
        for (const Nodo* n : piso) {
            Grupo g;
            juntar(n, g);
            std::printf(" [%s]", g.claves.c_str());
            debajo.insert(debajo.end(), g.hijos.begin(), g.hijos.end());
        }
        piso = debajo;
        if (!piso.empty()) std::printf("  /");
    }
    std::puts("");
}

template <class Arbol>
void probar(const char* nombre) {
    std::printf("%s\n", nombre);
    Arbol t;
    for (Clave k : {1u, 9u, 2u, 8u, 3u, 7u, 4u, 6u, 5u}) {
        t.insertar(k);
        std::printf("con el %lu ", k);
        escribir(t.raiz);
    }
}

int main(int cuantos, char**) {
    if (cuantos == 1) {
        probar<Rojinegro>("rojinegro, que es un 2-3-4");
    } else {
        probar<Llrb>("LLRB, que es un 2-3");
    }
}

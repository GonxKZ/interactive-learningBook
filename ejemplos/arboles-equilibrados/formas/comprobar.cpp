#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

#include "arboles.hpp"

void exigir(bool cierto, const char* que) {
    if (cierto) return;
    std::printf("no se cumple: %s\n", que);
    std::exit(1);
}

// region: ordenadas
// El recorrido en orden: lo de la izquierda, el nodo y lo de la derecha.
void en_orden(const Nodo* n, std::vector<Clave>& salen) {
    if (n == nullptr) return;
    en_orden(n->izq, salen);
    salen.push_back(n->clave);
    en_orden(n->der, salen);
}
// endregion

std::size_t alturas(const Nodo* n) {
    if (n == nullptr) return 0;
    const std::size_t i = alturas(n->izq), d = alturas(n->der);
    exigir(i <= d + 1 && d <= i + 1, "AVL, alturas que se diferencian en uno como mucho");
    return 1 + std::max(i, d);
}

// region: reglas
// Devuelve cuántos negros hay hasta el fondo, que han de ser los mismos por los dos lados.
std::size_t negros(const Nodo* n, bool inclinado) {
    if (n == nullptr) return 0;
    const std::size_t i = negros(n->izq, inclinado), d = negros(n->der, inclinado);
    exigir(i == d, "los mismos negros por todos los caminos");
    exigir(!rojo(n) || (!rojo(n->izq) && !rojo(n->der)), "ningún rojo cuelga de otro");
    exigir(!inclinado || !rojo(n->der), "LLRB, ningún rojo a la derecha");
    return i + !rojo(n);
}
// endregion

void prioridades(const Nodo* n) {
    if (n == nullptr) return;
    for (const Nodo* hijo : {n->izq, n->der}) {
        exigir(hijo == nullptr || hijo->extra <= n->extra, "treap, nadie supera la prioridad de quien tiene encima");
        prioridades(hijo);
    }
}

int main() {
    std::mt19937_64 azar(2026);
    const int veces = 2'000;
    for (int v = 0; v < veces; ++v) {
        Simple simple;
        Avl avl;
        Rojinegro rojinegro;
        Llrb llrb;
        Treap treap;
        std::vector<Clave> claves(1 + azar() % 300);
        for (Clave& k : claves) k = azar() % 1000;
        for (Clave k : claves) {
            simple.insertar(k), avl.insertar(k), rojinegro.insertar(k), llrb.insertar(k), treap.insertar(k);
            alturas(avl.raiz);
            negros(rojinegro.raiz, false);
            negros(llrb.raiz, true);
        }
        prioridades(treap.raiz);
        std::ranges::sort(claves);
        for (const Nodo* raiz : {simple.raiz, avl.raiz, rojinegro.raiz, llrb.raiz, treap.raiz}) {
            std::vector<Clave> salen;
            en_orden(raiz, salen);
            exigir(salen == claves, "el recorrido en orden da las claves ordenadas");
        }
    }
    std::printf("%d juegos de claves al azar, con todas las reglas comprobadas tras cada inserción\n", veces);
}

// Una lista en la que cada nodo tiene su cerrojo.
#include <mutex>
#include <print>
#include <thread>
#include <vector>

long cogidos = 0; // solo cuenta un hilo

// region: busca
struct Nodo {
    int valor;
    Nodo* sigue = nullptr;
    std::mutex cerrojo;
};

bool busca(Nodo* nodo, int valor) {
    std::unique_lock este{nodo->cerrojo};
    cogidos++;
    while (nodo->valor != valor) {
        nodo = nodo->sigue;
        if (nodo == nullptr) return false;
        std::unique_lock otro{nodo->cerrojo}; // primero coge el nuevo
        cogidos++;
        este = std::move(otro); // y al guardarlo suelta el anterior
    }
    return true;
}
// endregion

int main() {
    std::vector<Nodo> nodos(1000);
    for (int i = 0; i < 1000; i++) {
        nodos[i].valor = i;
        if (i > 0) nodos[i - 1].sigue = &nodos[i];
    }
    const bool esta = busca(&nodos[0], 999);
    std::println("está: {}, cerrojos cogidos: {}", esta ? "sí" : "no",
                 cogidos);
}

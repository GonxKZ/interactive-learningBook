#include <cstdio>
#include <memory>
#include <vector>

// region: clases
struct Nodo {
    virtual ~Nodo() = default;
};
struct Numero : Nodo { double n = 1; };
struct Celda : Nodo { double guardado = 2; bool al_dia = false; };
struct Texto : Nodo { const char* letras = "total"; };
// endregion

// region: escribir
void escribir(const Nodo& nodo) {
    if (auto* numero = dynamic_cast<const Numero*>(&nodo)) std::printf("%g\n", numero->n);
    else if (auto* celda = dynamic_cast<const Celda*>(&nodo)) std::printf("%g%s\n", celda->guardado, celda->al_dia ? "" : " (vieja)");
    else std::puts("?");
}
// endregion

int main() {
    // region: usar
    std::vector<std::unique_ptr<Nodo>> nodos;
    nodos.push_back(std::make_unique<Numero>());
    nodos.push_back(std::make_unique<Celda>());
    nodos.push_back(std::make_unique<Texto>());
    for (const auto& nodo : nodos) escribir(*nodo);
    // endregion
}

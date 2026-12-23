#include <algorithm>
#include <memory>
#include <print>

struct Nodo {
    int valor;
    std::unique_ptr<Nodo> izquierda, derecha;
};

int main() {
    Nodo raiz{1, std::make_unique<Nodo>(2), std::make_unique<Nodo>(3, std::make_unique<Nodo>(4), nullptr)};

    // region: hondo
    int llamadas = 0;
    auto hondo = [&llamadas](this const auto &yo, const Nodo *nodo) -> int {
        llamadas++;
        if (nodo == nullptr) return 0;
        return 1 + std::max(yo(nodo->izquierda.get()), yo(nodo->derecha.get()));
    };
    // endregion
    const int niveles = hondo(&raiz);
    std::println("{} niveles, {} llamadas", niveles, llamadas);
}

#include <memory>
#include <print>

// region: arbol
struct Nodo {
    int valor;
    std::unique_ptr<Nodo> izquierda, derecha;
};

int main() {
    Nodo raiz{1, std::make_unique<Nodo>(2), std::make_unique<Nodo>(3, std::make_unique<Nodo>(4), nullptr)};

    auto suma = [](this auto yo, const Nodo *nodo) -> int {
        return nodo == nullptr ? 0 : nodo->valor + yo(nodo->izquierda.get()) + yo(nodo->derecha.get());
    };
    std::println("{}", suma(&raiz));
}
// endregion

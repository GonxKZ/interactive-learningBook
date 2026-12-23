#include <generator>
#include <memory>
#include <print>
#include <string>

struct nodo {
    std::string texto;
    std::unique_ptr<nodo> izquierda, derecha;
};

static std::unique_ptr<nodo> hoja(std::string texto) { return std::make_unique<nodo>(std::move(texto)); }
static std::unique_ptr<nodo> une(std::string op, std::unique_ptr<nodo> a, std::unique_ptr<nodo> b) {
    return std::make_unique<nodo>(std::move(op), std::move(a), std::move(b));
}

// region: recorre
std::generator<const std::string &> en_orden(const nodo *n) {
    if (n == nullptr) co_return;
    co_yield std::ranges::elements_of(en_orden(n->izquierda.get()));
    co_yield n->texto;
    co_yield std::ranges::elements_of(en_orden(n->derecha.get()));
}

int main() {
    auto arbol = une("+", hoja("12"), une("*", hoja("iva"), hoja("3")));  // 12 + iva * 3
    for (const std::string &texto : en_orden(arbol.get())) std::print("{} ", texto);
    std::println("");
}
// endregion

#include <iostream>
#include <utility>
#include <vector>

// region: espia
struct Espia {
    Espia() = default;
    Espia(const Espia&) { std::cout << "  se ha copiado\n"; }
    Espia(Espia&&) noexcept { std::cout << "  se ha movido\n"; }
};
// endregion

std::vector<Espia> lista;

// region: guardar
void guardar(Espia&& e) {
    lista.push_back(e);
}
// endregion

// region: guardar-bien
void guardar_bien(Espia&& e) {
    lista.push_back(std::move(e));
}
// endregion

int main() {
    lista.reserve(2);
#ifndef BIEN
    // region: llamar
    std::cout << "guardar\n";
    guardar(Espia{});
    // endregion
#else
    std::cout << "guardar_bien\n";
    guardar_bien(Espia{});
#endif
}

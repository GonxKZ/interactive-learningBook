#include <vector>

#include "figuras.hpp"

// region: mirar
void por_valor(Figura f) { std::println("por valor        área {:.1f}", f.area()); }
void por_referencia(const Figura& f) { std::println("por referencia   área {:.1f}", f.area()); }

int main() {
    const Circulo c{1, 1, 10};
    std::println("una Figura mide {} bytes y un Circulo, {}", sizeof(Figura), sizeof(Circulo));
    por_referencia(c);
    por_valor(c);
    std::vector<Figura> dibujo;
    dibujo.push_back(c);
    std::println("en un vector     área {:.1f}", dibujo[0].area());
}
// endregion

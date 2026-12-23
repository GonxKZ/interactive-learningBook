#include <print>
#include <vector>

#include "contar.hpp"
#include "fuerzas.hpp"

void apunta(const char* que, long p, long b) {
    std::println("{:<28}{:>11}{:>7}", que, peticiones - p, bytes - b);
}

int main() {
    std::println("{:<28}{:>11}{:>7}", "", "peticiones", "bytes");
    {
        const long p = peticiones, b = bytes;
        std::vector<std::unique_ptr<jerarquia::Fuerza>> campo;
        campo.reserve(3);
        campo.push_back(std::make_unique<jerarquia::Peso>());
        campo.push_back(std::make_unique<jerarquia::Viento>());
        campo.push_back(std::make_unique<jerarquia::Iman>());
        apunta("una jerarquía", p, b);
    }
    const long p = peticiones, b = bytes;
    // region: campo
    std::vector<Fuerza> campo;
    campo.reserve(3);
    campo.emplace_back(Peso{});
    campo.emplace_back(Viento{});
    campo.emplace_back(Iman{});
    // endregion
    apunta("Fuerza, el tipo borrado", p, b);

    const long p2 = peticiones, b2 = bytes;
    const std::vector<Fuerza> copia = campo;
    apunta("copiar las tres", p2, b2);
    const long p3 = peticiones, b3 = bytes;
    const std::vector<Fuerza> movida = std::move(campo);
    apunta("moverlas", p3, b3);

    Vector2 total;
    for (const Fuerza& f : movida) {
        const Vector2 v = f.en({1, 50});
        total.x += v.x;
        total.y += v.y;
    }
    std::println("suma en (1, 50): {:.1f}, {:.1f}", total.x, total.y);
    std::println("sizeof(Fuerza) {}, sizeof(Peso) {}", sizeof(Fuerza), sizeof(Peso));
}

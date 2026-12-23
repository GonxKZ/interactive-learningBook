#include <print>
#include <string>
#include <vector>

namespace taller {
    struct Pieza {
        std::string nombre;
        int cuantas;
    };
}

template <typename T>
concept TieneNombre = requires(T t) { t.nombre; };

int main() {
    std::vector<taller::Pieza> piezas{{"tuerca", 12}, {"muelle", 3}};
    auto contar = [&] {
        int total = 0;
        for (const auto& pieza : piezas) {
            total += pieza.cuantas;
        }
        return total;
    };
    std::println("{} {}", contar(), TieneNombre<taller::Pieza>);

    int n = 1;
    {
        int n = 2;
        std::println("{}", n);
    }
    std::println("{}", n);
}

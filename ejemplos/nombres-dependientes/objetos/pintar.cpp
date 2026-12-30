#include <print>

namespace dibujo {
namespace detalle {
void pintar() = delete;

struct Pintar {
    template <typename T>
    void operator()(T const& x) const {
        std::print("con marco, ");
        if constexpr (requires { pintar(x); }) pintar(x);
        else std::println("un recuadro");
    }
};
}
inline constexpr detalle::Pintar pintar{};
}

namespace geo {
struct Circulo {
    int radio;
};
void pintar(Circulo c) { std::println("un círculo de {}", c.radio); }
}

int main() {
    dibujo::pintar(geo::Circulo{7});
    dibujo::pintar(7);
    pintar(geo::Circulo{8});
    using dibujo::pintar;
    pintar(geo::Circulo{9});
}

#include <memory>
#include <print>
#include <utility>
#include <vector>

#include "contar.hpp"

struct Vector2 {
    float x = 0, y = 0;
};

// region: compartida
class Fuerza {
public:
    template <class T>
    Fuerza(T que)
        : dentro{std::make_shared<const Modelo<T>>(std::move(que))} {}
    Vector2 en(Vector2 p) const { return dentro->en(p); }

private:
    struct Concepto {
        virtual ~Concepto() = default;
        virtual Vector2 en(Vector2 p) const = 0;
    };
    template <class T>
    struct Modelo final : Concepto {
        explicit Modelo(T que) : que{std::move(que)} {}
        Vector2 en(Vector2 p) const override { return que.en(p); }
        T que;
    };
    std::shared_ptr<const Concepto> dentro;
};

using Campo = std::vector<Fuerza>;
using Historial = std::vector<Campo>;

void apunta(Historial& h) { h.push_back(h.back()); }
void deshaz(Historial& h) { h.pop_back(); }
// endregion

// region: mapa
struct Remolinos {  // la fuerza en cada punto de una rejilla de 64 × 64
    std::vector<Vector2> rejilla = std::vector<Vector2>(64 * 64, {1, 0});
    Vector2 en(Vector2 p) const {
        return rejilla[static_cast<std::size_t>(p.y) * 64 +
                       static_cast<std::size_t>(p.x)];
    }
};
struct Peso {
    float g = 9.8F;
    Vector2 en(Vector2) const { return {0, -g}; }
};
// endregion

int main() {
    Historial h(1);
    h.reserve(100);
    long antes = bytes;
    const auto escribe = [&](const char* que) {
        std::println("{:<32}{:>9} bytes más", que, bytes - antes);
        antes = bytes;
    };
    for (int i = 0; i < 20; ++i) h.back().emplace_back(Remolinos{});
    h.back().shrink_to_fit();
    escribe("un campo con veinte mapas");
    apunta(h);
    escribe("otra versión, igual");
    h.back()[7] = Peso{};
    escribe("se cambia una fuerza");
    std::println("en la de antes {:.1f}, en la de ahora {:.1f}",
                 h[0][7].en({3, 3}).y, h[1][7].en({3, 3}).y);
    deshaz(h);
    escribe("se deshace");
}

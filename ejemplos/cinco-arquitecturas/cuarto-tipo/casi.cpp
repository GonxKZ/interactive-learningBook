#include <print>
#include <string_view>
#include <variant>
#include <vector>

struct Chispa { float x, y; };
struct Humo { float x, y, radio; };
struct Metralla { float x, y, angulo; };
#ifdef GOTA
struct Gota { float x, y, largo; };
using Particula = std::variant<Chispa, Humo, Metralla, Gota>;
#else
using Particula = std::variant<Chispa, Humo, Metralla>;
#endif

template <class... Casos>
struct segun : Casos... { using Casos::operator()...; };

float area(const Particula& p) {  // un caso por clase
    return std::visit(
        segun{[](const Chispa&) { return 1.0F; },
              [](const Humo& h) { return 3.14F * h.radio * h.radio; },
              [](const Metralla&) { return 4.0F; },
              [](const Gota& g) { return g.largo; }},
        p);
}
void sube(Particula& p) {  // el mismo para todas
    std::visit([](auto& una) { una.y += 1; }, p);
}
std::string_view nombre(const Particula& p) {  // por el número de la clase
    switch (p.index()) {
    case 0: return "chispa";
    case 1: return "humo";
    }
    return "metralla";
}
bool pesa(const Particula& p) {  // preguntando por una
    if (std::get_if<Humo>(&p)) return false;
    return true;
}

int main() {
#ifdef GOTA
    std::vector<Particula> todas{Chispa{0, 0}, Gota{0, 0, 2}};
#else
    std::vector<Particula> todas{Chispa{0, 0}, Humo{0, 0, 2}, Metralla{0, 0, 1}};
#endif
    for (Particula& p : todas) {
        sube(p);
        std::println("{:<9} área {:>5.2f}, pesa {}", nombre(p), area(p), pesa(p));
    }
}

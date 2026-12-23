#include <concepts>
#include <utility>

namespace geo {
struct Mapa {
    Mapa(Mapa&&) noexcept;
    Mapa& operator=(Mapa&&) noexcept;
    int hojas;
};
void swap(Mapa&, Mapa&) noexcept;
}

void con_apellido(geo::Mapa& a, geo::Mapa& b) {
    std::swap(a, b);
}

void en_dos_pasos(geo::Mapa& a, geo::Mapa& b) {
    using std::swap;
    swap(a, b);
}

void con_ranges(geo::Mapa& a, geo::Mapa& b) {
    std::ranges::swap(a, b);
}

#include <print>
#include <set>
#include "trazos.hpp"

double megas(std::size_t bytes) { return static_cast<double>(bytes) / 1e6; }

// region: baldosas
// Lo que se copiaría guardando solo las baldosas de 64 x 64 que se tocan.
std::size_t en_baldosas(const Lienzo& l, const std::vector<std::uint32_t>& s) {
    std::set<std::pair<int, int>> tocadas;
    for (const std::uint32_t sitio : s) {
        const int i = static_cast<int>(sitio);
        tocadas.emplace(i % l.ancho / 64, i / l.ancho / 64);
    }
    return tocadas.size() * 64 * 64 * sizeof(Color);
}
// endregion

void fila(const char* nombre, std::size_t bytes) {
    std::println("  {:<26}{:>8.1f} MB", nombre, megas(bytes));
}

int main() {
    std::mt19937 azar{7};
    Lienzo lienzo{2000, 1500};
    const std::size_t entero = lienzo.pixeles.size() * sizeof(Color);
    Historial historial;
    std::size_t pixeles = 0, baldosas = 0;
    for (int i = 0; i < 100; ++i) {
        const auto sitios = trazo(lienzo, azar, 300, 8);
        pixeles += sitios.size();
        baldosas += en_baldosas(lienzo, sitios);
        historial.haz(std::make_unique<Pintar>(sitios, azar()), lienzo);
    }
    std::println("el lienzo, de 2000 x 1500, ocupa {:.0f} MB", megas(entero));
    std::println("cien trazos, de {} píxeles de media", pixeles / 100);
    fila("lo que cambia", historial.ocupa());
    fila("una copia cada vez", 100 * entero);
    fila("las baldosas que toca", baldosas);

    Pintar cubo{todo(lienzo), 0xff0000ff};
    cubo.haz(lienzo);
    std::println("llenar el lienzo entero con el cubo");
    fila("lo que cambia", cubo.ocupa());
    fila("una copia", entero);
    fila("las baldosas que toca", en_baldosas(lienzo, todo(lienzo)));
}

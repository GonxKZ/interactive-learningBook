#include <bit>
#include <print>

#include "formas.hpp"

// region: huella
template <typename Programa>
void huella(const char* nombre) {
    constexpr std::uint32_t CUANTAS = 999;
    Programa p = llena<Programa>(CUANTAS, 16);
    for (int f = 0; f < 500; ++f) p.fotograma(16);

    std::vector<std::array<float, 4>> por_id(CUANTAS);
    mira(p, [&](std::uint32_t id, auto... numeros) {
        por_id[id] = {numeros...};
    });
    std::uint64_t h = 14695981039346656037U;
    for (const auto& una : por_id)
        for (const float f : una)
            h = (h ^ std::bit_cast<std::uint32_t>(f)) * 1099511628211U;
    std::println("{:016x}  {}", h, nombre);
}
// endregion

int main() {
    huella<Objetos>("objetos");
    huella<Barajados>("objetos barajados");
    huella<Tabla>("tabla de funciones");
    huella<Variantes>("variant");
    huella<Campos>("un array por campo");
    huella<Ecs>("ECS");
}

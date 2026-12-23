// En qué byte empieza cada cosa de un humo en las tres formas que lo guardan
// entero. Son los de la lámina.
#include <print>

#include "formas.hpp"

int main() {
    const auto byte = [](const auto& donde, const auto& entero) {
        return reinterpret_cast<const char*>(&donde) -
               reinterpret_cast<const char*>(&entero);
    };
    const Datos d{.id = 7, .x = 1, .y = 2, .vx = 3, .vy = 4};
    const Humo suelto{d};
    std::println("objeto {} id {} mover {} dibujo {} volumen {}", sizeof suelto,
                 byte(suelto.id, suelto), byte(suelto.x, suelto),
                 byte(suelto.color, suelto), byte(suelto.volumen, suelto));
    Tabla t;
    pon(t, d, 1);
    const ConClase& fila = t.todas.front();
    std::println("fila {} clase {} union {}", sizeof fila, byte(fila.clase, fila),
                 byte(fila.volumen, fila));
    Variantes v;
    pon(v, d, 1);
    const auto& variante = v.todas.front();
    const auto& humo = std::get<1>(variante);
    std::println("variant {} humo {} mide {} la mayor {}", sizeof variante,
                 byte(humo, variante), sizeof humo, sizeof(Una<METRALLA, 4>));
}

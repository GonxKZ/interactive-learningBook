#include <cstddef>
#include <print>
#include <set>

// region: cuerpo
struct Vec {
    float x, y, z;
};
struct Giro {
    float w, x, y, z;
};

struct Cuerpo {
    // El estado: 13 números que dicen todo lo que hará si nadie lo toca.
    Vec posicion;
    Giro giro;
    Vec velocidad, velocidad_de_giro;
    // Lo que no cambia en toda la partida.
    float w;        // 1 / masa
    Vec inercia_i;  // 1 / inercia, alrededor de cada uno de sus ejes
    // Lo que se vuelve a calcular en cada paso.
    float inercia_mundo_i[6];
    Vec fuerza, par;
};
// endregion

// region: aparte
struct Sitio {
    Vec posicion;
    Giro giro;
};
struct Movimiento {
    Vec velocidad, velocidad_de_giro;
};
struct Resistencia {
    float w;
    float inercia_mundo_i[6];
};
// endregion

// Cuántas líneas de 64 bytes tocan mil elementos, si de cada uno se usan «cuantos» bytes desde «desde».
std::size_t lineas(std::size_t tam, std::size_t desde, std::size_t cuantos) {
    std::set<std::size_t> tocadas;
    for (std::size_t i = 0; i < 1000; ++i)
        for (std::size_t b = 0; b < cuantos; ++b) tocadas.insert((i * tam + desde + b) / 64);
    return tocadas.size();
}

int main() {
    std::println("el estado {} bytes, el cuerpo entero {}", offsetof(Cuerpo, w), sizeof(Cuerpo));
    std::println("sitio {}, movimiento {}, resistencia {}\n", sizeof(Sitio), sizeof(Movimiento),
                 sizeof(Resistencia));

    std::size_t v = offsetof(Cuerpo, velocidad), w = offsetof(Cuerpo, w), m = offsetof(Cuerpo, inercia_mundo_i);
    std::println("líneas de caché para mil cuerpos      todo junto   por separado");
    std::println("mover: el estado entero                 {:8}{:15}", lineas(sizeof(Cuerpo), 0, w),
                 lineas(sizeof(Sitio), 0, sizeof(Sitio)) + lineas(sizeof(Movimiento), 0, sizeof(Movimiento)));
    std::println("resolver: movimiento y resistencia      {:8}{:15}",
                 lineas(sizeof(Cuerpo), v, m + sizeof(Cuerpo::inercia_mundo_i) - v),
                 lineas(sizeof(Movimiento), 0, sizeof(Movimiento)) + lineas(sizeof(Resistencia), 0, sizeof(Resistencia)));
}

#include <cstdint>
#include <print>
#include <vector>

struct Dron {
    std::uint32_t turno;  // cuántas veces se ha usado este sitio
    int nivel;
};

// region: eventos
struct SoloQuien {  // «ha caído este»
    std::uint32_t sitio;
};
struct ConTodo {  // «ha caído uno de nivel 7»
    std::uint32_t sitio;
    int nivel;
};
struct ConTurno {  // «ha caído este, si sigue siendo él»
    std::uint32_t sitio, turno;
};
// endregion

constexpr int puntos(int nivel) { return nivel * 10; }

int main() {
    // region: escena
    std::vector<Dron> drones{{0, 1}, {0, 7}, {0, 2}};
    // Cae el de nivel 7, y lo cuentan tres colas distintas.
    const SoloQuien a{1};
    const ConTodo b{1, drones[1].nivel};
    const ConTurno c{1, drones[1].turno};
    // Antes de que nadie las mire, en su sitio nace otro.
    drones[1] = {drones[1].turno + 1, 1};
    // endregion

    // region: leen
    const int con_quien = puntos(drones[a.sitio].nivel);
    const int con_todo = puntos(b.nivel);
    const bool sigue = drones[c.sitio].turno == c.turno;
    // endregion
    std::println("solo quién: {} puntos", con_quien);
    std::println("con el nivel dentro: {} puntos", con_todo);
    std::println("con el turno: {}", sigue ? "sigue ahí" : "ya no es él");
}

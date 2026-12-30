#include <memory>
#include <print>
#include <vector>

struct Dron {
    int nivel;
};

// region: puntero
struct Caido {
    const Dron* quien;
};

int main() {
    std::vector<Caido> cola;
    auto dron = std::make_unique<Dron>(7);
    cola.push_back({dron.get()});
    dron.reset();  // el juego lo borra, y el evento sigue en la cola
    std::println("nivel {}", cola.front().quien->nivel);
}
// endregion

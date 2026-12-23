#include <print>
#include <vector>

struct Enemigo {
    int id;
    int vida;
};

int main() {
    std::vector<Enemigo> enemigos{{1, 3}, {2, 1}, {3, 3}, {4, 3}, {5, 3}};

    // region: turno
    for (Enemigo& enemigo : enemigos) {
        std::println("le toca al {}", enemigo.id);
        enemigo.vida--;  // si llega a 0 está muerto, pero sigue en su sitio
    }
    std::erase_if(enemigos, [](const Enemigo& e) { return e.vida == 0; });
    // endregion
    std::println("quedan {}", enemigos.size());
}

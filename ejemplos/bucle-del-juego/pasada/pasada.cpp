#include <print>
#include <vector>

struct Enemigo {
    int id;
    int vida;
};

int main() {
    std::vector<Enemigo> enemigos{{1, 3}, {2, 1}, {3, 3}, {4, 3}, {5, 3}};

    // Un turno: todos pierden un punto de vida, y el que se queda sin ella se va.
    for (std::size_t i = 0; i < enemigos.size(); i++) {
        std::println("le toca al {}", enemigos[i].id);
        enemigos[i].vida--;
        if (enemigos[i].vida == 0) enemigos.erase(enemigos.begin() + static_cast<std::ptrdiff_t>(i));
    }
}

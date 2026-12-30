#include <print>

enum dificultad { facil, normal, dificil };
enum puerta { cerrada, entornada, abierta };

int main() {
    dificultad d = normal;
    std::println("{}", d + 1);
    std::println("{}", d >= abierta);
}

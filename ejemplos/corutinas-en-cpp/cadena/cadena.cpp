#include "tarea.hpp"
#include <cstdlib>
#include <print>

// region: suma
tarea uno() { co_return 1; }

tarea suma(int veces) {
    int total = 0;
    for (int i = 0; i < veces; i++) total += co_await uno();
    co_return total;
}

int main(int, char **argumentos) {
    std::println("{}", suma(std::atoi(argumentos[1])).espera_aqui());
}
// endregion

#include <functional>
#include <print>
#include <thread>

void subir(int& nota) { ++nota; }

int main() {
    int nota = 7;
#ifdef TAL_CUAL
    std::thread{subir, nota}.join();
#endif
    std::thread{subir, std::ref(nota)}.join();
    std::println("{}", nota);
}

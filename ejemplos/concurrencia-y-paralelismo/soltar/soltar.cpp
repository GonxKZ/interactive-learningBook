#include <cstdio>
#include <print>
#include <thread>

void saluda(const char* quien) {
    std::println(stderr, "hola desde {}", quien);
}

int main() {
    // region: jthread
    {
        std::jthread uno{saluda, "un jthread"};
    }
    std::println(stderr, "main sigue");
    // endregion
    // region: thread
    {
        std::thread otro{saluda, "un thread"};
    }
    std::println(stderr, "main termina");
    // endregion
}

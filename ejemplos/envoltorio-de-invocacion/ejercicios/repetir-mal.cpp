#include <functional>
#include <print>
#include <string>
#include <utility>

template <typename F, typename... Args>
void repetir(int veces, F&& f, Args&&... args) {
    for (int i = 0; i < veces; ++i)
        std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

void mandar(std::string texto) { std::println("[{}]", texto); }

int main() { repetir(3, mandar, std::string("hola")); }

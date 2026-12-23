#include <print>
#include <string>
#include <utility>
#include <vector>

std::vector<std::string> lista;

template <typename T>
void apuntar_mal(T&& nombre) { lista.push_back(std::move(nombre)); }

template <typename T>
void apuntar(T&& nombre) { lista.push_back(std::forward<T>(nombre)); }

int main() {
    std::string ana = "Ana, la del segundo";
    apuntar(ana);
    std::println("[{}]", ana);
    apuntar_mal(ana);
    std::println("[{}]", ana);
    std::println("{}", lista);
}

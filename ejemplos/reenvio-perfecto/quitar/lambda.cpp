#include <print>
#include <string>
#include <utility>
#include <vector>

int main() {
    std::vector<std::string> lista;
    auto apuntar = [&](auto&& nombre) {
        lista.push_back(std::forward<decltype(nombre)>(nombre));
    };
    std::string ana = "Ana, la del segundo";
    apuntar(ana);
    apuntar(std::string("Eva"));
    std::println("[{}] {}", ana, lista);
}

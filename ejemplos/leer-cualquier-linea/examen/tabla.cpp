#include <map>
#include <print>
#include <string>

int main() {
    std::map<int, std::string> tabla{{1, "un disco"}, {2, " de jazz"}};
    std::string total;
    for (auto&& [clave, valor] : tabla) total += std::move(valor);
    std::println("{} {}", total, tabla);
}

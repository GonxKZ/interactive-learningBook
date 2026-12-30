#include <map>
#include <print>
#include <string>

int main() {
    std::map<std::string, int> notas{{"Ada", 9}, {"Alan", 7}};
    for (auto& [nombre, nota] : notas) ++nota;
    for (auto const& [nombre, nota] : notas) std::println("{} {}", nombre, nota);
}

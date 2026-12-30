#include <map>
#include <optional>
#include <print>
#include <string>
#include <vector>

int main() {
    std::vector<std::optional<int>> huecos{7, std::nullopt, 4};
    std::optional<std::vector<int>> nada;
    std::map<std::string, std::vector<int>> notas{{"Ana", {7, 9}}, {"Zoe", {10}}};

    std::println("{} {} {}", huecos.size(), huecos[1].has_value(), nada.has_value());
    std::println("{}", notas.at("Ana").at(1));
}

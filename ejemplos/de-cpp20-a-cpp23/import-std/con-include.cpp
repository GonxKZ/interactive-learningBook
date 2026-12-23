#include <print>
#include <string>
#include <vector>

int main() {
    std::vector<std::string> quienes{"Ana", "Luis"};
    for (const auto &quien : quienes) std::println("hola, {}", quien);
}

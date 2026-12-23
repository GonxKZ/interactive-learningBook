#include <print>
#include <string>
#include <vector>

int main() {
    std::vector<std::string> a{"rojo", "azul"};
    std::vector<std::string> b{10};
    std::vector<int> c{10};
    std::println("{} {} {}", a.size(), b.size(), c.size());
}

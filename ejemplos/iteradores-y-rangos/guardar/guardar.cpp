#include <map>
#include <print>
#include <ranges>
#include <set>
#include <string>
#include <vector>

int main() {
    using namespace std::views;
    std::vector<std::string> w{"uno", "dos", "tres"};

    auto cuadrados = iota(1, 6) | transform([](int n) { return n * n; }) |
                     std::ranges::to<std::vector>();
    auto restos = cuadrados | transform([](int n) { return n % 7; }) |
                  std::ranges::to<std::set<long>>();
    auto por_nombre = zip(w, iota(1)) | std::ranges::to<std::map>();
    std::println("{} {} {}", cuadrados, restos, por_nombre);
    cuadrados.push_back(36);
}

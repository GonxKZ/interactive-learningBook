#include <print>
#include <string>
#include <utility>

int llamadas = 0;

template <typename F, typename... Args>
decltype(auto) contar(F&& f, Args&&... args) {
    ++llamadas;
    return std::forward<F>(f)(std::forward<Args>(args)...);
}

std::string& el_mas_largo(std::string& a, std::string& b) { return a.size() < b.size() ? b : a; }

int main() {
    std::string ana = "Ana", marta = "Marta";
    contar(el_mas_largo, ana, marta) += "!";
    std::println("{} {}", marta, llamadas);
}

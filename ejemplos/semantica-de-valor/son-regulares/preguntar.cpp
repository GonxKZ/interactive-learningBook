#include <concepts>
#include <memory>
#include <print>
#include <span>
#include <string>
#include <string_view>
#include <vector>

struct Punto {
    double x, y;
};

struct PuntoComparable {
    double x, y;
    bool operator==(const PuntoComparable&) const = default;
};

// region: preguntar
template <class T>
void preguntar(const char* tipo) {
    std::println("{:28}{:14}{}", tipo, std::semiregular<T> ? "sí" : "no", std::regular<T> ? "sí" : "no");
}
// endregion

int main() {
    std::println("{:28}{:14}{}", "tipo", "semirregular", "regular");
    preguntar<int>("int");
    preguntar<double>("double");
    preguntar<std::string>("std::string");
    preguntar<std::vector<double>>("std::vector<double>");
    preguntar<Punto>("Punto");
    preguntar<PuntoComparable>("PuntoComparable");
    preguntar<int*>("int*");
    preguntar<std::string_view>("std::string_view");
    preguntar<std::span<double>>("std::span<double>");
    preguntar<std::unique_ptr<int>>("std::unique_ptr<int>");
}

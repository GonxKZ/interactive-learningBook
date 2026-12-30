#include <cstddef>
#include <print>
#include <string>
#include <type_traits>

struct Particula { int x; int v; };

template <class T>
void ficha(const char* nombre) {
    std::println("{:<12} {:<11} {:<9} {}", nombre,
                 std::is_fundamental_v<T> ? "fundamental" : "compuesto",
                 std::is_object_v<T> ? "de objeto" : "-",
                 std::is_scalar_v<T> ? "escalar" : "-");
}

int main() {
    ficha<int>("int");
    ficha<double>("double");
    ficha<std::nullptr_t>("nullptr_t");
    ficha<void>("void");
    ficha<int*>("int*");
    ficha<int&>("int&");
    ficha<int[3]>("int[3]");
    ficha<int(double)>("int(double)");
    ficha<Particula>("Particula");
    ficha<std::string>("std::string");
}

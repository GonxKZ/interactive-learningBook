#include <print>
#include <string>
#include <type_traits>

struct Particula { int x; int v; };

class Contador {
    int cuantos = 0;
public:
    int sumar() { return ++cuantos; }
};

template <class T>
void ficha(const char* nombre) {
    std::println("{:<12} copiable {:<5} estándar {:<5} agregado {}", nombre,
                 std::is_trivially_copyable_v<T>, std::is_standard_layout_v<T>,
                 std::is_aggregate_v<T>);
}

int main() {
    ficha<int>("int");
    ficha<int[3]>("int[3]");
    ficha<Particula>("Particula");
    ficha<Contador>("Contador");
    ficha<std::string>("std::string");
}

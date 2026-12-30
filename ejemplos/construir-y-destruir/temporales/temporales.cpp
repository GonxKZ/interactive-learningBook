#include <print>

struct Aviso {
    const char* nombre;
    explicit Aviso(const char* n) : nombre{n} { std::println("  nace {}", nombre); }
    ~Aviso() { std::println("  muere {}", nombre); }
};

int main() {
    std::println("una línea con dos temporales");
    std::println("  {} y {}", Aviso{"uno"}.nombre, Aviso{"dos"}.nombre);
    std::println("con una referencia");
    const Aviso& tercero = Aviso{"tres"};
    std::println("  {} sigue aquí", tercero.nombre);
    std::println("fin");
}

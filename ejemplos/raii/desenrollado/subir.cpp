#include <print>
#include <stdexcept>

// region: aviso
struct Aviso {
    const char* nombre;
    explicit Aviso(const char* n) : nombre{n} { std::println("nace {}", nombre); }
    ~Aviso() { std::println("muere {}", nombre); }
};
// endregion

// region: funciones
void mover(double masa) {
    Aviso fuerza{"fuerza"};
    if (masa == 0) throw std::domain_error{"una partícula sin masa"};
    Aviso aceleracion{"aceleración"};
}

void paso() {
    Aviso rejilla{"rejilla"};
    mover(0);
    Aviso resumen{"resumen"};
}

int main() {
    Aviso ventana{"ventana"};
    try {
        Aviso simulacion{"simulación"};
        paso();
    } catch (const std::domain_error& e) {
        std::println("capturada: {}", e.what());
    }
}
// endregion

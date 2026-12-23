#include <print>

struct Punto {
    Punto(const char* que) : que_{que} { std::println("  nace {}", que_); }
    ~Punto() { std::println("  muere {}", que_); }
    const char* que_;
};

class Particula {
public:
    Particula() { std::println("  cuerpo del constructor"); }
    ~Particula() { std::println("  cuerpo del destructor"); }

private:
    Punto posicion_{"posicion_"};
    Punto velocidad_{"velocidad_"};
};

int main() {
    std::println("entra en el bloque");
    {
        Particula p;
        std::println("  p ya se puede usar");
    }
    std::println("fuera del bloque");
}

#include <print>
#include <string>

class Pieza {
public:
    Pieza(std::string nombre, bool falla = false) : nombre_{nombre} {
        if (falla) {
            std::println("  {} lanza", nombre_);
            throw 1;
        }
        std::println("  nace {}", nombre_);
    }
    ~Pieza() { std::println("  muere {}", nombre_); }

private:
    std::string nombre_;
};

class Base {
public:
    Base() { std::println("  nace la base"); }
    ~Base() { std::println("  muere la base"); }
};

class Reloj : public Base {
public:
    explicit Reloj(bool falla) : muelle_{"el muelle", falla} { std::println("  cuerpo de Reloj"); }
    ~Reloj() { std::println("  destructor de Reloj"); }

private:
    Pieza caja_{"la caja"};
    Pieza muelle_;
    Pieza agujas_{"las agujas"};
};

int main() {
    std::println("un reloj entero");
    { Reloj reloj{false}; }
    std::println("un reloj con el muelle roto");
    try {
        Reloj reloj{true};
    } catch (int) {
        std::println("no hay reloj");
    }
}

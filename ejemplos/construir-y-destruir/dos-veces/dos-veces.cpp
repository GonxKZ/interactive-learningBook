#include <print>
#include <string>

class Carta {
public:
    explicit Carta(std::string texto) : texto_{texto} { std::println("nace"); }
    ~Carta() { std::println("muere"); }

private:
    std::string texto_;
};

int main() {
    Carta carta{"una carta bastante larga"};
    carta.~Carta();
    std::println("fin");
}

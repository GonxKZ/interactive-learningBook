#include <print>

struct Faro {
    char const* nombre;
    explicit Faro(char const* n) : nombre{n} { std::println("se enciende {}", nombre); }
    ~Faro() { std::println("se apaga {}", nombre); }
};

struct Puerto {
    Faro const& faro;
};

int main() {
    Puerto uno{Faro{"uno"}};
    std::println("-- después de las llaves --");
    Puerto dos(Faro{"dos"});
    std::println("-- después de los paréntesis --");
    Puerto* tres = new Puerto{Faro{"tres"}};
    std::println("-- después del new --");
    delete tres;
}

#include <array>
#include <memory>
#include <variant>

struct Punto { float x, y; };
struct Linea { Punto a, b; };
struct Texto { std::array<char, 40> letras; };

struct Pieza {
    virtual ~Pieza() = default;
    virtual void dibujar() const = 0;
};
struct Trazo : Pieza {
    void dibujar() const override {}
    Linea linea;
};

static_assert(sizeof(std::variant<Punto, Linea>) == 20);
static_assert(sizeof(std::variant<Punto, Linea, Texto>) == 44);
static_assert(sizeof(std::unique_ptr<Pieza>) + sizeof(Trazo) == 32);
static_assert(sizeof(Linea) == 16);

int main() {}

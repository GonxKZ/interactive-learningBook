#include <print>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

// region: antes
struct Enemigo {
    virtual ~Enemigo() = default;
    virtual int vida() const = 0;
    virtual void actua(int distancia) = 0;
};
struct Perro : Enemigo {
    int vida() const override { return 20; }
    void actua(int d) override { std::println("{}", d < 5 ? "muerde" : "corre"); }
};
struct Torreta : Enemigo {
    int vida() const override { return 80; }
    void actua(int d) override { std::println("{}", d < 30 ? "dispara" : "espera"); }
};
struct Camion : Enemigo {
    int vida() const override { return 200; }
    void actua(int) override { std::println("embiste"); }
};
// endregion

// region: despues
struct Tipo {
    std::string nombre;
    int vida, alcance;
    std::string cerca, lejos;  // lo que hace a un lado y a otro del alcance
};
void actua(const Tipo& t, int d) {
    std::println("{}", d < t.alcance ? t.cerca : t.lejos);
}
std::vector<Tipo> lee(std::istream& archivo) {
    std::vector<Tipo> tipos;
    for (Tipo t;
         archivo >> t.nombre >> t.vida >> t.alcance >> t.cerca >> t.lejos;)
        tipos.push_back(t);
    if (!archivo.eof()) throw std::runtime_error{"línea mal escrita"};
    return tipos;
}
// endregion

int main() {
    // region: archivo
    std::istringstream archivo{"perro   20  5  muerde  corre\n"
                               "torreta 80  30 dispara espera\n"
                               "camion  200 0  embiste embiste\n"};
    // endregion
    Perro p;
    Torreta t;
    Camion c;
    Enemigo* antes[]{&p, &t, &c};
    const auto tipos = lee(archivo);
    for (std::size_t i = 0; i < tipos.size(); ++i)
        for (const int d : {3, 10, 100}) {
            std::print("{:<8}{:>4} m: ", tipos[i].nombre, d);
            antes[i]->actua(d);
            std::print("{:>15}", "");
            actua(tipos[i], d);
        }
}

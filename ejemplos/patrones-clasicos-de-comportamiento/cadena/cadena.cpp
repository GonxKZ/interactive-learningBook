#include <memory>
#include <print>
#include <string>

struct Punto {
    int x, y;
};

// region: capa
class Capa {
public:
    Capa(std::string n, int izquierda, int derecha, Capa* d)
        : nombre{std::move(n)}, desde{izquierda}, hasta{derecha}, debajo{d} {}

    // Quien pueda contestar contesta. Los demás se la pasan al de debajo.
    const Capa* tocada(Punto p, int& preguntas) const {
        ++preguntas;
        if (p.x >= desde && p.x < hasta) return this;
        return debajo ? debajo->tocada(p, preguntas) : nullptr;
    }
    const std::string nombre;

private:
    int desde, hasta;
    Capa* debajo;
};
// endregion

int main() {
    Capa fondo{"fondo", 0, 100, nullptr}, mar{"mar", 20, 60, &fondo};
    Capa barco{"barco", 30, 40, &mar}, marco{"marco", 90, 120, &barco};
    for (const int x : {35, 50, 95, 10, 200}) {
        int preguntas = 0;
        const Capa* c = marco.tocada({x, 0}, preguntas);
        std::println("clic en {:>3}: {:<6} tras preguntar a {}", x,
                     c ? c->nombre : "nadie", preguntas);
    }
}

#include <deque>
#include <print>
#include <random>
#include <string>

// region: tipos
class Pila {
public:
    virtual ~Pila() = default;
    void mete(std::string x) { datos.push_back(std::move(x)); }
    virtual std::string saca() {
        std::string x = std::move(datos.back());
        datos.pop_back();
        return x;
    }

protected:
    std::deque<std::string> datos;
};

class Cola : public Pila {
public:
    std::string saca() override {
        std::string x = std::move(datos.front());
        datos.pop_front();
        return x;
    }
};
// endregion

// region: propiedad
// Si se mete algo y se saca lo siguiente, sale lo que se acaba de meter.
bool devuelve_lo_ultimo(Pila& p, const std::string& x) {
    p.mete(x);
    return p.saca() == x;
}
// endregion

int main() {
    Pila pila;
    Cola cola;
    for (const char* trazo : {"el cielo", "el mar", "el barco"}) {
        pila.mete(trazo);
        cola.mete(trazo);
    }
    std::println("se pintan el cielo, el mar y el barco, y se deshace");
    std::println("  con una pila se borra {}", pila.saca());
    std::println("  con una cola se borra {}", cola.saca());

    std::mt19937 azar{1994};
    int bien_pila = 0, bien_cola = 0;
    for (int i = 0; i < 1000; ++i) {
        Pila p;
        Cola c;
        for (auto n = azar() % 4; n > 0; --n) {
            p.mete("otro");
            c.mete("otro");
        }
        bien_pila += devuelve_lo_ultimo(p, "este");
        bien_cola += devuelve_lo_ultimo(c, "este");
    }
    std::println("sale lo último que se metió, de mil veces");
    std::println("  con una pila {}", bien_pila);
    std::println("  con una cola {}", bien_cola);
}

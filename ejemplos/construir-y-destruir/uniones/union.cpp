#include <memory>
#include <print>
#include <string>

// region: dato
class Dato {
public:
    explicit Dato(int numero) : numero_{numero}, es_texto_{false} {}
    Dato(const Dato&) = delete;
    Dato& operator=(const Dato&) = delete;
    ~Dato() { vaciar(); }

    void poner(int numero) {
        vaciar();
        numero_ = numero;
    }

    void poner(const char* texto) {
        vaciar();
        std::construct_at(&texto_, texto);
        es_texto_ = true;
    }

    void escribir() const {
        if (es_texto_) std::println("texto: {}", texto_);
        else std::println("número: {}", numero_);
    }

private:
    // Deja siempre un número vivo, por si lo que viene después lanza.
    void vaciar() {
        if (es_texto_) std::destroy_at(&texto_);
        es_texto_ = false;
        numero_ = 0;
    }

    union {
        int numero_;
        std::string texto_;
    };
    bool es_texto_;
};
// endregion

// region: uso
int main() {
    Dato dato{7};
    dato.escribir();
    dato.poner("setenta y siete mil millones");
    dato.escribir();
    dato.poner(8);
    dato.escribir();
    std::println("{} bytes", sizeof(Dato));
}
// endregion

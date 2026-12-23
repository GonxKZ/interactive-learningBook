#include <locale>
#include <print>
#include <stdexcept>
#include <string>
#include <utility>

class Filtro {
public:
    virtual ~Filtro() = default;
    std::string aplicar(std::string texto) {
        if (texto.empty()) throw std::invalid_argument{"texto vacío"};
        std::size_t antes = texto.size();
        texto = cambiar(std::move(texto));
        if (texto.size() > antes) throw std::logic_error{"ha crecido"};
        ++usos_;
        return texto;
    }
    int usos() const { return usos_; }

private:
    virtual std::string cambiar(std::string texto) = 0;
    int usos_ = 0;
};

class Mayusculas : public Filtro {
    std::string cambiar(std::string texto) override {
        for (char& c : texto) c = std::toupper(c, std::locale{});
        return texto;
    }
};
class Repetir : public Filtro {
    std::string cambiar(std::string texto) override {
        return texto + texto;
    }
};

void probar(Filtro& filtro, std::string texto) {
    try {
        std::print("{}", filtro.aplicar(texto));
    } catch (std::exception const& e) {
        std::print("error: {}", e.what());
    }
    std::println(", {} uso(s)", filtro.usos());
}

int main() {
    Mayusculas mayusculas;
    Repetir repetir;
    probar(mayusculas, "hola");
    probar(mayusculas, "");
    probar(repetir, "hola");
}

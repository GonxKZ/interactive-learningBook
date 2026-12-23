#include <format>
#include <print>
#include <string>

template <typename T>
struct Formato {
    static std::string de(T const& x) { return std::format("{}", x); }
};
template <>
struct Formato<bool> {
    static std::string de(bool x) { return x ? "sí" : "no"; }
};

struct Salida {
    virtual ~Salida() = default;
    virtual void poner(std::string const& s) const { std::println("{}", s); }
};
struct Marcada : Salida {
    void poner(std::string const& s) const override { std::println("> {}", s); }
};

template <typename T>
void escribir(Salida const& salida, T const& x) { salida.poner(Formato<T>::de(x)); }

void escribir(Salida const& salida, char const* s) { salida.poner(s); }

int main() {
    Marcada marcada;
    Salida const& salida = marcada;
    escribir(salida, true);
    escribir(salida, "hola");
}

#include <print>
#include <string>

template <typename T>
class Caja {
public:
    explicit Caja(T valor) : valor_{valor} {}
    T const& ver() const { return valor_; }
    void partir() { valor_ = valor_ / 2; }
    void cambiar(T nuevo);

private:
    T valor_;
};

template <typename T>
void Caja<T>::cambiar(T nuevo) {
    valor_ = nuevo;
}

int main() {
    Caja<int> numero{10};
    numero.partir();

    Caja<std::string> texto{"hola"};
    texto.cambiar("adiós");

    std::println("{} {}", numero.ver(), texto.ver());
#ifdef PARTIR
    texto.partir();
#endif
}

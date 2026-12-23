#include <print>
#include <type_traits>

struct Reloj {};

struct Partida {
    Partida() {}
    Partida(Reloj) {}
    Partida(int) {}
};

template <typename T>
void mirar(char nombre) {
    bool funcion = std::is_function_v<T>;
    const char* que = funcion ? "una función" : "un objeto";
    std::println("{} es {}", nombre, que);
}

int main() {
    double puntos = 7.5;

    Partida a;
    Partida b();
    Partida c{};
    Partida d(Reloj());
    Partida e{Reloj()};
    Partida f((Reloj()));
    Partida g(int(puntos));

    mirar<decltype(a)>('a');
    mirar<decltype(b)>('b');
    mirar<decltype(c)>('c');
    mirar<decltype(d)>('d');
    mirar<decltype(e)>('e');
    mirar<decltype(f)>('f');
    mirar<decltype(g)>('g');
}

// Las situaciones de la lámina «De cuatro funciones a una». Cada una cambia una
// cosa de `enviar.cpp` y se elige con `-D`.
#include <concepts>
#include <cstdio>
#include <string>
#include <vector>

#define DICE(quien) { std::puts(quien); }

#ifdef EXPLICITA
#define A_MANO explicit
#else
#define A_MANO
#endif

namespace correo {
struct Carta {
    int paginas;
    A_MANO operator int() const { return paginas; }
};

struct Postal : Carta {};

#ifdef BORRADA
void enviar(Carta const&) = delete;
#else
void enviar(Carta const&) DICE("correo::enviar(Carta const&)")
#endif

#ifdef POR_DEFECTO
void enviar(Carta const&, int = 1) DICE("correo::enviar(Carta const&, int = 1)")
#else
void enviar(Carta const&, int) DICE("correo::enviar(Carta const&, int)")
#endif
}

// En el espacio global hay siempre dos. Esta es la primera.
#if defined BOOL
void enviar(bool) DICE("enviar(bool)")
#elif defined DOS_ARGUMENTOS
void enviar(int, double) DICE("enviar(int, double)")
#elif defined PUNTERO
template <typename T>
void enviar(T*) DICE("enviar(T*)")
#elif defined ENTERO
template <std::integral T>
void enviar(T) DICE("enviar(T), con T entero")
#else
void enviar(int) DICE("enviar(int)")
#endif

// Y esta, la segunda.
#if defined EMPATA || defined POSTAL
template <typename T>
void enviar(T const&) DICE("enviar(T const&)")
#elif defined GANA
template <typename T>
void enviar(T&) DICE("enviar(T&)")
#elif defined LISTA
template <typename T>
void enviar(std::vector<T> const&) DICE("enviar(vector<T> const&)")
#elif defined PUNTERO || defined ENTERO
template <typename T>
void enviar(T) DICE("enviar(T)")
#elif defined LETRA || defined LARGO
void enviar(double) DICE("enviar(double)")
#elif defined PUNTOS
void enviar(...) DICE("enviar(...)")
#else
void enviar(std::string const&) DICE("enviar(std::string const&)")
#endif

int main() {
    [[maybe_unused]] correo::Carta carta{3};
#if defined COPIAS
    enviar(carta, 3);
#elif defined DECIMAL
    enviar(2.5);
#elif defined SIETE || defined ENTERO
    enviar(7);
#elif defined TEXTO || defined BOOL
    enviar("hola");
#elif defined DOS_ARGUMENTOS
    enviar(carta, 2.5);
#elif defined NADIE
    enviar(carta, 2, 5);
#elif defined PUNTERO
    enviar(&carta);
#elif defined LETRA
    enviar('a');
#elif defined LARGO
    enviar(7L);
#elif defined DE_FUERA || defined EXPLICITA
    ::enviar(carta);
#elif defined POSTAL
    enviar(correo::Postal{{3}});
#else
    enviar(carta);
#endif
}

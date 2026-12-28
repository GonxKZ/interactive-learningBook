#include <type_traits>

struct Cero;
struct Uno;
struct Blanco;

struct Nada;
template <typename Primero, typename Resto>
struct Cinta;

struct Sumar;
struct Fin;

template <typename Estado, typename Izquierda, typename Aqui, typename Derecha>
struct Maquina;

template <typename I, typename D>
struct Maquina<Sumar, I, Cero, D> : Maquina<Fin, I, Uno, D> {};
template <typename I, typename D>
struct Maquina<Sumar, I, Blanco, D> : Maquina<Fin, I, Uno, D> {};
template <typename Otro, typename I, typename D>
struct Maquina<Sumar, Cinta<Otro, I>, Uno, D> : Maquina<Sumar, I, Otro, Cinta<Cero, D>> {};
template <typename D>
struct Maquina<Sumar, Nada, Uno, D> : Maquina<Sumar, Nada, Blanco, Cinta<Cero, D>> {};

template <typename I, typename Aqui, typename D>
struct Maquina<Fin, I, Aqui, D> {
    using izquierda = I;
    using aqui = Aqui;
    using derecha = D;
};

using Delante = Cinta<Uno, Cinta<Cero, Cinta<Uno, Nada>>>;
using Suma = Maquina<Sumar, Delante, Uno, Nada>;

static_assert(std::is_same_v<Suma::izquierda, Cinta<Uno, Nada>>);
static_assert(std::is_same_v<Suma::aqui, Uno>);
static_assert(std::is_same_v<Suma::derecha, Cinta<Cero, Cinta<Cero, Nada>>>);

int main() {}

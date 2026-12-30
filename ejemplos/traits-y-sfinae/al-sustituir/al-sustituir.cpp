// Plantillas que se retiran o que se quedan, y por qué.
#include <iterator>
#include <print>
#include <string>

// Los dos argumentos tienen que ser del mismo tipo.
template <typename T>
void medir(T, T) { std::println("medir: la plantilla"); }
void medir(...) { std::println("medir: la otra"); }

// Un `int` no tiene ningún `cuantos`, pero solo se nota si hace falta.
template <typename T>
void contar(T, int = T::cuantos) { std::println("contar: la plantilla"); }

// Una función para enteros y, al lado, una plantilla para matrices.
int multiplicar(int a, int b) { return a * b; }
template <typename T>
typename T::resultado multiplicar(T const& a, T const& b) { return a * b; }

// Un array de tamaño negativo no puede existir.
template <typename T>
void guardar(T, int (*)[sizeof(T) >= 8 ? 1 : -1] = nullptr) { std::println("guardar: la plantilla"); }
void guardar(...) { std::println("guardar: la otra"); }

// Lo que hay al otro lado de un iterador, si es que lo es.
template <typename T>
void mirar(T, typename std::iterator_traits<T>::value_type* = nullptr) { std::println("mirar: la plantilla"); }
void mirar(...) { std::println("mirar: la otra"); }

// El cuerpo no compila con un `int`, y nadie lo abre con un `int`.
template <typename T>
void abrir(T const&) { typename T::value_type uno{}; }
void abrir(int) { std::println("abrir: la otra"); }

// Un `noexcept` también es parte de lo que se escribe antes de la llave.
template <typename T>
void cerrar(T) noexcept(T::seguro) {}
void cerrar(...) {}

struct Nota {
    std::string texto;
};
void acoger(...) { std::println("acoger: vale"); }

int main() {
    medir(7, 2.5);
    medir<double>(7, 2.5);
    contar(7, 3);
    std::println("multiplicar: {}", multiplicar(4, 5));
    guardar(7);
    guardar(7.0);
    mirar(7);
    int numero = 7;
    mirar(&numero);
    abrir(7);
#ifdef NOEXCEPT
    cerrar(7);
#endif
#ifdef CON_TEXTO
    acoger(Nota{"hola"});
#endif
}

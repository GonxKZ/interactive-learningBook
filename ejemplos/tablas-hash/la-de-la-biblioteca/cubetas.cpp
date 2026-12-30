#include <cstdint>
#include <cstdio>
#include <functional>
#include <new>
#include <string>
#include <unordered_map>

// region: contar
// Un asignador que apunta el tamaño de lo último que se ha pedido de uno en uno.
std::size_t bytes_del_nodo = 0;

template <class T>
struct Apunta {
    using value_type = T;
    Apunta() = default;
    template <class U>
    Apunta(const Apunta<U>&) {}
    T* allocate(std::size_t n) {
        if (n == 1) bytes_del_nodo = sizeof(T);
        return std::allocator<T>().allocate(n);
    }
    void deallocate(T* p, std::size_t n) { std::allocator<T>().deallocate(p, n); }
    bool operator==(const Apunta&) const = default;
};

template <class K, class V>
using Tabla = std::unordered_map<K, V, std::hash<K>, std::equal_to<K>, Apunta<std::pair<const K, V>>>;
// endregion

int main() {
    std::printf("el hash de 12345 es %zu\n", std::hash<long>{}(12345));

    // region: crecer
    Tabla<long, long> tabla;
    tabla[7] = 49;
    const long* siete = &tabla[7];
    std::printf("casillas:");
    for (std::size_t antes = 0, i = 0; i < 100'000; ++i) {
        if (tabla.bucket_count() != antes) std::printf(" %zu", antes = tabla.bucket_count());
        tabla[static_cast<long>(i)] = static_cast<long>(i * i);
    }
    std::printf("\nel valor de la clave 7 %s\n", siete == &tabla[7] ? "sigue en su sitio" : "se ha mudado");
    // endregion

    std::printf("nodo de long a long: %zu bytes\n", bytes_del_nodo);
    Tabla<std::string, long> palabras;
    palabras["hola"] = 1;
    std::printf("nodo de string a long: %zu bytes, y el string y el long son %zu\n", bytes_del_nodo,
                sizeof(std::pair<const std::string, long>));
}

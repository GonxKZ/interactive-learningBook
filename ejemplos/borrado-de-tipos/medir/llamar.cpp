#include <functional>
#include <memory>
#include <print>
#include <vector>

#include "medir.hpp"

struct Base {
    virtual ~Base() = default;
    virtual long hacer(long n) const = 0;
};
struct Suma final : Base {
    long extra;
    explicit Suma(long e) : extra(e) {}
    long hacer(long n) const override { return n + extra; }
};
struct Resta final : Base {
    long extra;
    explicit Resta(long e) : extra(e) {}
    long hacer(long n) const override { return n - extra; }
};

struct Tabla {
    long (*hacer)(void const*, long);
    void (*destruir)(void*);
};
struct Suelta {
    long extra;
    long operator()(long n) const { return n + extra; }
};
template <typename T>
constexpr Tabla tabla_de{
    [](void const* p, long n) { return (*static_cast<T const*>(p))(n); },
    [](void* p) { delete static_cast<T*>(p); }};
struct AMano {
    void* dato;
    Tabla const* tabla;
    template <typename T>
    explicit AMano(T x) : dato(new T(x)), tabla(&tabla_de<T>) {}
    AMano(AMano&& o) noexcept : dato(o.dato), tabla(o.tabla) { o.dato = nullptr; }
    ~AMano() {
        if (dato) tabla->destruir(dato);
    }
    long operator()(long n) const { return tabla->hacer(dato, n); }
};

long volatile salida;
template <typename V, typename F>
double por_llamada(V const& v, F llama) {
    return mejor_de(200, [&] {
               long n = 1;
               for (int vuelta = 0; vuelta < 100; ++vuelta)
                   for (auto const& f : v) n = llama(f, n);
               salida = n;
           }) / (100.0 * v.size());
}

int main() {
    std::vector<Suelta> sueltas;
    std::vector<std::unique_ptr<Base>> virtuales;
    std::vector<AMano> a_mano;
    std::vector<std::function<long(long)>> funciones;
    std::vector<std::move_only_function<long(long) const>> solo_mover;
    for (long i = 0; i < 1000; ++i) {
        sueltas.push_back(Suelta{i});
        virtuales.push_back(std::make_unique<Suma>(i));
        a_mano.emplace_back(Suelta{i});
        funciones.push_back(Suelta{i});
        solo_mover.push_back(Suelta{i});
    }
    virtuales[999] = std::make_unique<Resta>(1);
    auto directa = [](auto const& f, long n) { return f(n); };
    double base = por_llamada(
        virtuales, [](auto const& f, long n) { return f->hacer(n); });
    std::println("sin borrar          {:.1f}", por_llamada(sueltas, directa) / base);
    std::println("virtual             1.0");
    std::println("tabla a mano        {:.1f}", por_llamada(a_mano, directa) / base);
    std::println("function            {:.1f}", por_llamada(funciones, directa) / base);
    std::println("move_only_function  {:.1f}", por_llamada(solo_mover, directa) / base);
}

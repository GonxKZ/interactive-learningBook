#include <algorithm>
#include <cstddef>
#include <cstdlib>
#include <initializer_list>
#include <map>
#include <string_view>
#include <utility>
#include <vector>

#include "trozos.hpp"

using Alturas = std::initializer_list<double>;

// Las alturas por las que ha pasado una partícula. No dice cómo se copia.
class Estela {
public:
    Estela(Alturas alturas) : n_{alturas.size()}, y_{new double[n_]} { std::ranges::copy(alturas, y_); }
    explicit Estela(std::size_t n) : n_{n}, y_{new double[n]{}} {}
    ~Estela() { delete[] y_; }

    double* donde() { return y_; }

private:
    std::size_t n_;
    double* y_;
};

// La misma, con las copias y el movimiento escritos.
class ConCopia {
public:
    ConCopia(Alturas alturas) : n_{alturas.size()}, y_{new double[n_]} { std::ranges::copy(alturas, y_); }
    explicit ConCopia(std::size_t n) : n_{n}, y_{new double[n]{}} {}
    ~ConCopia() { delete[] y_; }

    ConCopia(const ConCopia& otra) : n_{otra.n_}, y_{new double[n_]} { std::copy_n(otra.y_, n_, y_); }
    ConCopia(ConCopia&& otra) noexcept : n_{std::exchange(otra.n_, 0)}, y_{std::exchange(otra.y_, nullptr)} {}
    ConCopia& operator=(ConCopia otra) {
        std::swap(n_, otra.n_);
        std::swap(y_, otra.y_);
        return *this;
    }

    double* donde() { return y_; }

private:
    std::size_t n_;
    double* y_;
};

// Con una asignación que suelta antes de copiar.
class Impaciente {
public:
    Impaciente(Alturas alturas) : n_{alturas.size()}, y_{new double[n_]} { std::ranges::copy(alturas, y_); }
    ~Impaciente() { delete[] y_; }
    Impaciente(const Impaciente&) = delete;

    // region: impaciente
    Impaciente& operator=(const Impaciente& otra) {
        delete[] y_;
        n_ = otra.n_;
        y_ = new double[n_];
        std::copy_n(otra.y_, n_, y_);
        return *this;
    }
    // endregion

    double* donde() { return y_; }

private:
    std::size_t n_;
    double* y_;
};

// Sin destructor ni copias. Su único miembro sabe copiarse.
class ConVector {
public:
    ConVector(Alturas alturas) : y_{alturas} {}

    double* donde() { return y_.data(); }

private:
    std::vector<double> y_;
};

const char* si(bool es) { return es ? "sí" : "no"; }

void escribir(const char* nombre, auto& e) {
    const double* y = e.donde();
    std::printf("%s, en el trozo %d: %g %g %g\n", nombre, trozos.cual(e.donde()), y[0], y[1], y[2]);
}

// Lo que queda de 10, 9,5 y 8,1.
void siguen_igual(const double* y) {
    std::printf("la primera sigue igual: %s; la segunda: %s; la tercera: %s\n", si(y[0] == 10), si(y[1] == 9.5),
                si(y[2] == 8.1));
}

template <class E>
void probar() {
    E real{10, 9.5, 8.1};
    {
        E prueba = real;
        prueba.donde()[2] = 99;
        escribir("prueba", prueba);
        escribir("real", real);
        std::puts("se acaba el bloque de prueba");
    }
    std::puts("se acaba el de real");
}

template <class E>
void asignar() {
    E real{10, 9.5, 8.1};
    E prueba{1, 2, 3};
    std::puts("prueba = real");
    prueba = real;
    escribir("prueba", prueba);
    std::puts("se acaba el bloque de las dos");
}

void asignarla_a_si_misma() {
    Impaciente real{10, 9.5, 8.1};
    std::puts("real = real");
    real = real;
    siguen_igual(real.donde());
}

void mirar(Estela e) { escribir("e", e); }

void pasarla_a_una_funcion() {
    Estela real{10, 9.5, 8.1};
    std::puts("mirar(real)");
    mirar(real);
    siguen_igual(real.donde());
}

void el_trozo_para_otra() {
    Estela real{10, 9.5, 8.1};
    { Estela prueba = real; }
    Estela otra{1, 2, 3};
    escribir("real", real);
    real.donde()[0] = 7;
    escribir("otra", otra);
}

void sin_memoria_para_la_copia() {
    ConCopia real{10, 9.5, 8.1};
    trozos.sin_memoria = true;
    try {
        ConCopia prueba = real;
        escribir("prueba", prueba);
    } catch (const std::bad_alloc&) {
        std::puts("prueba no ha nacido");
    }
    trozos.sin_memoria = false;
    escribir("real", real);
}

void otro_nombre() {
    Estela real{10, 9.5, 8.1};
    {
        Estela& prueba = real;
        prueba.donde()[2] = 99;
        std::puts("se acaba el bloque de prueba");
    }
    escribir("real", real);
}

void un_millon_de_alturas() {
    std::puts("con una copia de verdad");
    ConCopia una(1'000'000);
    ConCopia su_copia = una;
    std::puts("con la del compilador");
    Estela otra(1'000'000);
    Estela la_suya = otra;
    std::printf("y sin contar las alturas, %zu bytes\n", sizeof la_suya);
    std::_Exit(0); // Antes de que se devuelva dos veces el último trozo.
}

void una_vacia() {
    ConCopia real{};
    ConCopia prueba = real;
    std::printf("con dos direcciones distintas: %s\n", si(real.donde() != prueba.donde()));
    std::puts("con un vector dentro");
    ConVector sin_nada{};
    ConVector su_copia = sin_nada;
    std::printf("con un puntero nulo: %s\n", si(su_copia.donde() == nullptr));
}

void mover_en_lugar_de_copiar() {
    ConCopia real{10, 9.5, 8.1};
    std::puts("prueba = std::move(real)");
    ConCopia prueba = std::move(real);
    escribir("prueba", prueba);
    std::printf("real tiene un puntero nulo: %s\n", si(real.donde() == nullptr));
}

int main(int, char** argumentos) {
    const std::map<std::string_view, void (*)()> casos{
        {"probar-con-la-del-compilador", probar<Estela>},
        {"probar-con-una-de-verdad", probar<ConCopia>},
        {"con-un-vector", probar<ConVector>},
        {"asignar-con-la-del-compilador", asignar<Estela>},
        {"asignar-con-una-de-verdad", asignar<ConCopia>},
        {"asignarla-a-si-misma", asignarla_a_si_misma},
        {"pasarla-a-una-funcion", pasarla_a_una_funcion},
        {"el-trozo-para-otra", el_trozo_para_otra},
        {"sin-memoria-para-la-copia", sin_memoria_para_la_copia},
        {"otro-nombre", otro_nombre},
        {"un-millon-de-alturas", un_millon_de_alturas},
        {"una-vacia", una_vacia},
        {"mover-en-lugar-de-copiar", mover_en_lugar_de_copiar},
    };
    const auto caso = casos.at(argumentos[1]);
    std::setvbuf(stdout, nullptr, _IONBF, 0);
    trozos.contando = true;
    caso();
    trozos.contando = false;
}

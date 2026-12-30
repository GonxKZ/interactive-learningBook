// Las situaciones de la lámina «Dónde se busca una función sin apellido». Cada
// una cambia una cosa de `alarma.cpp` y se elige con `-D`.
#include <cstdio>
#include <vector>

#define DICE(quien) { std::puts(quien); }

#ifndef NADIE
void avisar(int) DICE("::avisar(int)")
#endif

namespace lib {
void avisar(char const*) DICE("lib::avisar(char const*)")
}

namespace mapa {
struct Marca {};
#ifdef BASE
void avisar(Marca) DICE("mapa::avisar(Marca)")
#endif
}

namespace geo {
#ifdef BASE
struct Punto : mapa::Marca {
#else
struct Punto {
#endif
    friend void avisar(Punto, int) DICE("la amiga de Punto")
};
#ifdef LISTA
void avisar(std::vector<Punto>) DICE("geo::avisar(vector)")
#elif !defined BASE
void avisar(Punto) DICE("geo::avisar(Punto)")
#endif
}

namespace app {
#if !defined NADIE && !defined MAS_ABAJO && !defined DOS_IGUALES
void avisar(double) DICE("app::avisar(double)")
#endif
#ifdef DOS_JUNTAS
void avisar(int) DICE("app::avisar(int)")
#endif
#ifdef DOS_IGUALES
void avisar(geo::Punto) DICE("app::avisar(Punto)")
#endif

#ifdef PLANTILLA
template <typename T>
struct Base {
    void avisar(int) DICE("Base::avisar(int)")
};

template <typename T>
struct AlarmaDe : Base<T> {
    void probar() { avisar(7); }
    void probar_con_this() { this->avisar(7); }
};
#endif

struct Alarma {
    void probar([[maybe_unused]] geo::Punto p) {
#if defined USING
        using lib::avisar;
#ifdef TEXTO
        avisar("hola");
#else
        avisar(p);
#endif
#elif defined BLOQUE
        void avisar(int);
        avisar(p);
#elif defined VARIABLE
        bool avisar = true;
        avisar(p);
#elif defined SIETE || defined DOS_JUNTAS
        avisar(7);
#elif defined PARENTESIS
        (avisar)(p);
#elif defined LISTA
        std::vector<geo::Punto> v{p, p};
        avisar(v);
#elif defined APELLIDO
        geo::avisar(p);
#elif defined AMIGA_CON_APELLIDO
        geo::avisar(p, 1);
#elif defined AMIGA
        avisar(p, 1);
#elif defined PLANTILLA
        AlarmaDe<int>{}.probar();
        AlarmaDe<int>{}.probar_con_this();
#else
        avisar(p);
#endif
    }
#ifdef METODO
    void avisar(int) DICE("Alarma::avisar(int)")
#endif
};

#ifdef MAS_ABAJO
void avisar(double) DICE("app::avisar(double)")
#endif
}

int main() { app::Alarma{}.probar({}); }

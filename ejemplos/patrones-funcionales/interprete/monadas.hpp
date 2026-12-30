#pragma once
#include <expected>
#include <functional>
#include <string>
#include <utility>
#include <vector>

inline double calcula(char signo, double a, double b) {
    return signo == '+' ? a + b : signo == '*' ? a * b : a / b;
}

// region: nada
struct Nada {  // un cálculo es su resultado
    using Calculo = double;
    static Calculo da(double x) { return x; }
    static Calculo ata(Calculo c, auto sigue) { return sigue(c); }

    static Calculo busca(const std::string&) { return 0; }
    static Calculo opera(char signo, double a, double b) {
        return calcula(signo, a, b);
    }
};
// endregion

// region: errores
struct ConErrores {  // o el resultado, o por qué no lo hay
    using Calculo = std::expected<double, std::string>;
    static Calculo da(double x) { return x; }
    static Calculo ata(Calculo c, auto sigue) {
        return c.and_then(sigue);
    }

    static Calculo busca(const std::string& cual) {
        return std::unexpected{"no hay ninguna " + cual};
    }
    static Calculo opera(char signo, double a, double b) {
        if (signo == '/' && b == 0) return std::unexpected{"entre cero"};
        return calcula(signo, a, b);
    }
};
// endregion

// region: cuenta
struct ConCuenta {  // recibe cuántas operaciones van y devuelve cuántas van
    using Calculo = std::function<std::pair<double, int>(int)>;
    static Calculo da(double x) {
        return [x](int van) { return std::pair{x, van}; };
    }
    static Calculo ata(Calculo c, auto sigue) {
        return [c, sigue](int van) {
            const auto [x, ahora] = c(van);
            return sigue(x)(ahora);
        };
    }

    static Calculo busca(const std::string&) { return da(0); }
    static Calculo opera(char signo, double a, double b) {
        return [=](int van) { return std::pair{calcula(signo, a, b), van + 1}; };
    }
};
// endregion

// region: varios
struct ConVarios {  // todos los resultados que puede tener
    using Calculo = std::vector<double>;
    static Calculo da(double x) { return {x}; }
    static Calculo ata(const Calculo& c, auto sigue) {
        Calculo todos;
        for (const double x : c)
            for (const double y : sigue(x)) todos.push_back(y);
        return todos;
    }

    static Calculo busca(const std::string&) { return {1, 2, 3, 4, 5, 6}; }
    static Calculo opera(char signo, double a, double b) {
        return {calcula(signo, a, b)};
    }
};
// endregion

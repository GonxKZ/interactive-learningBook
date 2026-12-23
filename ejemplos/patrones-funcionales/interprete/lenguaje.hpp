#pragma once
#include <memory>
#include <string>
#include <utility>
#include <variant>

// region: expresion
struct Expresion;
using Lado = std::unique_ptr<const Expresion>;

struct Numero { double vale; };
struct Variable { std::string nombre; };
struct Operacion { char signo; Lado izquierda, derecha; };

struct Expresion {
    std::variant<Numero, Variable, Operacion> es;
};
// endregion

inline Lado n(double x) { return Lado{new Expresion{Numero{x}}}; }
inline Lado v(std::string x) { return Lado{new Expresion{Variable{std::move(x)}}}; }
inline Lado op(char c, Lado a, Lado b) {
    return Lado{new Expresion{Operacion{c, std::move(a), std::move(b)}}};
}

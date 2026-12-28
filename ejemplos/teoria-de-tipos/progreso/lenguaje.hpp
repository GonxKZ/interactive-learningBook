#pragma once
#include <memory>
#include <optional>
#include <variant>

struct Termino;
using Ref = std::shared_ptr<Termino const>;

struct Numero { int n; };
struct Logico { bool b; };
struct Suma { Ref a, b; };          // a + b
struct Menor { Ref a, b; };         // a < b
struct Si { Ref prueba, si, no; };  // si prueba entonces si, si no, no

struct Termino {
    std::variant<Numero, Logico, Suma, Menor, Si> v;
};

template <class T>
Ref crear(T t) {
    return std::make_shared<Termino>(t);
}
template <class T>
T const* como(Ref const& t) {
    return std::get_if<T>(&t->v);
}

enum class Tipo { numero, logico };
using QuizaTipo = std::optional<Tipo>;

// El tipo de un término, o nada si las reglas no le dan ninguno.
inline QuizaTipo tipo(Ref const& t, bool mirar_no = true) {
    auto de = [&](Ref const& x) { return tipo(x, mirar_no); };
    if (como<Numero>(t)) return Tipo::numero;
    if (como<Logico>(t)) return Tipo::logico;
    if (auto s = como<Suma>(t))
        return de(s->a) == Tipo::numero && de(s->b) == Tipo::numero ? QuizaTipo{Tipo::numero} : std::nullopt;
    if (auto m = como<Menor>(t))
        return de(m->a) == Tipo::numero && de(m->b) == Tipo::numero ? QuizaTipo{Tipo::logico} : std::nullopt;
    auto s = como<Si>(t);
    if (de(s->prueba) != Tipo::logico) return std::nullopt;
    if (mirar_no && de(s->si) != de(s->no)) return std::nullopt;
    return de(s->si);
}

inline bool es_valor(Ref const& t) {
    return como<Numero>(t) || como<Logico>(t);
}

// El término después de un paso, o nada si no hay ninguno que dar.
inline std::optional<Ref> paso(Ref const& t) {
    auto dentro = [](Ref const& a, Ref const& b, auto formar) -> std::optional<Ref> {
        if (auto a2 = paso(a)) return crear(formar(*a2, b));
        if (!es_valor(a)) return std::nullopt;
        if (auto b2 = paso(b)) return crear(formar(a, *b2));
        return std::nullopt;
    };
    if (auto s = como<Suma>(t)) {
        auto a = como<Numero>(s->a), b = como<Numero>(s->b);
        if (a && b) return crear(Numero{a->n + b->n});
        return dentro(s->a, s->b, [](Ref x, Ref y) { return Suma{x, y}; });
    }
    if (auto m = como<Menor>(t)) {
        auto a = como<Numero>(m->a), b = como<Numero>(m->b);
        if (a && b) return crear(Logico{a->n < b->n});
        return dentro(m->a, m->b, [](Ref x, Ref y) { return Menor{x, y}; });
    }
    if (auto s = como<Si>(t)) {
        if (auto p = como<Logico>(s->prueba)) return p->b ? s->si : s->no;
        if (auto p = paso(s->prueba)) return crear(Si{*p, s->si, s->no});
    }
    return std::nullopt;
}

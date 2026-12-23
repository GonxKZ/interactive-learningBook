#pragma once
#include <algorithm>
#include <memory>
#include "lienzo.hpp"

// region: orden
struct Orden {
    virtual ~Orden() = default;
    virtual void haz(Lienzo& l) = 0;
    virtual void deshaz(Lienzo& l) = 0;
    virtual std::size_t ocupa() const = 0;
    virtual std::unique_ptr<Orden> copia() const = 0;
};
// endregion

// region: trazo
struct Pintar : Orden {
    Pintar(std::vector<std::uint32_t> s, Color c)
        : sitios{std::move(s)}, color{c} {}

    void haz(Lienzo& l) override {
        antes.clear();
        for (const std::uint32_t s : sitios) {
            antes.push_back(l.en(s));
            l.en(s) = color;
        }
    }
    void deshaz(Lienzo& l) override {
        // Al revés, por si el trazo pasa dos veces por un sitio.
        for (std::size_t i = sitios.size(); i-- > 0;)
            l.en(sitios[i]) = antes[i];
    }
    std::size_t ocupa() const override {
        return sizeof(*this) + sitios.size() * (sizeof(std::uint32_t) +
                                                sizeof(Color));
    }
    std::unique_ptr<Orden> copia() const override {
        return std::make_unique<Pintar>(*this);
    }

private:
    std::vector<std::uint32_t> sitios;
    std::vector<Color> antes;
    Color color;
};
// endregion

// region: copia
struct ConCopia : Orden {
    explicit ConCopia(std::unique_ptr<Orden> o) : orden{std::move(o)} {}
    void haz(Lienzo& l) override {
        foto = l.pixeles;
        orden->haz(l);
    }
    void deshaz(Lienzo& l) override { l.pixeles = foto; }
    std::size_t ocupa() const override {
        return sizeof(*this) + foto.size() * sizeof(Color);
    }
    std::unique_ptr<Orden> copia() const override {
        return std::make_unique<ConCopia>(orden->copia());
    }

private:
    std::unique_ptr<Orden> orden;
    std::vector<Color> foto;
};
// endregion

// region: historial
class Historial {
public:
    void haz(std::unique_ptr<Orden> o, Lienzo& l) {
        ordenes.resize(hechas);  // lo que se había deshecho se tira
        o->haz(l);
        ordenes.push_back(std::move(o));
        ++hechas;
    }
    bool deshaz(Lienzo& l) {
        if (hechas == 0) return false;
        ordenes[--hechas]->deshaz(l);
        return true;
    }
    bool rehaz(Lienzo& l) {
        if (hechas == ordenes.size()) return false;
        ordenes[hechas++]->haz(l);
        return true;
    }
    void repite(Lienzo& otro) const {
        // Con copias, porque hacerlas cambia lo que recuerdan.
        for (std::size_t i = 0; i < hechas; ++i)
            ordenes[i]->copia()->haz(otro);
    }
    std::size_t ocupa() const {
        std::size_t suma = 0;
        for (const auto& o : ordenes) suma += o->ocupa();
        return suma;
    }

private:
    std::vector<std::unique_ptr<Orden>> ordenes;
    std::size_t hechas = 0;
};
// endregion

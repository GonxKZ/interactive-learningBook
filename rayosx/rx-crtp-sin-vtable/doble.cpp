struct ConTabla {
    virtual ~ConTabla() = default;
    virtual double area() const = 0;
    double doble() const { return 2 * area(); }
};

template <typename D>
struct ConPlantilla {
    double doble() const {
        return 2 * static_cast<D const&>(*this).area();
    }
};
struct Cuadrado : ConPlantilla<Cuadrado> {
    double area() const { return lado * lado; }
    double lado;
};

double por_la_tabla(ConTabla const& f) { return f.doble(); }
double por_el_tipo(Cuadrado const& c) { return c.doble(); }

struct Punto {
    double x, y;
};

double por_valor(Punto p) { return p.x + p.y; }
double por_referencia(Punto const& p) { return p.x + p.y; }

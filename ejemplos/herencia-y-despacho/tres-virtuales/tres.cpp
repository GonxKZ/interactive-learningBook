// region: clases
struct Nodo {
    virtual double valor() const;
    virtual void escribir() const;
    void saltar_linea() const;
    virtual int prioridad() const;
};

struct Suma : Nodo {
    int prioridad() const override;
    virtual bool conmuta() const;
    double valor() const override;
};
// endregion

double Nodo::valor() const { return 0; }
void Nodo::escribir() const {}
void Nodo::saltar_linea() const {}
int Nodo::prioridad() const { return 0; }
int Suma::prioridad() const { return 1; }
bool Suma::conmuta() const { return true; }
double Suma::valor() const { return 0; }

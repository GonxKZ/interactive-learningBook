export module notas;

export struct Notas {
    double valores[8];
    int cuantas;
};

export double media(const Notas &unas);
export double mejor(const Notas &unas);

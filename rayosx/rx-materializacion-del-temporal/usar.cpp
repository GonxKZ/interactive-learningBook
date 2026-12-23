struct S {
    int m;
};

void mirar(const S& s);
void recibir(S s);

void por_referencia() {
    mirar(S{5});
}

void por_valor() {
    recibir(S{5});
}

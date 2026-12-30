struct alignas(8) Junta {
    long letras;
};
struct alignas(64) Aparte {
    long letras;
};

void suma_junta(Junta* juntas) {
    juntas[1].letras++;
}

void suma_aparte(Aparte* aparte) {
    aparte[1].letras++;
}

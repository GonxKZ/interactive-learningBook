#pragma once

struct Fraccion {
    int num;
    int den;
};

int gramos(Fraccion de_un_kilo);
void repartir(Fraccion& f, int entre);
int confirmados(int dia);

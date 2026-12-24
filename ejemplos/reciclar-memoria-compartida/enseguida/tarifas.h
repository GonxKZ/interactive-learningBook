#pragma once
// region: tarifas
struct Tarifas {
    long cafe, tostada;
    long desayuno;  // lo que cuestan los dos, en céntimos
};

inline Tarifas* tarifa_nueva(long subida) {
    long cafe = 130 + subida % 50, tostada = 170 + subida % 30;
    return new Tarifas{cafe, tostada, cafe + tostada};
}
// endregion

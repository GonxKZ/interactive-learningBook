#pragma once
#include "red.h"

template <class T>
void sumar(std::span<T> mio, const std::vector<T> &suyo) {
    for (size_t i = 0; i < mio.size(); i++) mio[i] += suyo[i];
}

template <class T>
void copiar(const std::vector<T> &de, std::span<T> a) {
    std::copy(de.begin(), de.end(), a.begin());
}

// region: anillo
/** El trozo i de p. Si no salen iguales, unos llevan un número más que otros. */
template <class T>
std::span<T> trozo(std::span<T> x, size_t i, size_t p) {
    const size_t desde = i * x.size() / p, hasta = (i + 1) * x.size() / p;
    return x.subspan(desde, hasta - desde);
}

/** Cada tarjeta acaba con la suma de su trozo, el que lleva su número. */
template <class T>
void reduce_scatter(Tarjeta<T> &t, std::span<T> x) {
    const int p = t.cuantas, siguiente = (t.yo + 1) % p;
    const int anterior = (t.yo + p - 1) % p;
    for (int paso = 1; paso < p; paso++) {
        const int va = (t.yo - paso + p) % p, viene = (va - 1 + p) % p;
        sumar(trozo(x, viene, p),
              t.cambiar(siguiente, trozo(x, va, p), anterior));
    }
}

/** Cada una tiene su trozo y acaba con los de todas. */
template <class T>
void all_gather(Tarjeta<T> &t, std::span<T> x) {
    const int p = t.cuantas, siguiente = (t.yo + 1) % p;
    const int anterior = (t.yo + p - 1) % p;
    for (int paso = 0; paso < p - 1; paso++) {
        const int va = (t.yo - paso + p) % p, viene = (va - 1 + p) % p;
        copiar(t.cambiar(siguiente, trozo(x, va, p), anterior),
               trozo(x, viene, p));
    }
}

template <class T>
void allreduce_en_anillo(Tarjeta<T> &t, std::span<T> x) {
    reduce_scatter(t, x);
    all_gather(t, x);
}
// endregion

// region: arbol
template <class T>
void allreduce_en_arbol(Tarjeta<T> &t, std::span<T> x) {
    int salto = 1;
    for (; salto < t.cuantas; salto *= 2) {  // las sumas suben a la 0
        if (t.yo & salto) {
            t.mandar(t.yo - salto, x);
            break;
        }
        if (t.yo + salto < t.cuantas) sumar(x, t.recibir(t.yo + salto));
    }
    if (t.yo != 0) copiar(t.recibir(t.yo - salto), x);  // y vuelve el total
    for (salto /= 2; salto >= 1; salto /= 2)
        if (t.yo + salto < t.cuantas) t.mandar(t.yo + salto, x);
}
// endregion

/** Todas mandan lo suyo a la 0, que suma y reparte el resultado de una en una. */
template <class T>
void allreduce_con_jefa(Tarjeta<T> &t, std::span<T> x) {
    if (t.yo != 0) {
        t.mandar(0, x);
        copiar(t.recibir(0), x);
        return;
    }
    for (int otra = 1; otra < t.cuantas; otra++) sumar(x, t.recibir(otra));
    for (int otra = 1; otra < t.cuantas; otra++) t.mandar(otra, x);
}

template <class T>
void broadcast(Tarjeta<T> &t, std::span<T> x) {
    if (t.yo > 0) copiar(t.recibir(t.yo - 1), x);
    if (t.yo + 1 < t.cuantas) t.mandar(t.yo + 1, x);
}

/** La tarjeta i manda su trozo j a la tarjeta j. Aquí los trozos tienen que ser iguales. */
template <class T>
void all_to_all(Tarjeta<T> &t, std::span<T> x) {
    const int p = t.cuantas;
    const size_t cuantos = x.size() / p;
    const std::vector<T> antes(x.begin(), x.end());
    for (int lejos = 1; lejos < p; lejos++) {
        const int a = (t.yo + lejos) % p, de = (t.yo + p - lejos) % p;
        copiar(t.cambiar(a, std::span(antes).subspan(a * cuantos, cuantos), de), x.subspan(de * cuantos, cuantos));
    }
}

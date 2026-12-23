#pragma once

struct Nodo {
    virtual int valor() const = 0;
    virtual ~Nodo() = default;
};
struct Observador {
    virtual int avisar() = 0;
    virtual ~Observador() = default;
};

// region: clases
struct Escuchado : Nodo, Observador {};

struct Celda : Escuchado {
    int guardado = 2;
    int valor() const override;
    int avisar() override;
};

struct Numero : Nodo {
    int valor() const override;
};
// endregion

struct Par {
    Nodo* nodo;
    Observador* observador;
};

#pragma once

#include <array>
#include <queue>
#include <string_view>
#include <vector>

struct Nodo {
    std::array<int, 256> hijo{};      // 0 si no hay, porque a la raíz no se baja nunca
    int fallo = 0;                    // dónde seguir cuando no se puede bajar
    int palabra = -1;                 // la que acaba aquí
    int otra = 0;                     // el siguiente nodo, por fallos, en el que acaba alguna
};

class AhoCorasick {
public:
    // region: trie
    explicit AhoCorasick(const std::vector<std::string_view>& palabras) : nodos(1) {
        for (int cual = 0; cual < std::ssize(palabras); ++cual) {
            int aqui = 0;
            for (const unsigned char letra : palabras[cual]) {
                if (nodos[aqui].hijo[letra] == 0) {
                    nodos[aqui].hijo[letra] = static_cast<int>(nodos.size());
                    nodos.emplace_back();
                }
                aqui = nodos[aqui].hijo[letra];
            }
            nodos[aqui].palabra = cual;
        }
        enlaza();
    }
    // endregion

    // region: busca
    void busca(std::string_view texto, auto&& avisa) const {
        int aqui = 0;
        for (std::size_t i = 0; i < texto.size(); ++i) {
            aqui = nodos[aqui].hijo[static_cast<unsigned char>(texto[i])];
            for (int n = aqui; n != 0; n = nodos[n].otra)
                if (nodos[n].palabra >= 0) avisa(nodos[n].palabra, i + 1);
        }
    }
    // endregion

    std::vector<Nodo> nodos;

private:
    // region: enlaza
    // Por pisos, desde la raíz: el fallo de un nodo está siempre más arriba que él.
    void enlaza() {
        std::queue<int> cola;
        for (const int hijo : nodos[0].hijo)
            if (hijo != 0) cola.push(hijo);
        for (; !cola.empty(); cola.pop()) {
            Nodo& nodo = nodos[cola.front()];
            const Nodo& fallo = nodos[nodo.fallo];
            nodo.otra = fallo.palabra >= 0 ? nodo.fallo : fallo.otra;
            for (int letra = 0; letra < 256; ++letra) {
                int& hijo = nodo.hijo[letra];
                if (hijo != 0) {
                    nodos[hijo].fallo = fallo.hijo[letra];
                    cola.push(hijo);
                } else {
                    hijo = fallo.hijo[letra];     // un atajo: a donde llevaría el fallo
                }
            }
        }
    }
    // endregion
};

// El mismo mensaje mil veces, y cuántas maneras de escribirlo salen.
#include <cstdio>
#include <set>
#include <string>
#include <google/protobuf/io/coded_stream.h>
#include <google/protobuf/io/zero_copy_stream_impl_lite.h>
#include <google/protobuf/util/message_differencer.h>
#include "escena.pb.h"

// region: rellena
cable::Escena escena() {
    cable::Escena e;
    for (const char* que : {"chispas", "humo", "nieve", "lluvia", "polvo"})
        (*e.mutable_cuantas())[que] = 100;
    return e;
}
// endregion

// region: ordenada
std::string ordenada(const cable::Escena& e) {
    std::string bytes;
    google::protobuf::io::StringOutputStream salida(&bytes);
    google::protobuf::io::CodedOutputStream escribe(&salida);
    escribe.SetSerializationDeterministic(true);
    e.SerializeToCodedStream(&escribe);
    escribe.Trim();
    return bytes;
}
// endregion

int main() {
    // region: compara
    const auto a = escena(), b = escena();
    using google::protobuf::util::MessageDifferencer;
    std::printf("¿son iguales como mensajes?  %s\n",
                MessageDifferencer::Equals(a, b) ? "sí" : "no");

    std::set<std::string> distintas, con_orden;
    for (int i = 0; i < 1000; ++i) {
        const auto otra = escena();
        distintas.insert(otra.SerializeAsString());
        con_orden.insert(ordenada(otra));
    }
    std::printf("al escribir mil iguales salen %zu textos de bytes distintos\n",
                distintas.size());
    std::printf("pidiéndole que ordene, %zu\n", con_orden.size());
    // endregion
}

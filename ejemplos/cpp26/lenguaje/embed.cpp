// los bytes de un archivo, #embed|P1967R14|§15.4|__cpp_pp_embed
constexpr unsigned char hola[] = {
#embed "hola.txt"
};
static_assert(sizeof hola == 4);

int main() {}

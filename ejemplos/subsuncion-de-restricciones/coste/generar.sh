# Trescientas funciones que se llaman igual, cada una para un tipo, y trescientas llamadas.
n=300
{ echo '#include <concepts>'
  for ((i = 0; i < n; i++)); do echo "struct T$i {};"; done
  for ((i = 0; i < n; i++)); do
    echo "template <typename T> concept Es$i = std::same_as<T, T$i>;"
    echo "int elige(Es$i auto) { return $i; }"
  done
  echo 'int main() { return 0'
  for ((i = 0; i < n; i++)); do echo "+ elige(T$i{})"; done
  echo '; }'
} > conceptos.cpp
{ echo '#include <type_traits>'
  for ((i = 0; i < n; i++)); do echo "struct T$i {};"; done
  for ((i = 0; i < n; i++)); do
    echo "template <typename T, std::enable_if_t<std::is_same_v<T, T$i>, int> = $i> int elige(T) { return $i; }"
  done
  echo 'int main() { return 0'
  for ((i = 0; i < n; i++)); do echo "+ elige(T$i{})"; done
  echo '; }'
} > enable.cpp
{ echo '#include <type_traits>'
  for ((i = 0; i < n; i++)); do echo "struct T$i {};"; echo "int elige(T$i) { return $i; }"; done
  echo 'int main() { return 0'
  for ((i = 0; i < n; i++)); do echo "+ elige(T$i{})"; done
  echo '; }'
} > corrientes.cpp
# Las mismas trescientas funciones con cien llamadas, y con las trescientas escritas dos veces.
sed '/^+ elige(T[1-9][0-9]\{2\}{})/d' conceptos.cpp > cien.cpp
sed 's/^+ elige(T[0-9]*{})$/& &/' conceptos.cpp > repetidas.cpp

# Una condición hecha con n parejas «A o B», todas unidas con &&. Cada pareja se cumple por un lado o por el otro, así que
# hay dos maneras con una, cuatro con dos y el doble con cada una más. La segunda función pide lo mismo y una cosa más.
for n in 2 8 10 12 14; do
  { echo '#include <type_traits>'
    todas='true'
    for ((i = 1; i <= n; i++)); do
      echo "template <typename T> concept A$i = sizeof(T) == $i;"
      echo "template <typename T> concept B$i = sizeof(T) != $i;"
      todas+=" && (A$i<T> || B$i<T>)"
    done
    echo "template <typename T> concept Parejas = $todas;"
    echo 'template <typename T> concept Entero = std::is_integral_v<T>;'
    echo 'template <typename T> requires Parejas<T> int f(T) { return 1; }'
    echo 'template <typename T> requires (Parejas<T> && Entero<T>) int f(T) { return 2; }'
    echo 'int main() { return f(7); }'
  } > "con-$n.cpp"
done
# Las catorce, cada una dentro de un bool(…). Ahí el compilador no mira, y para él son catorce preguntas sueltas.
sed -E 's/&& \((A[0-9]+<T> \|\| B[0-9]+<T>)\)/\&\& bool(\1)/g' con-14.cpp > encerradas.cpp

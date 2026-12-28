# Mil llamadas a funciones que piden cada una un tipo distinto. En «mismas» se
# llaman todas igual, y en «distintas» cada una tiene su nombre.
for n in 10 100 1000; do
  for como in mismas distintas; do
    { for ((i = 0; i < n; i++)); do
        [ $como = mismas ] && f=elige || f=elige$i
        echo "struct T$i {}; int $f(T$i);"
      done
      echo 'int main() { return 0'
      for ((i = 0; i < 1000; i++)); do
        k=$((i % n)); [ $como = mismas ] && f=elige || f=elige$k
        echo "+ $f(T$k{})"
      done
      echo '; }'
    } > $como-$n.cpp
  done
done

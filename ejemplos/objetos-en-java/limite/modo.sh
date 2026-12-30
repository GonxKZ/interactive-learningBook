for monton in 2g 20g 31g 32g 33g; do
    modo=$(java -Xmx$monton -Xlog:gc+heap+coops=debug -version 2>&1 | grep -o 'Compressed Oops mode.*')
    echo "$monton  ${modo:-ocho bytes por referencia}"
done

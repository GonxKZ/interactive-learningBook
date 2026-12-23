for c in g++ clang++; do
    for nivel in -O0 -O1 -O2; do
        for f in sin con; do
            $c $nivel -S $f.cpp -o $f.s
            eval "$f=$(grep -cE '(call|jmp).*mezclar' $f.s)"
        done
        printf '%-8s %s   sin inline: %s   con inline: %s\n' \
            $c $nivel "$sin" "$con"
    done
done

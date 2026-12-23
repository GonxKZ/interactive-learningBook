# Deja del código que escribe V8 las instrucciones, sin direcciones de memoria. codigo.sh <archivo> <desde> <hasta> [cuál]
node --no-maglev --no-use-osr --no-concurrent-recompilation --print-opt-code --print-opt-code-filter=suma --code-comments "$1" |
  awk -v desde="$2" -v hasta="$3" -v cual="${4:-1}" '
    /^--- Optimized code/ { n += 1 }
    /^Source positions/ { dentro = 0 }
    /^Instructions/ { dentro = 1; next }
    n == cual && dentro && /^0x/ {
      lugar = $2
      sub(/^0x[0-9a-f]+ +[0-9a-f]+ +[0-9a-f]+ +/, "")
      sub(/^REX.W /, "")
      sub(/0x[0-9a-f]+ +</, "<")
      sub(/ +;; debug: deopt position.*/, "")
      linea[lugar] = $0; orden[++k] = lugar
    }
    n == cual && dentro && /deopt reason/ { sub(/.*deopt reason /, ""); linea[orden[k]] = sprintf("%-24s%s", linea[orden[k]], "; " $0) }
    END { for (i = 1; i <= k; i++) { if (orden[i] == desde) ve = 1; if (ve) printf "%4s  %s\n", orden[i], linea[orden[i]]; if (orden[i] == hasta) exit } }'

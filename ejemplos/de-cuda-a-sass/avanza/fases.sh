# Los programas que lanza nvcc, uno por línea, con lo que leen y lo que dejan.
nvcc -std=c++20 -arch=sm_89 --dryrun avanza.cu -o avanza 2>&1 |
  sed -nE 's@^#\$ ("\$CICC_PATH/cicc"|cudafe\+\+|ptxas|fatbinary|nvlink|gcc|g\+\+) @\1 @p' |
  sed -E 's@/tmp/tmpxft_[0-9a-f]+_[0-9a-f]+-[0-9]+_@@g; s@tmpxft_[0-9a-f]+_[0-9a-f]+-[0-9]+_@@g; s@"\$CICC_PATH/cicc"@cicc@; s@"@@g' |
  awk '{
    entra = ""; sale = ""
    for (i = 2; i <= NF; ++i) {
      if ($i == "-o" || $i == "--gen_c_file_name") sale = sale " " $(i + 1)
      if ($i ~ /^--embedded-fatbin=/) { sub(/.*=/, "", $i); sale = sale " " $i; continue }
      if ($i ~ /^--image3=/) { sub(/.*file=/, "", $i); entra = entra " " $i; continue }
      if ($i ~ /link\.stub$/) { entra = entra " link.stub avanza_dlink.fatbin.c"; continue }
      if ($i ~ /^-/ || $(i - 1) == "-o" || $(i - 1) ~ /^--(gen|stub|orig|include|module)/) continue
      if ($i ~ /\.(cu|ii|cpp|o|ptx)$/) entra = entra " " $i
    }
    printf "%-10s%s  ->%s\n", $1, entra, sale
  }'

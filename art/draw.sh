# ./draw.sh scale samples out [wide|tall ...]: both lights of each drawing, as PNG
S=$1;P=$2;O=$3;shift 3
for k in "$@"; do if [ $k = tall ]; then T=1;W=1080;H=2430;C="807 2036";Y=-1400; else T=0;W=2760;H=1270;C="1627 876";Y=-240; fi
for n in ${LIGHTS:-1 0}; do ./scene $T $n $W $H $S $P /tmp/x.f $C 1466.7 26 2>/dev/null
python3 grade.py /tmp/x.f 1 $n $(python3 -c "print(int($W*$S),int($H*$S))") $C 1466.7 26 $O/$k-$([ $n = 1 ] && echo night || echo day).png $S $Y ${OUT:-1}; rm -f /tmp/x.f; done; done

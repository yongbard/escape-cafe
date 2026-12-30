# 견본 화면 찍기: bash src/tools/shot.sh 이름 너비 높이 배율 시각
R=$(cygpath -m "$PWD"); f=data/art/f_$1.html
echo "<body style='margin:0;background:#000'><iframe src='$R/results/sample.html?t=$5' style='border:0;display:block;width:$2px;height:$3px'></iframe>" | sed "s#src='#src='file:///#" > $f
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --hide-scrollbars --force-device-scale-factor=$4 --window-size=$(( $2<500?500:$2 )),$3 --virtual-time-budget=3000 --user-data-dir="$R/data/art/cr_$1" --screenshot="$R/data/art/shot_$1.png" "file:///$R/$f" 2>&1 | grep -i -E "error|written" | grep -v -i gpu | tail -2

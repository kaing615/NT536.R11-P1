#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

DC=(docker compose)
if ! docker info >/dev/null 2>&1; then
  DC=(sudo docker compose)
fi
AST() { "${DC[@]}" exec -T asterisk asterisk -rx "$1"; }
dbget() {
  local out
  out=$(AST "database get escape/$1 $2" 2>/dev/null || true)
  if echo "$out" | grep -q "Value:"; then
    echo "$out" | awk -F'Value: ' '{print $2}' | tr -d '[:space:]'
  else
    echo ""
  fi
}
ORIG() {
  # DB/log ghi SAU Playback — cần chờ hết clip (intro ~36s, guard ~21s).
  AST "channel originate Local/$1@test application Wait 50" >/dev/null || true
  local i=0
  while [ "$i" -lt 55 ]; do
    if ! AST "core show channels concise" 2>/dev/null | grep -q "Local/$1@test"; then
      break
    fi
    sleep 1
    i=$((i + 1))
  done
  sleep 0.5
}

pass=0
fail=0
check() {
  local name="$1" cond="$2"
  if eval "$cond"; then
    echo "PASS $name"
    pass=$((pass + 1))
  else
    echo "FAIL $name"
    fail=$((fail + 1))
  fi
}
loghas() {
  "${DC[@]}" exec -T asterisk grep -q "$1" /var/log/asterisk/escape.log
}

echo "==== dialplan show escape ===="
AST "dialplan show escape" | head -40 || true

AST "database deltree escape" >/dev/null || true
"${DC[@]}" exec -T asterisk sh -c 'rm -f /var/log/asterisk/escape.log; touch /var/log/asterisk/escape.log; chown asterisk:asterisk /var/log/asterisk/escape.log' || true

echo "==== TC1: 103 before 101 ===="
ORIG "sv01-103"
check "TC1 heard101 init 0" "[ \"$(dbget sv01 heard101)\" = \"0\" ]"
check "TC1 heard103 not set 1" "[ \"$(dbget sv01 heard103)\" != \"1\" ]"
check "TC1 log FRIEND_REFUSE" "loghas FRIEND_REFUSE"

echo "==== TC2: 101 then 103 ===="
ORIG "sv01-101"
ORIG "sv01-103"
check "TC2 heard101=1" "[ \"$(dbget sv01 heard101)\" = \"1\" ]"
check "TC2 heard103=1" "[ \"$(dbget sv01 heard103)\" = \"1\" ]"

echo "==== TC3: sv02 parallel ===="
ORIG "sv02-0"
ORIG "sv02-102"
check "TC3 sv02 heard102=1" "[ \"$(dbget sv02 heard102)\" = \"1\" ]"
check "TC3 sv01 heard101 still 1" "[ \"$(dbget sv01 heard101)\" = \"1\" ]"
check "TC3 sv02 heard101=0" "[ \"$(dbget sv02 heard101)\" = \"0\" ]"

echo "==== TC4: wrong x3 END_ALARM ===="
AST "database deltree escape/sv01" >/dev/null || true
ORIG "sv01-0"
ORIG "force-wrong-sv01"
ORIG "force-wrong-sv01"
ORIG "force-wrong-sv01"
check "TC4 tries=3" "[ \"$(dbget sv01 tries)\" = \"3\" ]"
check "TC4 log END_ALARM" "loghas END_ALARM"

echo "==== TC5: END_WIN ===="
AST "database deltree escape/sv01" >/dev/null || true
ORIG "sv01-0"
ORIG "force-win-sv01"
check "TC5 log END_WIN" "loghas END_WIN"

echo "==== TC6: END_POLICE ===="
ORIG "sv01-113"
check "TC6 log END_POLICE" "loghas END_POLICE"

echo "==== TC7: invalid ===="
ORIG "sv01-999"
check "TC7 log INVALID" "loghas INVALID"

echo "==== database show escape ===="
AST "database show escape"
echo "==== escape.log ===="
"${DC[@]}" exec -T asterisk tail -40 /var/log/asterisk/escape.log

echo
echo "RESULT pass=$pass fail=$fail"
echo "| Buoc | Ky vong |"
echo "|---|---|"
echo "| 103 truoc 101 | FRIEND_REFUSE, heard103 != 1 |"
echo "| 101 roi 103 | heard101=1, heard103=1 |"
echo "| Sai 1/2/3 | tries tang; lan 3 END_ALARM |"
echo "| Dung 739 / force-win | END_WIN |"
echo "| Goi 113 | END_POLICE |"
echo "| So la | INVALID |"
echo "| sv01 || sv02 | AstDB tach CALLERID |"

[ "$fail" -eq 0 ]

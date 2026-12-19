#!/bin/zsh
set -eu
set -o pipefail
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:/Applications/Ollama.app/Contents/Resources:$PATH"
export OLLAMA_HOST=127.0.0.1:11434
export OLLAMA_NO_CLOUD=1
export NO_PROXY="${NO_PROXY:-}${NO_PROXY:+,}${no_proxy:-}${no_proxy:+,}127.0.0.1,localhost"
export no_proxy="$NO_PROXY"
if ! command -v ollama >/dev/null; then
  if ! command -v brew >/dev/null; then
    echo "Установите Ollama с https://ollama.com/download/mac и повторите запуск."
    exit 1
  fi
  read -r "reply?Установить Ollama через Homebrew и загрузить Qwen2.5 1.5B (около 1 ГБ)? [y/N] "
  [[ "$reply" == [yY] ]] || exit 0
  brew install ollama
fi
if ! command -v python3 >/dev/null; then
  echo "Для запуска страницы нужен Python 3."
  exit 1
fi
ready(){ ollama list >/dev/null 2>&1; }
pid=''
cleanup(){ if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi; }
trap cleanup EXIT
if ! ready; then
  if [[ -x /Applications/Ollama.app/Contents/Resources/ollama ]]; then
    echo "Ожидаю запуска приложения Ollama…"
    open -gj /Applications/Ollama.app
  else
    echo "Запуск локальной Ollama…"
    ollama serve &
    pid=$!
  fi
  for i in {1..45}; do
    if ready; then break; fi
    sleep 1
  done
  if ! ready; then echo "Ollama не отвечает на 127.0.0.1:11434. Проверьте запуск приложения и порт."; exit 1; fi
fi
if ! ollama show qwen2.5:1.5b >/dev/null 2>&1; then
  python3 - <<'PYMODEL'
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile

name = "qwen2.5-1.5b-instruct-q4_k_m.gguf"
url = "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/" + name
expected = "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e"
tag = "qwen2.5:1.5b"
cache = Path.home() / "Library/Caches/FinModel"
cache.mkdir(parents=True, exist_ok=True)
manual = Path.home() / "Downloads" / name
partial = cache / (name + ".part")
source = manual if manual.is_file() else partial

def verified(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest() == expected

if source == partial and not (partial.is_file() and verified(partial)):
    print("Скачиваю Qwen2.5 1.5B Instruct с Hugging Face (1,12 ГБ)…", flush=True)
    command = ["/usr/bin/curl", "--proto", "=https", "--proto-redir", "=https",
               "-fL", "--progress-bar", "--connect-timeout", "20", "--speed-time", "60",
               "--speed-limit", "100", "--retry", "2", "-o", str(partial)]
    result = subprocess.run(command + ["-C", "-", url])
    if result.returncode in (33, 36) or (result.returncode == 22 and partial.exists()):
        result = subprocess.run(command + [url])
    if result.returncode:
        raise SystemExit("Загрузка прервана. Повторите запуск или скачайте файл в Загрузки через браузер: " + url)

print("Проверяю SHA-256 файла", source, flush=True)
if not verified(source):
    if source == partial:
        partial.unlink()
    raise SystemExit("Контрольная сумма не совпала. Импорт отменён. Скачайте файл заново: " + url)

with tempfile.TemporaryDirectory(dir=cache) as directory:
    folder = Path(directory)
    os.link(source, folder / name)
    (folder / "Modelfile").write_text("FROM ./" + name + '''
TEMPLATE """{{ range .Messages }}<|im_start|>{{ .Role }}
{{ .Content }}<|im_end|>
{{ end }}<|im_start|>assistant
"""
PARAMETER stop "<|im_end|>"
PARAMETER stop "<|im_start|>"
''')
    print("Импортирую модель в Ollama…", flush=True)
    subprocess.run(["ollama", "create", tag, "-f", "Modelfile"], cwd=folder, check=True)
    subprocess.run(["ollama", "show", tag], check=True, stdout=subprocess.DEVNULL)
if source == partial:
    partial.unlink()
print("Модель готова.")
PYMODEL
fi
python3 serve_local.py

"""Build the public ZIP from an explicit allowlist, with no saved games or metadata."""
import stat
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
FILES = [
    "LICENSE", "README.md", "sample-list.txt", "Start Christmas Bingo.command",
    "app/game.py", "app/server.py", "app/public/index.html", "app/public/app.js",
    "app/public/style.css", "app/public/dm-sans.woff2", "app/public/fraunces.woff2",
    "app/public/holly.svg", "app/public/snow.svg", "app/public/winter.svg",
    "app/vendor/dm-sans-LICENSE.txt", "app/vendor/fraunces-LICENSE.txt",
    "app/vendor/segno/LICENSE", "app/vendor/segno/__init__.py",
    "app/vendor/segno/consts.py", "app/vendor/segno/encoder.py",
    "app/vendor/segno/utils.py", "app/vendor/segno/writers.py",
]


def main():
    target = ROOT.parents[1] / "downloads" / "christmas-bingo.zip"
    target.parent.mkdir(exist_ok=True)
    with ZipFile(target, "w") as output:
        for filename in FILES:
            path = ROOT / filename
            if path.is_symlink() or not path.is_file():
                raise ValueError(filename)
            entry = ZipInfo("Christmas Bingo/" + filename, (2026, 12, 27, 0, 0, 0))
            entry.create_system = 3
            mode = 0o755 if filename.endswith(".command") else 0o644
            entry.external_attr = (stat.S_IFREG | mode) << 16
            output.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
    print(target)


if __name__ == "__main__":
    main()

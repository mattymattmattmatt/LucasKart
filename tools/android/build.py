#!/usr/bin/env python3
"""Builds the LucasKart Android app from the web game in the repository root.

    python3 tools/restore_archives.py                      # once, for the 2.10 app
    TOOLS=/sdk/build-tools/35.0.0 ANDROID_JAR=/sdk/platforms/android-35/android.jar \\
        python3 tools/android/build.py                     # dist/LucasKart-<version>-unsigned.apk
    ... python3 tools/android/build.py --sign              # dist/LucasKart-<version>.apk

The native half (controllers, TV remote, Wi-Fi host) is the compiled code from
the released 2.10 app, byte for byte. Signing uses kart.p12 and password from
TV_SIGNING_DIR (default ~/.lucaskart-signing). This script never makes a key,
and refuses one that isn't the original: Android would not install over the
existing app, and removing that app deletes its saves.
"""
import hashlib, os, re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SHELL = ROOT / '.recovered-builds/LucasKart-Arcade.apk'
DEX = 'f6db7060b54e6f36061f02480fd32dbaa65dd967ddaaeceeb326a710191f2ad0'
CERT = '6582e48fd50a340fa0806bd250a4602724b150ac29f889f36afbccbfb5c5c741'


def game():
    """One self-contained page. The app plays offline, so PeerJS stays out."""
    page = (ROOT / 'index.html').read_text(encoding='utf-8')
    page, n = re.subn(r'<script src="peerjs\.min\.js"></script>\s*', '', page)
    assert n == 1, 'PeerJS tag not found'
    for name in ('sound.js', 'art.js'):
        code = (ROOT / name).read_text(encoding='utf-8')
        tags = re.findall(rf'<script src="{re.escape(name)}(?:\?v=[\w.]+)?"></script>', page)
        assert len(tags) == 1 and '</script' not in code.lower(), name
        page = page.replace(tags[0], '<script>' + code + '</script>')
    assert not re.search(r'<script[^>]+src=|<link[^>]+href=', page), 'a file is still linked'
    # Syntax and methods that older Android TV WebViews don't have.
    modern = re.findall(r'\|\|=|&&=|\?\?=|\.findLast(?:Index)?\(|\.at\(|\.replaceAll\(|structuredClone|\.toSorted\(|Object\.hasOwn\(', re.sub(r'"[^"]{4000,}"', '""', page))
    assert not modern, f'too new for old WebViews: {sorted(set(modern))}'
    return page


def run(*args, **more):
    return subprocess.run([str(a) for a in args], check=True, capture_output=True, text=True, **more).stdout


def main():
    sdk = os.environ.get('ANDROID_HOME', '')
    tools = Path(os.environ.get('TOOLS') or f'{sdk}/build-tools/35.0.0')
    jar = Path(os.environ.get('ANDROID_JAR') or f'{sdk}/platforms/android-35/android.jar')
    for need in (tools / 'aapt', jar, SHELL):
        if not need.exists():
            sys.exit(f'Missing {need}. See tools/android/README.md.')
    version = re.search(r'versionName="([^"]+)"', (HERE / 'AndroidManifest.xml').read_text())[1]
    out = ROOT / 'dist'
    out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        (t / 'assets').mkdir()
        (t / 'res/drawable-xhdpi').mkdir(parents=True)
        (t / 'assets/LucasKart.html').write_text(game(), encoding='utf-8')
        with zipfile.ZipFile(SHELL) as z:
            dex = z.read('classes.dex')
            if hashlib.sha256(dex).hexdigest() != DEX:
                sys.exit('The native code in the recovered 2.10 app has changed.')
            (t / 'classes.dex').write_bytes(dex)
            (t / 'res/drawable-xhdpi/icon.png').write_bytes(z.read('res/drawable-xhdpi-v4/icon.png'))
        # The 2.10 banner has the wrong number on Harry's kart.
        shutil.copy(HERE / 'banner.png', t / 'res/drawable-xhdpi/banner.png')
        run(tools / 'aapt', 'package', '-f', '-M', HERE / 'AndroidManifest.xml', '-S', t / 'res', '-A', t / 'assets', '-I', jar, '-F', t / 'base.apk')
        with zipfile.ZipFile(t / 'base.apk', 'a', zipfile.ZIP_DEFLATED) as z:
            z.write(t / 'classes.dex', 'classes.dex')
        unsigned = out / f'LucasKart-{version}-unsigned.apk'
        run(tools / 'zipalign', '-f', '4', t / 'base.apk', unsigned)
        run(tools / 'zipalign', '-c', '4', unsigned)
        print(unsigned, unsigned.stat().st_size)
        if '--sign' not in sys.argv:
            return
        keys = Path(os.environ.get('TV_SIGNING_DIR') or Path.home() / '.lucaskart-signing')
        for name in ('kart.p12', 'password'):
            if not (keys / name).exists():
                sys.exit(f'No {name} in the signing folder. The app was left unsigned.')
        signed = t / 'signed.apk'
        run(tools / 'apksigner', 'sign', '--ks', keys / 'kart.p12', '--ks-key-alias', 'lucaskart', '--ks-pass', f'file:{keys}/password', '--out', signed, unsigned)
        certs = re.findall(r'certificate SHA-256 digest: ([0-9a-f]+)', run(tools / 'apksigner', 'verify', '--print-certs', signed))
        if set(certs) != {CERT}:
            sys.exit('That is not the original LucasKart key, so phones would refuse the update. Nothing was kept.')
        final = out / f'LucasKart-{version}.apk'
        shutil.copyfile(signed, final)
        print(final, final.stat().st_size, 'signed with the original key')


main()

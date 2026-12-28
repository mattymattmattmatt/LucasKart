#!/usr/bin/env python3
"""Reassemble recovered original archives and install missing build assets."""
import argparse, hashlib, json, os, pathlib, shutil, zipfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
ARCHIVES = ROOT / 'archives'
OUTPUT = ROOT / '.recovered-builds'

def sha(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()

def restore(entry):
    target = OUTPUT / entry['name']
    if target.is_file() and target.stat().st_size == entry['bytes'] and sha(target) == entry['sha256']:
        return target
    tmp = target.with_name(target.name + '.tmp')
    try:
        with tmp.open('wb') as out:
            for part in entry['parts']:
                source = ARCHIVES / part['name']
                if not source.is_file() or source.stat().st_size != part['bytes'] or sha(source) != part['sha256']:
                    raise ValueError(f'Missing or corrupted archive part: {source.name}')
                with source.open('rb') as f:
                    shutil.copyfileobj(f, out)
        if tmp.stat().st_size != entry['bytes'] or sha(tmp) != entry['sha256']:
            raise ValueError(f'Original archive checksum failed: {entry["name"]}')
        os.replace(tmp, target)
    finally:
        if tmp.exists(): tmp.unlink()
    return target

def hydrate(entry, target):
    destination = ROOT / entry['extract_to']
    added = skipped = 0
    prefix = entry['strip_prefix']
    with zipfile.ZipFile(target) as z:
        for info in z.infolist():
            if info.is_dir(): continue
            name = info.filename
            if prefix:
                if not name.startswith(prefix): raise ValueError(f'Unexpected archive member: {name}')
                name = name[len(prefix):]
            rel = pathlib.PurePosixPath(name)
            if rel.is_absolute() or '..' in rel.parts or '\\' in name or not rel.parts:
                raise ValueError(f'Unsafe archive member: {name}')
            output = destination.joinpath(*rel.parts)
            if not output.resolve().is_relative_to(destination.resolve()):
                raise ValueError(f'Unsafe output: {name}')
            if output.exists():
                skipped += 1
                continue  # Never overwrite edits or tracked source files.
            output.parent.mkdir(parents=True, exist_ok=True)
            with z.open(info) as src, output.open('xb') as dst:
                shutil.copyfileobj(src, dst)
            added += 1
    print(f'  {destination.relative_to(ROOT)}: restored {added} missing files; kept {skipped} existing files')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archives-only', action='store_true', help='Do not hydrate source folders')
    args = parser.parse_args()
    OUTPUT.mkdir(exist_ok=True)
    for entry in json.loads((ARCHIVES / 'manifest.json').read_text()):
        target = restore(entry)
        print(f'Verified {entry["name"]}')
        if entry['extract_to'] and not args.archives_only:
            hydrate(entry, target)
    print(f'Original archives and reference builds: {OUTPUT.relative_to(ROOT)}')

if __name__ == '__main__': main()

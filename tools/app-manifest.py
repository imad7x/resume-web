#!/usr/bin/env python3
"""W5: the signed list of builder files the 7xResume Android app updates itself from (no Play release needed).

    tools/app-manifest.py KEY.pem         writes app/web/app-manifest.json + app/web/app-manifest.sig (git-ignored)

Run it on the host after merging into main and before `docker build`, so the image serves both at
https://7xjobs.com/resume/build/app-manifest.json. The key is ~/github/android/keys/7xresume-web.pem (private, in the
HOST backup bundle); the app carries its public half (7xresume/app/build.gradle.kts WEB_KEY) and refuses anything not
signed by it. Each file is listed as [sha256, size] exactly as server.py serves it (index.html gets data-public="1"),
the same set tools/sync-web.sh bundles in the app. The app fetches only the files whose hash differs from its copy.

MIN_APP: the app's lowest versionCode that can run this builder. Raise it when the builder needs something new from
the app (a new bridge call): older apps then keep their bundled builder until Play updates them.
"""
import hashlib, json, os, subprocess, sys, base64, tempfile

MIN_APP = 2
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(HERE, "app", "web")
TOP = ["index.html", "style.css", "studio.css", "render.js", "print.html", "print.js", "icon.svg"]
DIRS = ["js", "templates", "fonts", "data", "lib"]


def served(rel):
    data = open(os.path.join(WEB, rel), "rb").read()
    if rel == "index.html":                      # server.py static(): public mode
        data = data.replace(b"<html ", b'<html data-public="1" ', 1)
    return data


def files():
    out = list(TOP)
    for d in DIRS:
        for root, _, names in os.walk(os.path.join(WEB, d)):
            for n in names:
                if n.startswith(".") or n.endswith((".pyc", ".map")):
                    continue
                out.append(os.path.relpath(os.path.join(root, n), WEB).replace(os.sep, "/"))
    return sorted(out)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    key = os.path.expanduser(sys.argv[1])
    version = int(subprocess.check_output(["git", "-C", HERE, "log", "-1", "--format=%ct"]).strip())
    commit = subprocess.check_output(["git", "-C", HERE, "rev-parse", "--short", "HEAD"]).decode().strip()
    listed = {}
    for rel in files():
        data = served(rel)
        listed[rel] = [hashlib.sha256(data).hexdigest(), len(data)]
    manifest = json.dumps({"app": "7xresume-web", "version": version, "commit": commit, "minApp": MIN_APP, "files": listed},
                          separators=(",", ":"), sort_keys=True).encode()
    with tempfile.NamedTemporaryFile() as t:
        t.write(manifest)
        t.flush()
        sig = subprocess.check_output(["openssl", "dgst", "-sha256", "-sign", key, t.name])
    open(os.path.join(WEB, "app-manifest.json"), "wb").write(manifest)
    open(os.path.join(WEB, "app-manifest.sig"), "w").write(base64.b64encode(sig).decode())
    print(f"app-manifest: version {version} ({commit}), {len(listed)} files, {sum(v[1] for v in listed.values()) // 1024} KB")


if __name__ == "__main__":
    main()

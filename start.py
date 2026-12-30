"""Local server for the voice stage. Only this computer can open it."""
import functools, http.server, os, shutil, subprocess, sys, threading, webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    # Set explicitly: Windows can report the wrong type, and then the browser refuses the scripts.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm",
                      ".json": "application/json", ".mp4": "video/mp4"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


def find_chrome():
    paths = [os.path.join(os.environ.get(v, ""), r"Google\Chrome\Application\chrome.exe")
             for v in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA")]
    paths.append("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    return next((p for p in paths if os.path.isfile(p)), None) or shutil.which("google-chrome")


def open_page(url):
    chrome = find_chrome()
    if chrome:
        subprocess.Popen([chrome, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        print("Google Chrome was not found. Install it, then open:", url)
        webbrowser.open(url)


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"  # on Windows this would hide a port that is already in use


def main():
    for port in range(8000, 8011):
        try:
            server = Server(("127.0.0.1", port), functools.partial(Handler, directory=ROOT))
            break
        except OSError:
            continue
    else:
        sys.exit("Ports 8000-8010 are all in use. Restart the computer and try again.")
    url = f"http://localhost:{port}/live/"
    print("Voice stage is running:", url)
    print("Keep this window open. Close it when you finish.")
    if "--no-browser" not in sys.argv:
        threading.Timer(0.5, open_page, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
